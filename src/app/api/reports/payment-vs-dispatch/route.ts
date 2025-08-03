import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { PurchaseOrder } from '@/models/PurchaseOrder'
import { Payment } from '@/models/Payment'
import { MaterialDispatch } from '@/models/MaterialDispatch'
import { format, isValid, parseISO } from 'date-fns'
import mongoose from 'mongoose'
import { Session } from 'next-auth'

interface Material {
  name: string
  quantity: number
  unit: string
}

interface PaymentDetail {
  _id: string
  amount: number
  paymentDate: Date
  status: string
  paymentType: string
  referenceNumber: string
}

interface DispatchDetail {
  _id: string
  dispatchDate: Date
  transporterName?: string
  docketNo?: string
  status: string
  createdBy: string
  quantity: number
}

interface PurchaseOrderDetail {
  _id: string
  poNo: string
  vendorName: string
  poDate: Date
  totalAmount: number
  materials: Material[]
  payments: PaymentDetail[]
  dispatches: DispatchDetail[]
  status: string
}

interface PaymentDoc {
  purchaseOrderId: string
  amount: number
}

interface DispatchDoc {
  purchaseOrder: string
  status: string
  receiptStatus?: 'pending' | 'received' | null
  remarks?: string
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()

    // First get all PO IDs that have either payments or dispatches
    const [paidPOIds, dispatchedPOIds] = await Promise.all([
      Payment.distinct('purchaseOrderId'),
      MaterialDispatch.distinct('purchaseOrder')
    ])

    // Combine and deduplicate PO IDs
    const relevantPOIds = [...new Set([...paidPOIds, ...dispatchedPOIds])]

    // Get POs that have either payments or dispatches
    const purchaseOrders = await PurchaseOrder.find({
      _id: { $in: relevantPOIds }
    })
      .select('poNo poDate amountWithGst status vendor materials')
      .populate('vendor', 'vendorName name')
      .sort({ poDate: -1 })
      .lean()

    // Get all payments for these POs
    const payments = await Payment.find({
      purchaseOrderId: { $in: relevantPOIds },
      status: 'paid'
    })
      .select('purchaseOrderId amount')
      .lean()

    // Get all dispatches for these POs
    const dispatches = await MaterialDispatch.find({
      purchaseOrder: { $in: relevantPOIds },
      status: { $ne: 'cancelled' }
    })
      .select('purchaseOrder status remarks receiptStatus')
      .lean()

    console.log('Fetched dispatches (with receiptStatus):', dispatches)

    // Create maps for faster lookup
    const paymentsByPo = new Map()
    payments.forEach(payment => {
      const poId = payment.purchaseOrderId.toString()
      const current = paymentsByPo.get(poId) || []
      current.push(payment)
      paymentsByPo.set(poId, current)
    })

    const dispatchesByPo = new Map()
    dispatches.forEach(dispatch => {
      const poId = dispatch.purchaseOrder.toString()
      const current = dispatchesByPo.get(poId) || []
      current.push(dispatch)
      dispatchesByPo.set(poId, current)
    })

    // Combine data
    const reportData = purchaseOrders.map(po => {
      const poId = po._id.toString()
      const poPayments = paymentsByPo.get(poId) || []
      const poDispatches = dispatchesByPo.get(poId) || []
      const totalPaid = poPayments.reduce((sum: number, p: PaymentDoc) => sum + (p.amount || 0), 0)
      const balance = po.amountWithGst - totalPaid

      // Get material names
      const materialNames = (po.materials || [])
        .map((m: Material) => m.name)
        .join(', ')

      return {
        _id: poId,
        poNo: po.poNo,
        poDate: po.poDate,
        vendorName: po.vendor?.vendorName || po.vendor?.name || 'Unknown',
        materials: materialNames,
        totalAmount: po.amountWithGst || 0,
        paidAmount: totalPaid,
        balanceAmount: balance,
        paymentStatus: balance <= 0 ? 'Paid' : 'Due',
        payments: poPayments.map((p: PaymentDoc) => ({ amount: p.amount })),
        dispatches: poDispatches.map((d: DispatchDoc) => ({
          status: d.receiptStatus || 'pending',
          remarks: d.remarks
        }))
      }
    })

    return NextResponse.json({
      purchaseOrders: reportData
    })

  } catch (error) {
    console.error('Error in payment-vs-dispatch report:', error)
    return NextResponse.json(
      { 
        error: 'Failed to generate report',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
} 