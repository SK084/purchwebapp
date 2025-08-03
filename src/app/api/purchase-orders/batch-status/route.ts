import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import type { Session } from 'next-auth'
import dbConnect from '@/lib/dbConnect'
import { PurchaseOrder } from '@/models/PurchaseOrder'
import { PurchaseOrderHistory } from '@/models/PurchaseOrderHistory'
import { sendStatusUpdateNotifications } from '@/lib/notifications'
import { executeWorkflow } from '@/lib/workflow'

type PurchaseOrderStatus = 'Draft' | 'Pending' | 'Approved' | 'Rejected' | 'Completed'

interface BatchUpdateItem {
  id: string
  status: PurchaseOrderStatus
}

interface RequestBody {
  updates: BatchUpdateItem[]
  comment?: string
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession() as Session | null
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body: RequestBody = await request.json()
    const { updates, comment } = body

    // Validate request body
    if (!Array.isArray(updates) || updates.length === 0) {
      return NextResponse.json(
        { error: 'Invalid request body. "updates" must be a non-empty array.' },
        { status: 400 }
      )
    }

    // Validate each update item
    for (const update of updates) {
      if (!update.id || !update.status) {
        return NextResponse.json(
          { error: 'Each update must have an "id" and "status".' },
          { status: 400 }
        )
      }
      if (!['Draft', 'Pending', 'Approved', 'Rejected', 'Completed'].includes(update.status)) {
        return NextResponse.json(
          { error: `Invalid status: ${update.status}` },
          { status: 400 }
        )
      }
    }

    await dbConnect()

    const results = {
      successful: [] as string[],
      failed: [] as { id: string; error: string }[],
    }

    // Process updates sequentially to maintain data consistency
    for (const update of updates) {
      try {
        const purchaseOrder = await PurchaseOrder.findById(update.id)
          .populate('vendor')

        if (!purchaseOrder) {
          results.failed.push({
            id: update.id,
            error: 'Purchase order not found',
          })
          continue
        }

        const previousStatus = purchaseOrder.status

        // Skip if status hasn't changed
        if (previousStatus === update.status) {
          continue
        }

        // Create history record
        await PurchaseOrderHistory.create({
          purchaseOrder: purchaseOrder._id,
          previousStatus,
          newStatus: update.status,
          comment,
          changedBy: session.user.id,
        })

        // Update purchase order status
        purchaseOrder.status = update.status
        await purchaseOrder.save()

        // Execute workflow actions
        await executeWorkflow(purchaseOrder, previousStatus, update.status)

        // Send notifications
        await sendStatusUpdateNotifications(
          purchaseOrder,
          previousStatus,
          update.status,
          comment
        )

        results.successful.push(update.id)
      } catch (error) {
        console.error(`Error updating PO ${update.id}:`, error)
        
        const errorMessage = error instanceof Error 
          ? error.message 
          : 'Internal server error'

        results.failed.push({
          id: update.id,
          error: errorMessage,
        })
      }
    }

    return NextResponse.json({
      message: 'Batch update completed',
      results,
    })
  } catch (error) {
    console.error('Error in batch update:', error)
    
    if (error instanceof Error && error.name === 'ValidationError') {
      return NextResponse.json(
        { error: 'Validation Error', details: error.message },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
} 