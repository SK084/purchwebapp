import { NextResponse } from 'next/server'
import connectDB from '@/lib/db'
import { Types } from 'mongoose'
import { Payment, IPayment } from '@/models/Payment'
import { Invoice, IInvoice } from '@/models/Invoice'

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB()
    const payments = await Payment
      .find({ invoiceId: params.id })
      .sort({ date: -1 })
      .lean()

    return NextResponse.json(payments)
  } catch (error) {
    console.error('Error fetching payments:', error)
    return NextResponse.json(
      { error: 'Failed to fetch payments' },
      { status: 500 }
    )
  }
}

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { amount, reference, date } = await request.json()

    if (!amount || !reference || !date) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    await connectDB()

    // Get invoice to check remaining amount
    const invoice = await Invoice
      .findById(params.id)
      .lean() as IInvoice | null

    if (!invoice) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      )
    }

    const remainingAmount = invoice.totalAmount - (invoice.paidAmount || 0)
    if (amount > remainingAmount) {
      return NextResponse.json(
        { error: 'Payment amount exceeds remaining balance' },
        { status: 400 }
      )
    }

    // Create payment record
    const payment = await Payment.create({
      invoiceId: params.id,
      amount,
      reference,
      date: new Date(date)
    }) as IPayment

    // Calculate new paid amount and status
    const newPaidAmount = (invoice.paidAmount || 0) + amount
    const newStatus = newPaidAmount >= invoice.totalAmount ? 'paid' : 'partially_paid'

    // Update invoice paid amount and status
    await Invoice.findByIdAndUpdate(
      params.id,
      {
        $set: {
          paidAmount: newPaidAmount,
          status: newStatus
        }
      }
    )

    return NextResponse.json({
      ...payment.toObject(),
      invoiceStatus: newStatus,
      remainingAmount: invoice.totalAmount - newPaidAmount
    })
  } catch (error) {
    console.error('Error creating payment:', error)
    return NextResponse.json(
      { error: 'Failed to create payment' },
      { status: 500 }
    )
  }
}
