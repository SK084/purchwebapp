import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { MaterialReceipt } from '@/models/MaterialReceipt'
import { MaterialDispatch } from '@/models/MaterialDispatch'
import mongoose from 'mongoose'
import { Payment, IPayment } from '@/models/Payment'

interface MaterialReceiptItem {
  itemName: string
  quantity: number
  receivedQuantity: number
  pendingQuantity: number
  unit?: string
  notes?: string
}

interface MaterialReceiptDocument {
  _id: mongoose.Types.ObjectId
  purchaseOrder: {
    _id: mongoose.Types.ObjectId
    poNo: string
    vendor: {
      _id: mongoose.Types.ObjectId
      vendorName: string
    }
    amountWithGst: number
    materials: Array<{
      name: string
      quantity: number
      unit: string
    }>
    paymentStatus: string
    customPoNo?: string
    poDate?: Date
  }
  status: 'Pending' | 'Partial' | 'Completed'
  expectedDate: Date
  actualDeliveryDate?: Date
  items: MaterialReceiptItem[]
  qualityCheck?: {
    passed: boolean
    comments?: string
    checkedBy?: {
      name: string
    }
    checkedAt?: Date
  }
  notes?: string
  createdAt: Date
  updatedAt: Date
}

export async function GET(request: NextRequest) {
  try {
    // Parse query parameters
    const url = new URL(request.url)
    const excludeDispatched = url.searchParams.get('excludeDispatched') === 'true'

    const session = await getServerSession(authOptions)

    if (!session) {
      return new NextResponse('Unauthorized', { status: 401 })
    }

    if (session.user.role !== 'admin') {
      return new NextResponse('Forbidden', { status: 403 })
    }

    // Ensure database connection is established
    await dbConnect()

    console.log('Fetching receipts...')
    
    const query: any = {};
    const startDate = url.searchParams.get('startDate');
    const endDate = url.searchParams.get('endDate');
    const selectedVendor = url.searchParams.get('vendorId');
    const grnNumberFilter = url.searchParams.get('grnNumber');
    const selectedPaymentStatus = url.searchParams.get('paymentStatus');

    // Apply date range filter to actualDeliveryDate or createdAt
    if (startDate || endDate) {
      query.$or = [];
      const dateQuery: any = {};
      if (startDate) {
        dateQuery.$gte = new Date(startDate);
      }
      if (endDate) {
        const endOfDay = new Date(endDate);
        endOfDay.setHours(23, 59, 59, 999);
        dateQuery.$lte = endOfDay;
      }
      query.$or.push({ actualDeliveryDate: dateQuery });
      query.$or.push({ createdAt: dateQuery });
    }

    if (grnNumberFilter) {
      query.grnNumber = new RegExp(grnNumberFilter, 'i');
    }

    // Fetch all relevant material receipts and populate necessary fields
    // Filtering by vendor and paymentStatus will be done in post-processing if direct query is complex
    let receipts = await MaterialReceipt.find(query)
      .populate({
        path: 'purchaseOrder',
        select: 'poNo customPoNo poDate vendor amountWithGst materials advanceAmount advancePercentage paymentTerm status',
        populate: [
          {
          path: 'vendor',
          select: 'vendorName'
        }
        ]
      })
      .populate('qualityCheck.checkedBy', 'name')
      .select('_id purchaseOrder status expectedDate actualDeliveryDate items qualityCheck notes createdAt updatedAt grnNumber receivedBy') // Ensure grnNumber and receivedBy are selected
      .lean()

    console.log('Found receipts (after initial query):', receipts.length)
    // console.log('First receipt (after initial query):', JSON.stringify(receipts[0], null, 2))

    // Filter by vendorId (post-query, if populated vendor is complex for direct query)
    if (selectedVendor) {
      receipts = receipts.filter(receipt => {
        const poVendorId = (receipt.purchaseOrder as any)?.vendor?._id?.toString();
        return poVendorId === selectedVendor;
      });
      console.log('Found receipts (after vendor filter):', receipts.length);
    }

    // Fetch all payments for all relevant POs in one batch
    const allPoIdsForPayments = receipts.map(r => r.purchaseOrder?._id?.toString?.() || r.purchaseOrder?._id).filter(Boolean);
    const payments = await Payment.find({ purchaseOrderId: { $in: allPoIdsForPayments } }).lean();
    // Group payments by PO ID
    const paymentsByPoId = new Map();
    payments.forEach(p => {
      const poId = p.purchaseOrderId?.toString?.() || p.purchaseOrderId;
      if (!poId) return;
      if (!paymentsByPoId.has(poId)) paymentsByPoId.set(poId, []);
      paymentsByPoId.get(poId).push(p);
    });

    // Transform the data to match the frontend expectations and apply paymentStatus filter
    const transformedReceipts = receipts.map((receipt: MaterialReceiptDocument) => {
      try {
        // Handle dates safely
        let receiptDate = new Date().toISOString()
        if (receipt.actualDeliveryDate) {
          receiptDate = new Date(receipt.actualDeliveryDate).toISOString()
        } else if (receipt.expectedDate) {
          receiptDate = new Date(receipt.expectedDate).toISOString()
        }

        // Get payments for this PO and calculate totalPaid
        const poId = receipt.purchaseOrder?._id?.toString?.() || receipt.purchaseOrder?._id;
        const paymentsForPo = paymentsByPoId.get(poId) || [];
        const totalPaid = paymentsForPo.reduce((sum: number, p: IPayment) => sum + (p.amount || 0), 0);

        // Determine payment status
        let currentPaymentStatus = 'pending';
        const poDetails = receipt.purchaseOrder as any; // Cast to any to access amountWithGst
        if (poDetails && poDetails.amountWithGst !== undefined) {
          if (totalPaid >= poDetails.amountWithGst) {
            currentPaymentStatus = 'paid';
          } else if (totalPaid > 0) {
            currentPaymentStatus = 'partial';
          }
        }

        // Transform materials data from receipt items
        const materials = (receipt.items || []).map((item: any) => {
          return {
            name: item.itemName || 'Unknown',
            quantity: Number(item.receivedQuantity) || 0,
            unit: item.unit || 'units'
          }
        })

        const transformedPo = { ...receipt.purchaseOrder, totalPaid: totalPaid };

        return {
          ...receipt,
          receiptDate: receiptDate,
          materialDispatch: {
            purchaseOrder: transformedPo, // Attach the transformed PO here
          },
          items: materials,
          currentPaymentStatus: currentPaymentStatus // Add current payment status
        }
      } catch (transformError) {
        console.error(
          `Error transforming receipt ${receipt._id}:`,
          transformError,
        )
        return {
          ...receipt,
          receiptDate: new Date().toISOString(),
          materialDispatch: {
            purchaseOrder: {},
          },
          items: [],
          error: 'Transformation failed',
          currentPaymentStatus: 'pending'
        } // Return partial data with error
      }
    }).filter(receipt => {
      // Apply payment status filter after transformation
      if (selectedPaymentStatus && receipt.currentPaymentStatus !== selectedPaymentStatus) {
        return false;
      }
      return true;
    });

    return NextResponse.json(transformedReceipts)
  } catch (error) {
    console.error('Error in GET /api/receipts:', error)
    return NextResponse.json(
      {
        error: 'Failed to fetch material receipts',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    await dbConnect()

    const data = await request.json()
    const { dispatchId, items, receivedBy, receivedDate, remarks } = data

    // Detailed logging of incoming data
    console.log('[MaterialReceipt POST] Incoming data:', JSON.stringify(data, null, 2))

    // Validate required fields
    if (!dispatchId || !items || !receivedBy || !receivedDate) {
      console.error('[MaterialReceipt POST] Missing required fields:', { dispatchId, items, receivedBy, receivedDate })
      return NextResponse.json({ 
        error: 'Missing required fields',
        details: 'dispatchId, items, receivedBy, and receivedDate are required'
      }, { status: 400 })
    }

    if (!Array.isArray(items) || items.length === 0) {
      console.error('[MaterialReceipt POST] Items array is missing or empty')
      return NextResponse.json({
        error: 'Items array is required and must not be empty',
        details: 'At least one item is required'
      }, { status: 400 })
    }

    // Validate each item
    for (const [idx, item] of items.entries()) {
      if (!item.name || typeof item.receivedQuantity !== 'number' || !item.unit) {
        console.error(`[MaterialReceipt POST] Item at index ${idx} is missing required fields`, item)
        return NextResponse.json({
          error: `Item at index ${idx} is missing required fields`,
          details: 'Each item must have name, receivedQuantity (number), and unit'
        }, { status: 400 })
      }
    }

    // Get the dispatch to get the purchase order
    const dispatch = await MaterialDispatch.findById(dispatchId)
      .populate('purchaseOrder')
      .lean()

    if (!dispatch) {
      console.error('[MaterialReceipt POST] Dispatch not found for dispatchId:', dispatchId)
      return NextResponse.json({ error: 'Dispatch not found' }, { status: 404 })
    }

    // Generate a unique grnNumber
    const latestReceipt = await MaterialReceipt.findOne({ grnNumber: { $ne: null } })
      .sort({ createdAt: -1 })
      .lean();
    let newGrnNumber = 'GRN-0001';
    if (latestReceipt && latestReceipt.grnNumber) {
      const match = latestReceipt.grnNumber.match(/GRN-(\d+)/);
      if (match) {
        newGrnNumber = `GRN-${String(Number(match[1]) + 1).padStart(4, '0')}`;
      }
    }

    // Try to create receipt and catch validation errors
    let receipt
    try {
      receipt = await MaterialReceipt.create({
        purchaseOrder: dispatch.purchaseOrder._id,
        materialDispatch: dispatchId,
        grnNumber: newGrnNumber,
        status: 'Pending',
        expectedDate: new Date(receivedDate),
        actualDeliveryDate: new Date(receivedDate),
        items: items.map((item) => ({
          itemName: item.name,
          quantity: Number(item.receivedQuantity), // Set both quantity and receivedQuantity
          receivedQuantity: Number(item.receivedQuantity),
          pendingQuantity: 0,
          unit: item.unit,
          notes: item.remarks
        })),
        notes: remarks
      })
    } catch (err) {
      console.error('[MaterialReceipt POST] Error creating receipt:', err)
      return NextResponse.json({
        error: 'Failed to create receipt',
        details: err instanceof Error ? err.message : err
      }, { status: 500 })
    }

    // Update dispatch receipt status
    await MaterialDispatch.findByIdAndUpdate(dispatchId, {
      receiptStatus: 'received'
    })

    // Populate the response
    const populatedReceipt = await MaterialReceipt.findById(receipt._id)
      .populate({
        path: 'purchaseOrder',
        select: 'poNo customPoNo poDate vendor amountWithGst',
        populate: {
          path: 'vendor',
          select: 'vendorName'
        }
      })
      .lean()

    return NextResponse.json(populatedReceipt)
  } catch (error) {
    console.error('[MaterialReceipt POST] Unexpected error:', error)
    return NextResponse.json(
      { 
        error: 'Failed to create receipt',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}