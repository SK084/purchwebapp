import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import type { Session } from 'next-auth'
import { isValidObjectId } from 'mongoose'
import dbConnect from '@/lib/dbConnect'
import { PurchaseOrder } from '@/models/PurchaseOrder'
import { PurchaseOrderHistory } from '@/models/PurchaseOrderHistory'
import { sendStatusUpdateNotifications } from '@/lib/notifications'
import { executeWorkflow } from '@/lib/workflow'
import { z } from 'zod'

const statusSchema = z.object({
  status: z.enum(['Draft', 'Pending', 'Approved', 'Rejected', 'Completed'], {
    errorMap: () => ({ message: 'Status must be one of: Draft, Pending, Approved, Rejected, Completed' })
  }),
  comment: z.string().optional()
})

type RequestBody = z.infer<typeof statusSchema>

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions) as Session | null
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Validate purchase order ID
    if (!isValidObjectId(params.id)) {
      return NextResponse.json(
        { error: 'Invalid purchase order ID' },
        { status: 400 }
      )
    }

    // Validate request body
    const body = await request.json()
    console.log('Received status update request:', {
      id: params.id,
      body
    })

    const result = statusSchema.safeParse(body)
    if (!result.success) {
      console.error('Status validation error:', result.error.errors)
      return NextResponse.json(
        {
          error: 'Validation error',
          details: result.error.errors.map(err => ({
            field: err.path.join('.'),
            message: err.message
          }))
        },
        { status: 400 }
      )
    }

    const { status, comment } = result.data

    await dbConnect()

    // Find the purchase order
    const purchaseOrder = await PurchaseOrder.findById(params.id)
      .populate('vendor')
    
    if (!purchaseOrder) {
      return NextResponse.json(
        { error: 'Purchase order not found' },
        { status: 404 }
      )
    }

    console.log('Current purchase order:', {
      id: purchaseOrder._id,
      poNo: purchaseOrder.poNo,
      currentStatus: purchaseOrder.status,
      newStatus: status,
      materials: purchaseOrder.materials
    })

    const previousStatus = purchaseOrder.status

    // Check if status has actually changed
    if (previousStatus === status) {
      return NextResponse.json(
        { message: 'Status is already set to the requested value' },
        { status: 200 }
      )
    }

    try {
    // Create history record
    await PurchaseOrderHistory.create({
      purchaseOrder: purchaseOrder._id,
      previousStatus,
      newStatus: status,
      comment,
      changedBy: session.user.id,
    })

    // Update purchase order status
    purchaseOrder.status = status
    await purchaseOrder.save()

    // Execute workflow actions
    await executeWorkflow(purchaseOrder, previousStatus, status)

    // Send notifications
    await sendStatusUpdateNotifications(
      purchaseOrder,
      previousStatus,
      status,
      comment
    )

    // Return the updated purchase order with populated vendor
    const updatedPurchaseOrder = await PurchaseOrder.findById(params.id)
      .populate('vendor')
      .lean()

    return NextResponse.json(updatedPurchaseOrder)
    } catch (saveError) {
      console.error('Error saving purchase order:', saveError)
      return NextResponse.json(
        {
          error: 'Failed to update purchase order',
          details: saveError instanceof Error ? saveError.message : 'Unknown error'
        },
        { status: 400 }
      )
    }
  } catch (error) {
    console.error('Error updating purchase order status:', error)

    // Handle mongoose validation errors
    if (error instanceof Error && error.name === 'ValidationError') {
      return NextResponse.json(
        {
          error: 'Validation error',
          details: error.message
        },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions) as Session | null
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Validate purchase order ID
    if (!isValidObjectId(params.id)) {
      return NextResponse.json(
        { error: 'Invalid purchase order ID' },
        { status: 400 }
      )
    }

    await dbConnect()

    // Get purchase order history
    const history = await PurchaseOrderHistory.find({ purchaseOrder: params.id })
      .populate('changedBy', 'name email')
      .sort({ changedAt: -1 })
      .lean()

    return NextResponse.json(history)
  } catch (error) {
    console.error('Error fetching purchase order history:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
} 