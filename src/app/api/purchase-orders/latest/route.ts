import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { PurchaseOrder } from '@/models/PurchaseOrder'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()

    // Find the latest PO by sorting in descending order and taking the first one
    const latestPO = await PurchaseOrder.findOne()
      .sort({ poNo: -1 })
      .select('poNo')
      .lean()

    return NextResponse.json({
      lastPoNo: latestPO?.poNo || 'PO-0000'
    })
  } catch (error) {
    console.error('Error in GET /api/purchase-orders/latest:', error)
    return NextResponse.json(
      { 
        error: 'Failed to fetch latest PO number',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
} 