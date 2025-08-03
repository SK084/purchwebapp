import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { MaterialReceipt } from '@/models/MaterialReceipt'
import { MaterialDispatch } from '@/models/MaterialDispatch'
import { PurchaseOrder } from '@/models/PurchaseOrder'
import { Payment } from '@/models/Payment'
import { IMaterialDispatch } from '@/types/material-dispatch'
import { IMaterialReceipt } from '@/models/MaterialReceipt'
import mongoose from 'mongoose'

interface MaterialReceiptItem {
  itemName: string;
  quantity: number;
  receivedQuantity: number;
  pendingQuantity: number;
  unit?: string;
}

interface PurchaseOrderMaterial {
  name: string;
  quantity: number;
  unit?: string;
}

export async function GET(request: Request) {
  console.log('=== PENDING DELIVERIES API CALLED ===')
  
  try {
    console.log('Starting pending deliveries request...')
    
    const session = await getServerSession(authOptions)
    console.log('Session check:', { 
      hasSession: !!session, 
      userRole: session?.user?.role 
    })
    
    if (!session?.user || session.user.role !== 'admin') {
      console.log('❌ Unauthorized access attempt')
      return NextResponse.json(
        { error: 'Unauthorized access' },
        { status: 401 }
      )
    }

    console.log('✅ User authenticated:', session.user.email)

    // Get status filter from URL
    const { searchParams } = new URL(request.url)
    const statusFilter = searchParams.get('status')
    console.log('Status filter:', statusFilter)

    // Connect to database
    console.log('Connecting to database...')
    try {
      const mongoose = await dbConnect()
      console.log('✅ Database connected')
      console.log('Database connection state:', mongoose.connection.readyState)
      console.log('Database name:', mongoose.connection.name)
      console.log('Database host:', mongoose.connection.host)

      // Check if MongoDB is running
      if (mongoose.connection.readyState !== 1) {
        console.error('❌ MongoDB is not connected')
        return NextResponse.json(
          { error: 'Database connection failed - MongoDB is not running' },
          { status: 500 }
        )
      }

      // List all collections to verify database access
      const collections = await mongoose.connection.db.listCollections().toArray()
      console.log('Available collections:', collections.map((c: { name: string }) => c.name))

      // Check if required collections exist
      const requiredCollections = ['purchaseorders', 'materialreceipts', 'materialdispatches', 'payments']
      const missingCollections = requiredCollections.filter(
        required => !collections.some((c: { name: string }) => c.name.toLowerCase() === required.toLowerCase())
      )

      if (missingCollections.length > 0) {
        console.error('❌ Missing required collections:', missingCollections)
        return NextResponse.json(
          { 
            error: 'Missing required collections',
            details: `The following collections are missing: ${missingCollections.join(', ')}`
          },
          { status: 500 }
        )
      }
    } catch (error) {
      console.error('❌ Database connection error:', error)
      return NextResponse.json(
        { 
          error: 'Database connection failed',
          details: error instanceof Error ? error.message : 'Unknown error'
        },
        { status: 500 }
      )
    }

    // First, let's check if we can find any purchase orders with a simple query
    console.log('\nChecking for purchase orders with simple query...')
    let allPOs
    try {
      allPOs = await PurchaseOrder.find().lean()
      console.log('All POs found (simple query):', allPOs.length)
      if (allPOs.length > 0) {
        console.log('Sample PO:', JSON.stringify(allPOs[0], null, 2))
      } else {
        console.log('No purchase orders found in the database')
        return NextResponse.json([], { status: 200 })
      }
    } catch (error) {
      console.error('❌ Error fetching purchase orders:', error)
      return NextResponse.json(
        { 
          error: 'Failed to fetch purchase orders',
          details: error instanceof Error ? error.message : 'Unknown error'
        },
        { status: 500 }
      )
    }

    // Now try the full query with population
    console.log('\nFetching purchase orders with full details...')
    let purchaseOrders
    try {
      let query: any = {}
      
      switch (statusFilter) {
        case 'pending':
          query.status = 'Pending'
          break
        case 'approved':
          query.status = 'Approved'
          break
        case 'completed':
          query.status = 'Completed'
          break
        case 'pending_delivery':
          // POs that have dispatches but not all items received
          query.status = { $in: ['Approved', 'In Progress'] }
          break
        case 'payment_pending':
          // POs that have payments pending
          query.status = { $in: ['Approved', 'In Progress'] }
          break
        case 'all':
        default:
          // No status filter, get all POs
          break
      }

      purchaseOrders = await PurchaseOrder.find(query)
        .populate({
          path: 'vendor',
          select: 'name vendorName',
          options: { strictPopulate: false }
        })
        .select('_id poNo customPoNo poDate vendor createdAt materials status deliveryDate')
        .lean()
        .exec()

      console.log('📦 Found purchase orders:', purchaseOrders?.length || 0)
      if (purchaseOrders?.length > 0) {
        console.log('PO Details:')
        purchaseOrders.forEach(po => {
          console.log(`- PO ${po.poNo}:`, {
            id: po._id,
            status: po.status,
            materials: po.materials?.length || 0,
            deliveryDate: po.deliveryDate,
            vendor: po.vendor,
            firstMaterial: po.materials && po.materials.length > 0 ? po.materials[0] : 'No materials'
          })
        })
      } else {
        console.log('❌ No purchase orders found in the database')
        return NextResponse.json([], { status: 200 })
      }

      // --- Admin Overview Modal Transformation ---
      if (statusFilter === 'all') {
        const overview = purchaseOrders.map(po => ({
          poNumber: po.poNo,
          supplier: po.vendor?.vendorName || po.vendor?.name || 'Unknown Supplier',
          status: po.status,
          expectedDate: po.deliveryDate || po.createdAt,
          items: Array.isArray(po.materials)
            ? po.materials.map((mat: PurchaseOrderMaterial) => ({
                name: mat.name,
                message: `Qty: ${mat.quantity} ${mat.unit || ''}`.trim()
              }))
            : []
        }));
        return NextResponse.json(overview, { status: 200 });
      }
    } catch (error) {
      console.error('❌ Error fetching purchase orders with details:', error)
      return NextResponse.json(
        { 
          error: 'Failed to fetch purchase order details',
          details: error instanceof Error ? error.message : 'Unknown error'
        },
        { status: 500 }
      )
    }

    // Fetch all material receipts
    console.log('\nFetching material receipts...')
    let materialReceipts
    try {
      materialReceipts = await MaterialReceipt.find()
        .populate({
          path: 'purchaseOrder',
          select: '_id poNo',
          options: { strictPopulate: false }
        })
        .lean()
        .exec()
      console.log('📦 Found material receipts:', materialReceipts?.length || 0)
      if (materialReceipts && materialReceipts.length > 0) {
        console.log('First material receipt (sample):', JSON.stringify(materialReceipts[0], null, 2));
      }
    } catch (error) {
      console.error('❌ Error fetching material receipts:', error)
      return NextResponse.json(
        { 
          error: 'Failed to fetch material receipts',
          details: error instanceof Error ? error.message : 'Unknown error'
        },
        { status: 500 }
      )
    }

    // Fetch all material dispatches
    console.log('\nFetching material dispatches...')
    let materialDispatches
    try {
      materialDispatches = await MaterialDispatch.find()
        .populate({
          path: 'purchaseOrder',
          select: '_id poNo',
          options: { strictPopulate: false }
        })
        .lean()
        .exec()
      console.log('📦 Found material dispatches:', materialDispatches?.length || 0)
      if (materialDispatches && materialDispatches.length > 0) {
        console.log('First material dispatch (sample):', JSON.stringify(materialDispatches[0], null, 2));
      }
    } catch (error) {
      console.error('❌ Error fetching material dispatches:', error)
      return NextResponse.json(
        { 
          error: 'Failed to fetch material dispatches',
          details: error instanceof Error ? error.message : 'Unknown error'
        },
        { status: 500 }
      )
    }

    // Fetch all payments
    console.log('\nFetching payments...')
    let payments
    try {
      payments = await Payment.find()
    .populate({
      path: 'purchaseOrder',
          select: '_id poNo',
          options: { strictPopulate: false }
        })
        .lean()
        .exec()
      console.log('📦 Found payments:', payments?.length || 0)
    } catch (error) {
      console.error('❌ Error fetching payments:', error)
      return NextResponse.json(
        { 
          error: 'Failed to fetch payments',
          details: error instanceof Error ? error.message : 'Unknown error'
        },
        { status: 500 }
      )
    }

    // Create a map of dispatch IDs to receipt status
    const dispatchReceiptMap = new Map<string, boolean>()
    materialReceipts.forEach((receipt: any) => {
      // Check if the material receipt has a direct materialDispatch link
      if (receipt.materialDispatch?._id) {
        dispatchReceiptMap.set(receipt.materialDispatch._id.toString(), true);
      } else if (receipt.purchaseOrder?._id) {
        // If not, try to find an associated dispatch through the purchase order
        const associatedDispatch = materialDispatches.find(
          (dispatch: any) =>
            dispatch.purchaseOrder &&
            dispatch.purchaseOrder._id.toString() === receipt.purchaseOrder._id.toString()
        );
        if (associatedDispatch) {
          dispatchReceiptMap.set(associatedDispatch._id.toString(), true);
        }
      }
    });
    console.log('Map of dispatch IDs to receipt status (dispatchReceiptMap):', Array.from(dispatchReceiptMap.entries()));

    // Group payments by purchase order
    console.log('\nProcessing payments...')
    const paymentsByPO = new Map<string, any[]>()
    payments.forEach((payment: any) => {
      if (payment.purchaseOrder?._id) {
        const poId = payment.purchaseOrder._id.toString()
        if (!paymentsByPO.has(poId)) {
          paymentsByPO.set(poId, [])
        }
        paymentsByPO.get(poId)?.push(payment)
      }
    })

    // Group receipts by purchase order
    console.log('\nProcessing receipts...')
    const receiptsByPO = new Map<string, any[]>()
    materialReceipts.forEach((receipt: any) => {
      if (receipt.purchaseOrder?._id) {
        const poId = receipt.purchaseOrder._id.toString()
        if (!receiptsByPO.has(poId)) {
          receiptsByPO.set(poId, [])
        }
        receiptsByPO.get(poId)?.push(receipt)
      }
    })

    // Group dispatches by purchase order
    console.log('\nProcessing dispatches...')
    const dispatchesByPO = new Map<string, any[]>()
    materialDispatches.forEach((dispatch: any) => {
      if (dispatch.purchaseOrder?._id) {
        const poId = dispatch.purchaseOrder._id.toString()
        if (!dispatchesByPO.has(poId)) {
          dispatchesByPO.set(poId, [])
        }
        dispatchesByPO.get(poId)?.push(dispatch)
      }
    })
    console.log('Dispatches grouped by PO (dispatchesByPO):', Array.from(dispatchesByPO.entries()).map(([poId, dispatches]) => ({ poId, count: dispatches.length })));

    const calculatePoReceiptStatus = (poId: string, dispatchesByPO: Map<string, any[]>, dispatchReceiptMap: Map<string, boolean>): string => {
      const dispatches = dispatchesByPO.get(poId) || [];
      console.log(`  [calculatePoReceiptStatus] For PO ID ${poId}:`, {
        totalDispatches: dispatches.length,
        dispatches: dispatches.map((d: any) => d._id.toString()),
        dispatchReceiptMapState: Array.from(dispatchReceiptMap.entries())
      });
      if (dispatches.length === 0) {
        console.log(`  [calculatePoReceiptStatus] PO ID ${poId}: No Dispatches, returning 'N/A'`);
        return 'N/A'; // Or 'No Dispatches'
      }

      let allDispatchesReceived = true;
      let anyDispatchReceived = false;

      for (const dispatch of dispatches) {
        if (dispatchReceiptMap.has(dispatch._id.toString())) {
          anyDispatchReceived = true;
          console.log(`  [calculatePoReceiptStatus] PO ID ${poId}: Dispatch ${dispatch._id.toString()} IS received.`);
        } else {
          allDispatchesReceived = false;
          console.log(`  [calculatePoReceiptStatus] PO ID ${poId}: Dispatch ${dispatch._id.toString()} IS NOT received.`);
        }
      }

      if (allDispatchesReceived) {
        console.log(`  [calculatePoReceiptStatus] PO ID ${poId}: All dispatches received, returning 'Received'`);
        return 'Received';
      } else if (anyDispatchReceived) {
        console.log(`  [calculatePoReceiptStatus] PO ID ${poId}: Some dispatches received, returning 'Partial'`);
        return 'Partial';
      } else {
        console.log(`  [calculatePoReceiptStatus] PO ID ${poId}: No dispatches received, returning 'Pending'`);
        return 'Pending';
      }
    };

    // Format the deliveries
    console.log('\nFormatting deliveries...')
    const formattedDeliveries = purchaseOrders
      .filter((po: any) => {
        // For pending_delivery status, include POs that have any dispatches
        if (statusFilter === 'pending_delivery') {
          const dispatches = dispatchesByPO.get(po._id.toString()) || []
          return dispatches.length > 0; // Include if there are any dispatches for this PO
        }
        
        // For payment_pending status, only include POs that have pending payments
        if (statusFilter === 'payment_pending') {
          const poPayments = paymentsByPO.get(po._id.toString()) || []
          const totalPaid = poPayments.reduce((sum: number, payment: any) => sum + (Number(payment.amount) || 0), 0)
          return totalPaid < (po.amountWithGst || 0)
        }

        return true
      })
      .map((po: any) => {
        const poPayments = paymentsByPO.get(po._id.toString()) || []
        const lastPayment = poPayments.length > 0 
          ? poPayments.reduce((latest: any, current: any) => 
              new Date(current.date) > new Date(latest.date) ? current : latest
            )
          : null

        const calculatedReceiptStatus = calculatePoReceiptStatus(po._id.toString(), dispatchesByPO, dispatchReceiptMap);

        const formattedDelivery = {
          _id: po._id,
          purchaseOrder: {
            _id: po._id,
            poNumber: po.poNo,
            supplier: {
              name: po.vendor?.name || po.vendor?.vendorName || 'Unknown Supplier'
            }
          },
          status: calculatedReceiptStatus,
          daysFromCreation: Math.floor((Date.now() - new Date(po.createdAt).getTime()) / (1000 * 60 * 60 * 24)),
          daysFromPayment: lastPayment 
            ? Math.floor((Date.now() - new Date(lastPayment.date).getTime()) / (1000 * 60 * 60 * 24))
            : null,
          lastPaymentDate: lastPayment?.date || null,
          lastPaymentAmount: lastPayment?.amount || null,
          expectedDate: po.deliveryDate,
          items: po.materials?.map((material: PurchaseOrderMaterial) => ({
            itemName: material.name,
            quantity: material.quantity,
            receivedQuantity: 0, // This will be calculated based on receipts
            pendingQuantity: material.quantity,
            unit: material.unit
          })) || []
        };
        console.log('Formatted Delivery for PO', po.poNo, ':', formattedDelivery);
        return formattedDelivery;
      })

    console.log('✅ Successfully formatted deliveries:', formattedDeliveries.length)
    return NextResponse.json(formattedDeliveries)
  } catch (error) {
    console.error('❌ API Error:', error)
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}