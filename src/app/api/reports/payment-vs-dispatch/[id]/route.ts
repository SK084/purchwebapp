import { NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/mongodb'
import mongoose from 'mongoose'

interface Material {
  name: string
}

interface PurchaseOrder extends mongoose.Document {
  poNo: string
  poDate: Date
  amountWithGst: number
  materials: Material[]
  vendor: mongoose.Types.ObjectId | string
}

interface Payment extends mongoose.Document {
  _id: mongoose.Types.ObjectId
  amount: number
  paymentDate: Date
  paymentType?: string
  paymentMode?: string
  referenceNumber?: string
  referenceNo?: string
  remarks?: string
  status: string
  purchaseOrderId: mongoose.Types.ObjectId
}

interface Dispatch extends mongoose.Document {
  _id: mongoose.Types.ObjectId
  dispatchDate: Date
  quantity: number
  status: string
  remarks?: string
  purchaseOrder: mongoose.Types.ObjectId
}

interface Vendor extends mongoose.Document {
  vendorName?: string
  name?: string
}

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const conn = await connectToDatabase()
    const id = params.id

    // Validate ObjectId
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { error: 'Invalid purchase order ID' },
        { status: 400 }
      )
    }

    const poObjectId = id // mongoose will convert this to ObjectId internally

    // Get purchase order details
    const purchaseOrder = await conn.models.PurchaseOrder.findById(poObjectId)
      .select('poNo poDate amountWithGst materials vendor')
      .lean()

    if (!purchaseOrder) {
      return NextResponse.json(
        { error: 'Purchase order not found' },
        { status: 404 }
      )
    }

    // Get vendor details
    const vendor = await conn.models.Supplier.findById(purchaseOrder.vendor)
      .select('vendorName name')
      .lean()

    // Get all payments for this PO
    const payments = await conn.models.Payment.find({ 
      purchaseOrderId: poObjectId,
      status: 'paid'
    })
      .sort({ paymentDate: 1 })
      .lean() as Payment[]

    // Get all dispatches for this PO
    const dispatches = await conn.models.MaterialDispatch.find({ purchaseOrder: poObjectId })
      .sort({ dispatchDate: 1 })
      .lean() as Dispatch[]

    // Calculate payment totals
    const totalPaid = payments.reduce((sum: number, payment: Payment) => sum + (payment.amount || 0), 0)
    const totalAmount = purchaseOrder.amountWithGst || 0
    const balanceAmount = totalAmount - totalPaid

    // Format materials
    const materialNames = purchaseOrder.materials
      ? purchaseOrder.materials.map((m: Material) => m.name).join(', ')
      : ''

    // Format the response according to frontend expectations
    const formattedResponse = {
      purchaseOrder: {
        _id: purchaseOrder._id.toString(),
        poNo: purchaseOrder.poNo,
        poDate: purchaseOrder.poDate,
        vendorName: vendor?.vendorName || vendor?.name || 'Unknown Vendor',
        materials: materialNames,
        totalAmount: totalAmount,
        paidAmount: totalPaid,
        balanceAmount: balanceAmount,
        paymentStatus: totalPaid >= totalAmount ? 'Paid' : 'Due'
      },
      payments: payments.map((payment: Payment) => ({
        _id: payment._id.toString(),
        date: payment.paymentDate,
        amount: payment.amount,
        paymentMode: payment.paymentType || payment.paymentMode || 'N/A',
        referenceNo: payment.referenceNumber || payment.referenceNo || '-',
        remarks: payment.remarks || ''
      })),
      dispatches: dispatches.map((dispatch: Dispatch) => ({
        _id: dispatch._id.toString(),
        date: dispatch.dispatchDate,
        quantity: dispatch.quantity || 0,
        status: dispatch.status || 'pending',
        remarks: dispatch.remarks || ''
      }))
    }

    return NextResponse.json(formattedResponse)

  } catch (error) {
    console.error('Error fetching PO details:', error)
    return NextResponse.json(
      { error: 'Failed to fetch purchase order details' },
      { status: 500 }
    )
  }
} 