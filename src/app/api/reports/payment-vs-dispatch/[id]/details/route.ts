import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { PurchaseOrder } from '@/models/PurchaseOrder'
import { Payment } from '@/models/Payment'
import { MaterialDispatch } from '@/models/MaterialDispatch'
import mongoose from 'mongoose'
import { IPurchaseOrder } from '@/types/purchase-order'
import { IPayment } from '@/models/Payment'
import { IMaterialDispatch } from '@/models/MaterialDispatch'
import { IMaterial } from '@/types/purchase-order'

interface IVendor {
  _id: mongoose.Types.ObjectId
  vendorName?: string
  name?: string
}

interface IPurchaseOrderWithVendor extends Omit<IPurchaseOrder, 'vendor'> {
  vendor?: IVendor
}

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  console.log('\n=== Starting PO Details API Request ===');
  console.log('Request URL:', request.url);
  console.log('Request headers:', Object.fromEntries(request.headers.entries()));

  const headers = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET',
  }

  try {
    console.log('\nStep 1: Authentication Check');
    console.log('Checking session for PO ID:', params.id);

    // Check authentication
    const session = await getServerSession(authOptions)
    console.log('Session status:', {
      exists: !!session,
      user: session?.user ? {
        id: session.user.id,
        email: session.user.email,
        role: session.user.role
      } : null
    });

    if (!session) {
      console.log('Authentication failed: No session found');
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers }
      )
    }

    console.log('\nStep 2: Database Connection');
    // Connect to database
    await dbConnect()
    const id = params.id

    // Validate ObjectId
    if (!mongoose.isValidObjectId(id)) {
      console.log('Validation failed: Invalid ObjectId format:', id);
      return NextResponse.json(
        { error: 'Invalid purchase order ID' },
        { status: 400, headers }
      )
    }

    console.log('\nStep 3: Fetching Purchase Order');
    console.log('Looking for PO with ID:', id);
    
    // Get purchase order details
    const purchaseOrder = await PurchaseOrder.findById<IPurchaseOrderWithVendor>(id)
      .populate<{ vendor: IVendor }>('vendor', 'vendorName name')
      .lean()

    if (!purchaseOrder) {
      console.log('Purchase order not found in database:', id);
      return NextResponse.json(
        { error: 'Purchase order not found' },
        { status: 404, headers }
      )
    }

    console.log('Found purchase order:', {
      id: purchaseOrder._id.toString(),
      poNo: purchaseOrder.poNo,
      vendor: purchaseOrder.vendor?._id.toString()
    });

    console.log('\nStep 5: Fetching Related Records');
    // Get all payments for this PO
    console.log('Fetching payments...');
    const payments = await Payment.find<IPayment>({ 
      purchaseOrderId: id,
      status: 'paid'
    })
    .sort({ paymentDate: 1 })
    .lean()
    console.log('Found payments:', payments.length);

    // Get all dispatches for this PO
    console.log('Fetching dispatches...');
    const dispatches = await MaterialDispatch.find<IMaterialDispatch>({ 
      purchaseOrder: id
    })
    .sort({ dispatchDate: 1 })
    .lean()
    console.log('Found dispatches:', dispatches.length);

    console.log('\nStep 6: Calculating Totals');
    // Calculate payment totals
    const totalPaid = payments.reduce((sum, payment) => sum + (payment.amount || 0), 0)
    const totalAmount = purchaseOrder.amountWithGst || 0
    const balanceAmount = totalAmount - totalPaid

    console.log('Payment totals:', {
      totalPaid,
      totalAmount,
      balanceAmount
    });

    // Format materials
    const materialNames = purchaseOrder.materials && Array.isArray(purchaseOrder.materials)
      ? purchaseOrder.materials.map((m: IMaterial) => m.name || 'Unknown Material').join(', ')
      : 'No materials specified'

    console.log('\nStep 7: Formatting Response');
    // Format the response according to frontend expectations
    const formattedResponse = {
      purchaseOrder: {
        _id: purchaseOrder._id.toString(),
        poNo: purchaseOrder.poNo || 'N/A',
        poDate: purchaseOrder.poDate || new Date(),
        vendorName: purchaseOrder.vendor?.vendorName || purchaseOrder.vendor?.name || 'Unknown Vendor',
        materials: materialNames,
        totalAmount: totalAmount,
        paidAmount: totalPaid,
        balanceAmount: balanceAmount,
        paymentStatus: totalPaid >= totalAmount ? 'Paid' : 'Due'
      },
      payments: payments.map((payment) => ({
        _id: payment._id.toString(),
        date: payment.paymentDate,
        amount: payment.amount,
        paymentMode: payment.paymentMethod,
        referenceNo: payment.referenceNumber || '-',
        remarks: payment.remarks || ''
      })),
      dispatches: dispatches.map((dispatch) => ({
        _id: dispatch._id.toString(),
        date: dispatch.dispatchDate,
        quantity: dispatch.quantity || 0,
        status: dispatch.receiptStatus || 'pending',
        remarks: dispatch.remarks || ''
      }))
    }

    console.log('Response prepared successfully');
    console.log('=== API Request Completed Successfully ===\n');
    return NextResponse.json(formattedResponse, { headers })

  } catch (error) {
    console.error('\nError in payment-vs-dispatch details:', error);
    console.error('Stack trace:', error instanceof Error ? error.stack : 'No stack trace');
    console.log('=== API Request Failed ===\n');
    return NextResponse.json(
      { 
        error: 'Failed to fetch purchase order details',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500, headers }
    )
  }
}