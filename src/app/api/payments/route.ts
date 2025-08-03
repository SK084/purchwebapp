import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import { Payment } from "@/models/Payment";
import { PurchaseOrder } from "@/models/PurchaseOrder";
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import mongoose from 'mongoose'
import { ProformaInvoice } from '@/models/ProformaInvoice'
import { MaterialDispatch } from '@/models/MaterialDispatch'
import { Receipt } from '@/models/Receipt'

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json(
        { 
          data: [],
          success: false,
          message: 'Unauthorized' 
        },
        { status: 401 }
      )
    }

    // Connect to database with retry
    let retries = 3
    let connected = false
    let error = null
    
    while (retries > 0 && !connected) {
      try {
        await dbConnect()
        connected = true
      } catch (err) {
        console.error('Database connection error:', err)
        retries--
        error = err
        if (retries === 0) {
          return NextResponse.json(
            { 
              data: [],
              success: false,
              message: 'Database connection failed',
              error: err instanceof Error ? err.message : 'Unknown error' 
            },
            { status: 500 }
          )
        }
        await new Promise(resolve => setTimeout(resolve, 1000))
      }
    }
    
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const vendorId = searchParams.get('vendorId')
    const poId = searchParams.get('poId')
    const search = searchParams.get('search')
    const paymentType = searchParams.get('paymentType')
    const listType = searchParams.get('listType') // 'advance', 'balance', 'paid-advance', 'paid-full'
    const reportType = searchParams.get('reportType') // Added reportType check

    // Build query
    const query: any = {}

    // Add status to query if provided
    if (status) {
      query.status = status
    }

    if (vendorId && mongoose.isValidObjectId(vendorId)) {
      query.vendorId = vendorId
    }

    if (poId && mongoose.isValidObjectId(poId)) {
      query.purchaseOrderId = poId
    }

    if (paymentType) {
      query.paymentType = paymentType
    }

    if (search) {
      query.$or = [
        { referenceNumber: { $regex: search, $options: 'i' } },
        { remarks: { $regex: search, $options: 'i' } }
      ]
    }

    // Get all payments with populated fields
      const payments = await Payment.find(query)
        .populate({
          path: 'purchaseOrderId',
          select: 'poNo customPoNo poDate advancePercentage advanceAmount amountWithGst status materials',
          model: 'PurchaseOrder'
        })
        .populate({
          path: 'vendorId',
          select: 'name vendorName',
          model: 'Supplier'
        })
        .populate({
          path: 'proformaInvoiceId',
          select: 'invoiceNumber amount status',
          model: 'ProformaInvoice'
        })
        .sort({ paymentDate: -1 })
        .lean();
      
      // Get all material dispatches with received status
      const receivedDispatches = await MaterialDispatch.find({
        receiptStatus: 'received'
      })
      .populate({
        path: 'purchaseOrder',
        select: '_id poNo customPoNo poDate advancePercentage advanceAmount amountWithGst materials status vendor'
      })
      .lean();

    // Get all receipts and populate their material dispatches
    const receipts = await Receipt.find()
      .populate({
        path: 'materialDispatch',
        select: 'purchaseOrder',
        populate: {
          path: 'purchaseOrder',
          select: '_id poNo customPoNo poDate advancePercentage advanceAmount amountWithGst materials status vendor'
        }
      })
      .lean();

    console.log('Found receipts:', receipts.length);
    console.log('Found received dispatches:', receivedDispatches.length);

      // Create a map of received PO details
      const receivedPOMap = new Map();
    
    // Add dispatches to the map
      receivedDispatches.forEach(dispatch => {
        if (dispatch.purchaseOrder) {
        receivedPOMap.set(dispatch.purchaseOrder._id.toString(), {
            dispatch,
          purchaseOrder: dispatch.purchaseOrder,
          type: 'dispatch'
          });
        }
      });

    // Add receipts to the map through their material dispatches
    receipts.forEach(receipt => {
      if (receipt.materialDispatch?.purchaseOrder) {
        const po = receipt.materialDispatch.purchaseOrder;
        receivedPOMap.set(po._id.toString(), {
          receipt,
          purchaseOrder: po,
          type: 'receipt'
        });
      }
    });

    console.log('Received POs Map:', Array.from(receivedPOMap.entries()).map(([id, data]) => ({
      poId: id,
      poNo: data.purchaseOrder.poNo,
      type: data.type
    })));

    // Get all purchase orders
    const purchaseOrders = await PurchaseOrder.find()
      .populate('vendor', 'name vendorName')
      .lean();

    // Calculate payment status for each PO
      const poPaymentStatus = new Map();
    payments.forEach(payment => {
      if (payment.purchaseOrderId) {
        const poId = payment.purchaseOrderId._id.toString();
        const currentStatus = poPaymentStatus.get(poId) || {
          totalPaid: 0,
          advancePaid: 0,
          hasAdvancePending: false,
          hasAdvancePaid: false,
          isFullyPaid: false
        };

        // Update total paid amount
        currentStatus.totalPaid += payment.amount || 0;

        // Update advance payment status
        if (payment.paymentType === 'advance') {
          currentStatus.advancePaid += payment.amount || 0;
          currentStatus.hasAdvancePaid = true;
        }

        // Check if advance is pending
        const po = payment.purchaseOrderId;
        if (po && po.advanceAmount) {
          currentStatus.hasAdvancePending = currentStatus.advancePaid < po.advanceAmount;
        }

        // Check if fully paid
        currentStatus.isFullyPaid = currentStatus.totalPaid >= (po?.amountWithGst || 0);

        poPaymentStatus.set(poId, currentStatus);
      }
    });

    console.log('Payment Status Map:', Array.from(poPaymentStatus.entries()).map(([id, status]) => ({
      poId: id,
      totalPaid: status.totalPaid,
      isFullyPaid: status.isFullyPaid
    })));

    // Get all proforma invoices
    const proformaInvoices = await ProformaInvoice.find()
      .select('purchaseOrder')
      .lean();

    // Create a set of PO IDs that have proforma invoices
    const poIdsWithProforma = new Set(
      proformaInvoices
        .map(invoice => invoice.purchaseOrder?.toString())
        .filter(Boolean)
    );

    let finalPayments = payments;

      // Filter payments based on list type
    if (listType && reportType !== 'full') {
        switch (listType) {
          case 'balance':
          // First, get all POs with receipts/dispatches
          const receivedPOs = Array.from(receivedPOMap.entries()).map(([id, data]) => ({
            poId: id,
            po: data.purchaseOrder,
            type: data.type
          }));

          // Create payment entries for each received PO
          const receivedPayments = receivedPOs.map(({ poId, po }) => {
            const status = poPaymentStatus.get(poId);
            const totalPaid = status?.totalPaid || 0;
            const amountWithGst = po.amountWithGst || 0;

            // Determine payment status
            let paymentStatus = 'Pending';
            if (totalPaid >= amountWithGst) {
              paymentStatus = 'Paid';
            } else if (totalPaid > 0) {
              paymentStatus = 'Partial';
            }

                    return {
                      _id: new mongoose.Types.ObjectId(),
                      purchaseOrderId: {
                        _id: po._id,
                        poNo: po.poNo,
                        customPoNo: po.customPoNo,
                        poDate: po.poDate,
                        advancePercentage: po.advancePercentage,
                        advanceAmount: po.advanceAmount,
                        amountWithGst: po.amountWithGst,
                        materials: po.materials,
                        status: po.status
                      },
                      vendorId: po.vendor,
              amount: totalPaid,
                      paymentDate: new Date(),
              status: 'pending',
              paymentStatus
            };
          });

          // Filter to only include unpaid or partial payments
          finalPayments = receivedPayments.filter(payment => {
            return payment.paymentStatus === 'Pending' || payment.paymentStatus === 'Partial';
          });
          break;
        case 'advance':
          console.log('Starting advance payment filtering...');
          console.log('Initial payments count:', payments.length);
          console.log('POs with proforma:', Array.from(poIdsWithProforma));
          console.log('Received POs:', Array.from(receivedPOMap.keys()));
          
          // Show POs with pending advance payments
          finalPayments = payments.filter(p => {
            const poId = p.purchaseOrderId?._id.toString();
                const status = poPaymentStatus.get(poId);
            const hasProforma = poIdsWithProforma.has(poId);
                const isReceived = receivedPOMap.has(poId);
                
            console.log('Checking PO:', {
              poNo: p.purchaseOrderId?.poNo,
              poId,
              status: status ? {
                hasAdvancePending: status.hasAdvancePending,
                advanceAmount: status.advanceAmount,
                advancePaid: status.advancePaid,
                advancePercentage: p.purchaseOrderId?.advancePercentage
              } : 'No status',
              hasProforma,
              isReceived
            });
                
                // Include if:
            // 1. Has pending advance payment AND
            // 2. No proforma invoice AND
            // 3. Not received
            return status?.hasAdvancePending && !hasProforma && !isReceived;
          });
          
          console.log('Filtered payments count:', finalPayments.length);
          break;
          case 'paid-advance':
            // Show POs with paid advance but not fully paid
          finalPayments = payments.filter(p => {
              const status = poPaymentStatus.get(p.purchaseOrderId?._id.toString())
              return status?.hasAdvancePaid && !status?.isFullyPaid
            })
            break
          case 'paid-full':
            // Show fully paid POs
          finalPayments = payments.filter(p => {
              const status = poPaymentStatus.get(p.purchaseOrderId?._id.toString())
              return status?.isFullyPaid
            })
            break
        }
      }

      // Transform payments to match frontend expectations
    const transformedPayments = finalPayments.map(payment => {
        const paymentObj: any = {
          ...payment,
          _id: payment._id.toString()
        }
        
        if (payment.purchaseOrderId) {
        const poId = payment.purchaseOrderId._id.toString();
        const status = poPaymentStatus.get(poId);
        const isReceived = receivedPOMap.has(poId);
        const totalPaid = status?.totalPaid || 0;
        const amountWithGst = payment.purchaseOrderId.amountWithGst || 0;

        // Calculate payment status
        let paymentStatus = 'Pending';
        if (totalPaid >= amountWithGst) {
          paymentStatus = 'Paid';
        } else if (totalPaid > 0) {
          paymentStatus = 'Partial';
        }

          paymentObj.purchaseOrderId = {
            _id: payment.purchaseOrderId._id.toString(),
            poNo: payment.purchaseOrderId.poNo,
            customPoNo: payment.purchaseOrderId.customPoNo,
            poDate: payment.purchaseOrderId.poDate,
            advancePercentage: payment.purchaseOrderId.advancePercentage,
          advanceAmount: payment.purchaseOrderId.advanceAmount,
            amountWithGst: payment.purchaseOrderId.amountWithGst,
            status: payment.purchaseOrderId.status,
          materials: payment.purchaseOrderId.materials || [],
          isReceived,
          totalPaid: status?.totalPaid || 0,
          advancePaid: status?.advancePaid || 0,
          paymentStatus
        }
      }

        if (payment.vendorId) {
          paymentObj.vendorId = {
            _id: payment.vendorId._id.toString(),
            name: payment.vendorId.vendorName || payment.vendorId.name
          }
        }

        if (payment.proformaInvoiceId) {
          paymentObj.proformaInvoiceId = {
            _id: payment.proformaInvoiceId._id.toString(),
            invoiceNumber: payment.proformaInvoiceId.invoiceNumber,
            amount: payment.proformaInvoiceId.amount,
            status: payment.proformaInvoiceId.status
          }
        }

        return paymentObj
      })

      return NextResponse.json({
        data: transformedPayments,
        success: true,
        message: 'Payments fetched successfully'
      })
  } catch (error: any) {
    console.error('Error fetching payments:', error)
    return NextResponse.json(
      { 
        data: [],
        success: false,
        message: 'Failed to fetch payments',
        error: error.message 
      },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    await dbConnect()

    const body = await request.json()
    console.log('Received payment data:', body)

    // Validate required fields
    const requiredFields = [
      'purchaseOrderId',
      'vendorId',
      'paymentType',
      'amount',
      'paymentMethod',
      'paymentDate'
    ]

    const missingFields = requiredFields.filter(field => !body[field])
    if (missingFields.length > 0) {
      console.error('Missing required fields:', missingFields)
        return NextResponse.json(
        { error: 'Missing required fields', details: missingFields },
          { status: 400 }
        )
    }

    // Validate payment type
    const validPaymentTypes = ['advance', 'partial', 'final']
    if (!validPaymentTypes.includes(body.paymentType)) {
      return NextResponse.json(
        { error: 'Invalid payment type' },
        { status: 400 }
      )
    }

    // Validate amount
    if (typeof body.amount !== 'number' || body.amount <= 0) {
      return NextResponse.json(
        { error: 'Invalid payment amount' },
        { status: 400 }
      )
    }

    // Get the purchase order to validate payment amounts
    const purchaseOrder = await PurchaseOrder.findById(body.purchaseOrderId)
    if (!purchaseOrder) {
      return NextResponse.json(
        { error: 'Purchase order not found' },
        { status: 404 }
      )
    }

    // Calculate total base amount and advance amount
    const totalBaseAmount = purchaseOrder.materials.reduce((sum: number, material: { quantity: number; baseAmount: number }) => {
      return sum + (material.quantity * material.baseAmount)
    }, 0)
    const advancePercentage = purchaseOrder.advancePercentage || 0
    const advanceAmount = Math.round((totalBaseAmount * advancePercentage) / 100)

    // Get existing payments for this purchase order
    const existingPayments = await Payment.find({ purchaseOrderId: body.purchaseOrderId })
    const totalPaid = existingPayments.reduce((sum, payment) => sum + payment.amount, 0)

    // Validate payment amount based on payment type
    if (body.paymentType === 'advance') {
      const remainingAdvance = advanceAmount - totalPaid
      if (body.amount > remainingAdvance) {
        return NextResponse.json(
          { error: 'Advance payment amount exceeds allowed limit' },
          { status: 400 }
        )
      }
    } else {
      const remainingBalance = purchaseOrder.amountWithGst - totalPaid
      if (body.amount > remainingBalance) {
        return NextResponse.json(
          { error: 'Payment amount exceeds remaining balance' },
          { status: 400 }
        )
      }
    }

    // Create the payment with all required fields
    const payment = new Payment({
      purchaseOrderId: body.purchaseOrderId,
      vendorId: body.vendorId,
      paymentType: body.paymentType,
      amount: body.amount,
      balanceAmount: body.balanceAmount || Math.max(0, purchaseOrder.amountWithGst - (totalPaid + body.amount)),
      status: 'paid',
      paymentMethod: body.paymentMethod,
      paymentDate: new Date(body.paymentDate),
      referenceNumber: body.referenceNumber || '',
      remarks: body.remarks || '',
      totalAmount: purchaseOrder.amountWithGst,
      totalPaid: totalPaid + body.amount,
      advanceAmount,
      advancePercentage
    })

    // Save the payment
    const savedPayment = await payment.save()
    console.log('Payment saved successfully:', savedPayment)

    // Update the purchase order's total paid amount
    await PurchaseOrder.findByIdAndUpdate(body.purchaseOrderId, {
      $inc: { totalPaid: body.amount }
    })

    return NextResponse.json({
      success: true,
      data: savedPayment,
      message: 'Payment created successfully'
    }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating payment:', error)
    return NextResponse.json(
      { 
        success: false,
        error: 'Error creating payment', 
        details: error.message 
      },
      { status: 500 }
    )
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    await dbConnect();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: "Payment ID is required" },
        { status: 400 }
      );
    }

    const payment = await Payment.findById(id);
    if (!payment) {
      return NextResponse.json(
        { error: "Payment not found" },
        { status: 404 }
      );
    }

    // Update the purchase order to remove the payment amount
    if (payment.paymentType === 'advance') {
      await PurchaseOrder.findByIdAndUpdate(payment.purchaseOrderId, {
        $inc: { advancePaid: -payment.amount }
      });
    } else {
      await PurchaseOrder.findByIdAndUpdate(payment.purchaseOrderId, {
        $inc: { totalPaid: -payment.amount }
      });
    }

    await Payment.findByIdAndDelete(id);

    return NextResponse.json({ message: "Payment deleted successfully" });
  } catch (error: any) {
    console.error("Failed to delete payment:", error);
    return NextResponse.json(
      { error: "Failed to delete payment", details: error.message },
      { status: 500 }
    );
  }
} 