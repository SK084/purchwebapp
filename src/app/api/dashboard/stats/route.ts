import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { PurchaseOrder } from '@/models/PurchaseOrder'
import { MaterialDispatch } from '@/models/MaterialDispatch'
import { Receipt } from '@/models/Receipt'
import { Payment } from '@/models/Payment'
import { Supplier } from '@/models/Supplier'
import { Session } from 'next-auth'

interface DashboardStats {
  totalPurchaseOrders: number
  activePOs: number
  activeSuppliers: number
  pendingDispatches: number
  pendingReceipts: number
  totalPayments: string
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions) as Session & { user?: { id: string } }
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()

    // Get recent payments (last 30 days)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    // Get all required stats in parallel for better performance
    const [
      totalPOsCount,
      activePOsCount,
      pendingDispatchesCount,
      pendingReceiptsCount,
      activeSuppliersCount,
      totalPayments
    ] = await Promise.all([
      // Total POs
      PurchaseOrder.countDocuments(),
      
      // Active POs (approved or pending)
      PurchaseOrder.countDocuments({
        status: { $in: ['approved', 'pending'] }
      }),
      
      // Pending dispatches
      MaterialDispatch.countDocuments({
        $or: [
          { receiptStatus: null },
          { receiptStatus: 'pending' }
        ]
      }),
      
      // Pending receipts
      Receipt.countDocuments({
        receivedDate: null
      }),
      
      // Active suppliers (those with active POs)
      Supplier.countDocuments({
        _id: {
          $in: await PurchaseOrder.distinct('vendor', {
            status: { $in: ['approved', 'pending'] }
          })
        }
      }),
      
      // Total payments in last 30 days
      Payment.aggregate([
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
    ])

    const stats: DashboardStats = {
      totalPurchaseOrders: totalPOsCount,
      activePOs: activePOsCount,
      activeSuppliers: activeSuppliersCount,
      pendingDispatches: pendingDispatchesCount,
      pendingReceipts: pendingReceiptsCount,
      totalPayments: (totalPayments[0]?.total || 0).toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0
      })
    }

    return NextResponse.json({ stats })
  } catch (error) {
    console.error('Error in GET /api/dashboard/stats:', error)
    return NextResponse.json(
      { 
        error: 'Failed to fetch dashboard statistics',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
} 