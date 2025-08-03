import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { PurchaseOrder } from '@/models/PurchaseOrder'
import { Supplier } from '@/models/Supplier'
import { MaterialReceipt } from '@/models/MaterialReceipt'
import { FullPayment } from '@/models/FullPayment'
import { MaterialDispatch } from '@/models/MaterialDispatch'
import mongoose from 'mongoose'

// Explicitly get models to ensure latest definitions are used
const MaterialReceiptModel = mongoose.models.MaterialReceipt || MaterialReceipt;
const MaterialDispatchModel = mongoose.models.MaterialDispatch || MaterialDispatch;

// Ensure MaterialDispatch model is loaded
MaterialDispatchModel;


export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user || session.user.role !== 'admin') {
      // console.error('Unauthorized access attempt:', {
      //   session: session ? 'exists' : 'missing',
      //   userRole: session?.user?.role || 'no role'
      // })
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()

    // Get all purchase orders
    const purchaseOrders = await PurchaseOrder.find()
      .populate({
        path: 'vendor',
        select: 'name vendorName',
        options: { strictPopulate: false }
      })
      .populate('materials')
      .lean()

    // Get all material dispatches
    const materialDispatches = await MaterialDispatchModel.find().lean()
    
    // Get all material receipts
    const materialReceipts = await MaterialReceiptModel.find()
      .populate({ path: 'materialDispatch', options: { strictPopulate: false } })
      .lean()

    // Create a map of dispatch IDs to receipt status
    const dispatchReceiptMap = new Map()
    materialReceipts.forEach((receipt: any) => {
      try {
        // Prioritize direct materialDispatch link
        if (receipt.materialDispatch?._id) {
          dispatchReceiptMap.set(receipt.materialDispatch._id.toString(), true);
        } else if (receipt.purchaseOrder?._id) {
          // If no direct dispatch link, try to find an associated dispatch via purchaseOrder
          const associatedDispatch = materialDispatches.find(
            (dispatch: any) =>
              dispatch.purchaseOrder &&
              dispatch.purchaseOrder.toString() === receipt.purchaseOrder._id.toString()
          );
          if (associatedDispatch) {
            dispatchReceiptMap.set(associatedDispatch._id.toString(), true);
          }
        }
      } catch (error) {
        console.error('Error processing material receipt:', receipt, error);
      }
    });

    // Group dispatches by purchase order
    const dispatchesByPO = new Map()
    materialDispatches.forEach((dispatch: any) => {
      try {
        if (dispatch.purchaseOrder) {
          const poId = dispatch.purchaseOrder.toString()
          if (!dispatchesByPO.has(poId)) {
            dispatchesByPO.set(poId, [])
          }
          dispatchesByPO.get(poId).push(dispatch)
        }
      } catch (error) {
        console.error('Error processing material dispatch:', dispatch, error);
      }
    })

    // Count pending deliveries
    let totalPendingDeliveries = 0
    const pendingDetails = {
      noDispatches: [] as any[],
      unreceivedDispatches: [] as any[],
      partialReceipts: [] as any[]
    }

    console.log('\n=== ANALYZING PENDING DELIVERIES ===')
    console.log('Total POs to check:', purchaseOrders.length)
    console.log('POs found:', purchaseOrders.map(po => po.poNo).join(', '))

    purchaseOrders.forEach((po: any) => {
      try {
        const poId = po._id.toString()
        const dispatches = dispatchesByPO.get(poId) || []
        
        console.log(`\n=== Checking PO ${po.poNo} ===`)
        console.log('Supplier:', po.vendor?.name || po.vendor?.vendorName)
        console.log('Status:', po.status)
        console.log('Materials:', po.materials?.map((m: any) => `${m.name} (${m.quantity} ${m.unit})`).join(', '))
        console.log('Dispatches:', dispatches.length)
        console.log('Full PO object for debugging:', JSON.stringify(po, null, 2)); // Keep this for now
        
        // Case 1: No dispatches at all
        if (dispatches.length === 0) {
          console.log('  → No dispatches found - marking as pending')
          totalPendingDeliveries++
          pendingDetails.noDispatches.push({
            poNo: po.poNo,
            supplier: po.vendor?.name || po.vendor?.vendorName || 'Unknown Supplier',
            status: po.status
          })
          return
        }

        // Case 2: Has dispatches but not all are received
        const unreceivedDispatches = dispatches.filter((dispatch: any) => 
          !dispatchReceiptMap.has(dispatch._id.toString())
        )
        if (unreceivedDispatches.length > 0) {
          console.log('  → Found unreceived dispatches:', unreceivedDispatches.length)
          console.log('  → Dispatch IDs not received:', unreceivedDispatches.map((d: any) => d._id))
          totalPendingDeliveries++
          pendingDetails.unreceivedDispatches.push({
            poNo: po.poNo,
            supplier: po.vendor?.name || po.vendor?.vendorName || 'Unknown Supplier',
            status: po.status,
            unreceivedCount: unreceivedDispatches.length,
            totalDispatches: dispatches.length,
            unreceivedDispatchIds: unreceivedDispatches.map((d: any) => d._id)
          })
          return
        }

        // Case 3: Check if any material has pending quantity (based on MaterialReceipts)
        const hasPartialReceipt = materialReceipts.some((receipt: any) => {
          try {
            if (receipt.purchaseOrder?.toString() === poId) {
              // Check if this receipt itself is partial
              if (receipt.status === 'Partial') {
                return true;
              }
              // Check if any dispatch for this PO is present but not fully received
              const dispatchesForPo = dispatchesByPO.get(poId) || [];
              return dispatchesForPo.some((dispatch: any) => !dispatchReceiptMap.has(dispatch._id.toString()));
            }
            return false;
          } catch (error) {
            console.error('Error checking partial receipt for PO', po.poNo, ':', receipt, error);
            return false; // Assume no partial receipt if error occurs
          }
        });

        if (hasPartialReceipt) {
          console.log('  → Found materials with partial receipts')
          totalPendingDeliveries++
          pendingDetails.partialReceipts.push({
            poNo: po.poNo,
            supplier: po.vendor?.name || po.vendor?.vendorName || 'Unknown Supplier',
            status: po.status
          })
        } else {
          console.log('  → All materials fully received')
        }
      } catch (error) {
        console.error('Error processing purchase order:', po, error);
      }
    });

    console.log('\n=== PENDING DELIVERIES SUMMARY ===')
    console.log('Total pending deliveries:', totalPendingDeliveries)
    
    console.log('\n1. POs with no dispatches:', pendingDetails.noDispatches.length)
    pendingDetails.noDispatches.forEach(po => {
      console.log(`   - PO ${po.poNo} (${po.supplier}) - Status: ${po.status}`)
    })

    console.log('\n2. POs with unreceived dispatches:', pendingDetails.unreceivedDispatches.length)
    pendingDetails.unreceivedDispatches.forEach(po => {
      console.log(`   - PO ${po.poNo} (${po.supplier}) - ${po.unreceivedCount}/${po.totalDispatches} dispatches not received`)
      console.log(`     Unreceived dispatch IDs: ${po.unreceivedDispatchIds.join(', ')}`)
    })

    console.log('\n3. POs with partial receipts:', pendingDetails.partialReceipts.length)
    pendingDetails.partialReceipts.forEach(po => {
      console.log(`   - PO ${po.poNo} (${po.supplier})`)
      po.pendingMaterials?.forEach((m: any) => {
        console.log(`     * ${m.name}: ${m.received}/${m.ordered} received`)
      })
    })

    // Get other stats
    const [
      totalPurchaseOrders,
      pendingPOs,
      approvedPOs,
      completedPOs,
      totalSuppliers,
      totalPaymentsPending
    ] = await Promise.all([
      PurchaseOrder.countDocuments(),
      PurchaseOrder.countDocuments({ status: 'Pending' }),
      PurchaseOrder.countDocuments({ status: 'Approved' }),
      PurchaseOrder.countDocuments({ status: 'Completed' }),
      Supplier.countDocuments(),
      PurchaseOrder.countDocuments({
        _id: {
          $nin: await FullPayment.distinct('purchaseOrder', {
            status: 'Completed'
          })
        }
      })
    ])

    return NextResponse.json({
      totalPurchaseOrders,
      pendingPOs,
      approvedPOs,
      completedPOs,
      totalSuppliers,
      totalPaymentsPending,
      pendingDeliveries: totalPendingDeliveries,
      pendingDeliveriesDetails: pendingDetails,
    })
  } catch (error) {
    console.error('API Error:', error)
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'An unexpected error occurred'
      },
      { status: 500 }
    )
  }
} 