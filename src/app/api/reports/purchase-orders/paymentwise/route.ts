import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { PurchaseOrder } from '@/models/PurchaseOrder'
import { Payment } from '@/models/Payment'
import { MaterialDispatch } from '@/models/MaterialDispatch'
import { MaterialReceipt } from '@/models/MaterialReceipt'

interface FormattedPurchaseOrder {
  id: string
  poNumber: string
  vendorName: string
  materialName: string
  quantity: number
  unit: string
  balancePaidAmount: number
  balancePaymentDate: string | null
  paymentStatus: 'pending' | 'partial' | 'completed'
  dispatchStatus: 'Dispatched' | 'Pending'
  receiptStatus: 'Received' | 'Pending'
  lastUpdated: Date
}

interface PaymentHistoryItem {
  amount: number;
  date: Date;
  isAdvance: boolean;
}

function getStatus(current: number, total: number): 'pending' | 'partial' | 'completed' {
  if (current === 0) return 'pending'
  if (current >= total) return 'completed'
  return 'partial'
}

function formatPaymentStatus(status: 'pending' | 'partial' | 'completed'): string {
  switch (status) {
    case 'completed':
      return 'Paid'
    case 'partial':
      return 'Partial'
    case 'pending':
      return 'Pending'
    default:
      return status
  }
}

function validateDateFormat(dateStr: string): boolean {
  const dateFormatRegex = /^\d{4}-(?:0[1-9]|1[0-2])$/
  return dateFormatRegex.test(dateStr)
}

async function checkDatabaseConnection() {
  try {
    await dbConnect()
    return true
  } catch (error) {
    console.error('Database connection error:', error)
    return false
  }
}

export async function GET(request: Request) {
  const headers = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  }

  if (request.method === 'OPTIONS') {
    return new NextResponse(null, { headers })
  }

  try {
    // Check authentication
    const session = await getServerSession(authOptions)
    if (!session) {
      return new NextResponse(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers }
      )
    }

    // Validate and parse month parameter
    const { searchParams } = new URL(request.url)
    const month = searchParams.get('month')

    if (!month || !validateDateFormat(month)) {
      return new NextResponse(
        JSON.stringify({ error: 'Invalid month format' }),
        { status: 400, headers }
      )
    }

    await dbConnect()

    // Set up date range
    const parsedDate = new Date(`${month}-01`)
    const startDate = new Date(parsedDate.getFullYear(), parsedDate.getMonth(), 1)
    const endDate = new Date(parsedDate.getFullYear(), parsedDate.getMonth() + 1, 0, 23, 59, 59, 999)

    // Get purchase orders
    const purchaseOrders = await PurchaseOrder.find({
      poDate: {
        $gte: startDate,
        $lte: endDate,
      }
    })
    .populate('vendor', 'vendorName')
    .populate('materials')
    .lean()

    const purchaseOrderIds = purchaseOrders.map(po => po._id)

    // Get all data
    const [payments, dispatches, materialReceipts] = await Promise.all([
      Payment.find({ 
        purchaseOrderId: { $in: purchaseOrderIds },
        status: 'paid'
      }).lean(),
      MaterialDispatch.find({ 
        purchaseOrder: { $in: purchaseOrderIds } 
      }).lean(),
      MaterialReceipt.find({})
      .populate('purchaseOrder', ['_id', 'poNo'])
      .lean()
    ])

    // Create Sets for dispatch and receipt status
    const dispatchedPOs = new Set(
      dispatches
        .filter(d => d.purchaseOrder)
        .map(d => d.purchaseOrder.toString())
    )

    const receiptPOIds = new Set()
    
    // Process each receipt and collect PO IDs
    materialReceipts.forEach(receipt => {
      if (receipt.purchaseOrder) {
        const poId = receipt.purchaseOrder._id ? 
          receipt.purchaseOrder._id.toString() : 
          receipt.purchaseOrder.toString()
        receiptPOIds.add(poId)
      }
    })

    // Process payments
    const paymentMap = new Map()
    const paymentHistoryMap = new Map()
    const lastPaymentDateMap = new Map()

    payments.forEach(payment => {
      const poId = payment.purchaseOrderId.toString()
      
      if (!paymentHistoryMap.has(poId)) {
        paymentHistoryMap.set(poId, [])
      }
      
      paymentHistoryMap.get(poId).push({
        amount: payment.amount,
        date: new Date(payment.paymentDate),
        isAdvance: payment.isAdvance || false
      })
      
      paymentMap.set(poId, (paymentMap.get(poId) || 0) + payment.amount)
      
      const currentDate = lastPaymentDateMap.get(poId)
      const paymentDate = new Date(payment.paymentDate)
      if (!currentDate || paymentDate > currentDate) {
        lastPaymentDateMap.set(poId, paymentDate)
      }
    })

    const formattedPurchaseOrders = purchaseOrders.map(po => {
      const poId = po._id.toString()
      const totalAmount = po.amountWithGst
      const paidAmount = paymentMap.get(poId) || 0
      const paymentHistory = paymentHistoryMap.get(poId) || []
      
      let balancePaidAmount = 0
      if (paidAmount >= totalAmount) {
        const hasAdvancePayment = paymentHistory.some((p: PaymentHistoryItem) => p.isAdvance)
        if (!hasAdvancePayment || paymentHistory.length > 1) {
          balancePaidAmount = paidAmount
        }
      }

      // Check receipt status
      const isReceived = receiptPOIds.has(poId)

        return {
        id: poId,
        poNumber: po.poNo,
        vendorName: po.vendor?.vendorName || 'Unknown Vendor',
        materialName: po.materials?.[0]?.name || 'Unknown Material',
        quantity: po.qty,
        unit: po.unit,
        balancePaidAmount: balancePaidAmount,
        balancePaymentDate: lastPaymentDateMap.get(poId)?.toISOString() || null,
        paymentStatus: formatPaymentStatus(getStatus(paidAmount, totalAmount)),
        dispatchStatus: dispatchedPOs.has(poId) ? 'Dispatched' : 'Pending',
        receiptStatus: isReceived ? 'Received' : 'Pending',
          lastUpdated: po.updatedAt,
        }
      })

    // Filter to show only paid POs and sort by PO number
    const filteredPurchaseOrders = formattedPurchaseOrders
      .filter(po => po.paymentStatus === 'Paid')
      .sort((a, b) => a.poNumber.localeCompare(b.poNumber))

    const totalBalancePaidAmount = filteredPurchaseOrders.reduce((sum, po) => sum + po.balancePaidAmount, 0)

    return new NextResponse(JSON.stringify({
      purchaseOrders: filteredPurchaseOrders,
      totalBalancePaidAmount,
      debug: {
        receiptPOIds: Array.from(receiptPOIds),
        materialReceipts: materialReceipts.map(r => ({
          id: r._id,
          poId: r.purchaseOrder?._id?.toString() || r.purchaseOrder?.toString(),
          poNo: r.purchaseOrder?.poNo || 'Unknown'
        }))
      }
    }), { 
      status: 200, 
      headers 
    })

  } catch (error) {
    console.error('API Error:', error)
    return new NextResponse(
      JSON.stringify({
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'An unexpected error occurred'
      }),
      { status: 500, headers }
    )
  }
} 