import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import { Payment } from "@/models/Payment";
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import mongoose from 'mongoose';
import { PurchaseOrder } from '@/models/PurchaseOrder';
import { ProformaInvoice } from '@/models/ProformaInvoice';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    await dbConnect();

    if (!mongoose.isValidObjectId(params.id)) {
      return NextResponse.json(
        { error: 'Invalid payment ID' },
        { status: 400 }
      );
    }

    const payment = await Payment.findById(params.id)
      .populate({
        path: 'purchaseOrderId',
        select: 'poNo customPoNo poDate advancePercentage amountWithGst',
        model: 'PurchaseOrder'
      })
      .populate({
        path: 'vendorId',
        select: 'name vendorName',
        model: 'Supplier'
      })
      .populate({
        path: 'proformaInvoiceId',
        select: 'invoiceNumber amount',
        model: 'ProformaInvoice'
      }).lean();

    console.log('API: Fetched payment (before transformation):', payment);

    if (!payment) {
      return NextResponse.json(
        { error: 'Payment not found' },
        { status: 404 }
      );
    }

    // Transform the payment object to match frontend expectations
    const transformedPayment = {
      ...payment,
      _id: payment._id.toString(),
      purchaseOrderId: payment.purchaseOrderId ? {
        _id: payment.purchaseOrderId._id.toString(),
        poNo: payment.purchaseOrderId.poNo,
        customPoNo: payment.purchaseOrderId.customPoNo || '',
        poDate: payment.purchaseOrderId.poDate?.toISOString(),
        advancePercentage: payment.purchaseOrderId.advancePercentage || 0,
        amountWithGst: payment.purchaseOrderId.amountWithGst || 0
      } : null,
      vendorId: payment.vendorId ? {
        _id: payment.vendorId._id.toString(),
        name: payment.vendorId.vendorName || payment.vendorId.name || ''
      } : null,
      proformaInvoiceId: payment.proformaInvoiceId ? {
        _id: payment.proformaInvoiceId._id.toString(),
        invoiceNumber: payment.proformaInvoiceId.invoiceNumber || '',
        amount: payment.proformaInvoiceId.amount || 0
      } : null
    };

    console.log('API: Transformed Payment:', transformedPayment);

    return NextResponse.json(transformedPayment);
  } catch (error: any) {
    console.error('Error fetching payment:', error);
    return NextResponse.json(
      { error: 'Failed to fetch payment', details: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    await dbConnect();

    if (!mongoose.isValidObjectId(params.id)) {
      return NextResponse.json(
        { error: 'Invalid payment ID' },
        { status: 400 }
      );
    }

    const body = await request.json();

    // Update payment
    const updatedPayment = await Payment.findByIdAndUpdate(
      params.id,
      body,
      { new: true, runValidators: true }
    )
      .populate('purchaseOrderId', 'poNo customPoNo poDate advancePercentage')
      .populate('vendorId', 'vendorName')
      .populate('proformaInvoiceId', 'invoiceNumber amount')
      .lean();

    if (!updatedPayment) {
      return NextResponse.json(
        { error: 'Payment not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ...updatedPayment,
      _id: updatedPayment._id.toString(),
      purchaseOrderId: updatedPayment.purchaseOrderId ? {
        _id: updatedPayment.purchaseOrderId._id.toString(),
        poNo: updatedPayment.purchaseOrderId.poNo,
        customPoNo: updatedPayment.purchaseOrderId.customPoNo || '',
        poDate: updatedPayment.purchaseOrderId.poDate?.toISOString(),
        advancePercentage: updatedPayment.purchaseOrderId.advancePercentage || 0,
        amountWithGst: updatedPayment.purchaseOrderId.amountWithGst || 0,
      } : null,
      vendorId: updatedPayment.vendorId ? {
        _id: updatedPayment.vendorId._id.toString(),
        name: updatedPayment.vendorId.vendorName || updatedPayment.vendorId.name || '',
      } : null,
      proformaInvoiceId: updatedPayment.proformaInvoiceId ? {
        _id: updatedPayment.proformaInvoiceId._id.toString(),
        invoiceNumber: updatedPayment.proformaInvoiceId.invoiceNumber || '',
        amount: updatedPayment.proformaInvoiceId.amount || 0,
      } : null,
    });
  } catch (error: any) {
    console.error('Error updating payment:', error);
    return NextResponse.json(
      { error: 'Failed to update payment', details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    await dbConnect()

    // Validate payment ID
    if (!mongoose.isValidObjectId(params.id)) {
      return NextResponse.json(
        { error: 'Invalid payment ID' },
        { status: 400 }
      )
    }

    // Find and store payment details before deletion
    const payment = await Payment.findById(params.id)
    if (!payment) {
      return NextResponse.json(
        { error: 'Payment not found' },
        { status: 404 }
      )
    }

    // Get the purchase order
    const purchaseOrder = await PurchaseOrder.findById(payment.purchaseOrderId)
    if (!purchaseOrder) {
      return NextResponse.json(
        { error: 'Purchase order not found' },
        { status: 404 }
      )
    }

    // Calculate remaining payments after deletion
    const remainingPayments = await Payment.find({
      purchaseOrderId: payment.purchaseOrderId,
      _id: { $ne: payment._id },
      status: 'paid'
    })

    const totalPaid = remainingPayments.reduce((sum, p) => sum + (p.amount || 0), 0)

    // Update purchase order status based on remaining payments
    if (totalPaid >= purchaseOrder.amountWithGst) {
      purchaseOrder.status = 'Completed'
    } else {
      // If not fully paid anymore, set to Approved
      purchaseOrder.status = 'Approved'
    }
    await purchaseOrder.save()

    // Update proforma invoice status if needed
    if (payment.proformaInvoiceId) {
      const invoice = await ProformaInvoice.findById(payment.proformaInvoiceId)
      if (invoice) {
        const invoicePayments = await Payment.find({
          proformaInvoiceId: payment.proformaInvoiceId,
          _id: { $ne: payment._id },
          status: 'paid'
        })
        const totalInvoicePaid = invoicePayments.reduce((sum, p) => sum + (p.amount || 0), 0)
        
        if (totalInvoicePaid >= invoice.amount) {
          invoice.status = 'paid'
        } else if (totalInvoicePaid > 0) {
          invoice.status = 'partial'
        } else {
          invoice.status = 'pending'
        }
        await invoice.save()
      }
    }

    // Delete the payment
    await Payment.findByIdAndDelete(params.id)

    return NextResponse.json({ message: 'Payment deleted successfully' })
  } catch (error: any) {
    console.error('Failed to delete payment:', error)
    return NextResponse.json(
      { error: 'Failed to delete payment', details: error.message },
      { status: 500 }
    )
  }
} 