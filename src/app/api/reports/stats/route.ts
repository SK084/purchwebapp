import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { Payment } from '@/models/Payment'
import { MaterialDispatch } from '@/models/MaterialDispatch'
import { Receipt } from '@/models/Receipt'
import { PurchaseOrder } from '@/models/PurchaseOrder'
import { Session } from 'next-auth'

export async function GET() {
  try {
    const session = await getServerSession(authOptions) as Session & { user?: { id: string } }
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()

    // Get recent payments (last 30 days)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    
    const recentPayments = await Payment.aggregate([
      {
        $match: {
          paymentDate: { $gte: thirtyDaysAgo },
          status: 'completed'
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$amount' }
        }
      }
    ])

    // Get pending dispatches count
    const pendingDispatchesCount = await MaterialDispatch.countDocuments({
      receiptStatus: 'pending'
    })

    // Get pending receipts count (dispatches not yet received)
    const pendingReceiptsCount = await MaterialDispatch.countDocuments({
      receiptStatus: { $ne: 'received' }
    })

    // Get active POs count (excluding Completed and Rejected)
    const activePOsCount = await PurchaseOrder.countDocuments({
      status: { $nin: ['Completed', 'Rejected'] }
    })

    return NextResponse.json({
      recentPayments: recentPayments[0]?.total || 0,
      pendingDispatches: pendingDispatchesCount,
      pendingReceipts: pendingReceiptsCount,
      activePOs: activePOsCount
    })
  } catch (error) {
    console.error('Error fetching report stats:', error)
    return NextResponse.json(
      { error: 'Failed to fetch statistics' },
      { status: 500 }
    )
  }
} 