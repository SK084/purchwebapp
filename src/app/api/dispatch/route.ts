import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { MaterialDispatch } from '@/models/MaterialDispatch'
import { PurchaseOrder } from '@/models/PurchaseOrder'
import { IMaterialDispatchInput } from '@/types/material-dispatch'
import mongoose from 'mongoose'

export async function POST(req: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Connect to database
    await dbConnect()

    // Parse request body
    const body = await req.json() as IMaterialDispatchInput
    const {
      purchaseOrder: purchaseOrderId,
      transporterName,
      docketNo,
      dispatchDate,
      vehicleNo,
      driverName,
      driverContact,
      remarks,
    } = body

    // Validate required fields
    if (!purchaseOrderId || !dispatchDate) {
      return NextResponse.json({ 
        error: 'Validation error',
        details: {
          purchaseOrder: !purchaseOrderId ? 'Purchase order ID is required' : undefined,
          dispatchDate: !dispatchDate ? 'Dispatch date is required' : undefined
        }
      }, { status: 400 })
    }

    // Validate purchaseOrderId is a valid ObjectId
    if (!mongoose.isValidObjectId(purchaseOrderId)) {
      return NextResponse.json({ 
        error: 'Validation error',
        details: { purchaseOrder: 'Invalid purchase order ID format' }
      }, { status: 400 })
    }

    // Verify purchase order exists and is in valid status
    const purchaseOrder = await PurchaseOrder.findById(purchaseOrderId)
    if (!purchaseOrder) {
      return NextResponse.json({ 
        error: 'Not found',
        details: { purchaseOrder: 'Purchase order not found' }
      }, { status: 404 })
    }

    if (purchaseOrder.status !== 'Approved') {
      return NextResponse.json({
        error: 'Invalid status',
        details: { purchaseOrder: 'Purchase order must be approved for dispatch' }
      }, { status: 400 })
    }

    // Check if a dispatch already exists for this purchase order
    const existingDispatch = await MaterialDispatch.findOne({ purchaseOrder: purchaseOrderId })
    if (existingDispatch) {
      return NextResponse.json({
        error: 'Duplicate error',
        details: { purchaseOrder: 'A dispatch already exists for this purchase order' }
      }, { status: 400 })
    }

    // Validate dispatch date
    const parsedDispatchDate = new Date(dispatchDate)
    if (isNaN(parsedDispatchDate.getTime())) {
      return NextResponse.json({
        error: 'Validation error',
        details: { dispatchDate: 'Invalid dispatch date format' }
      }, { status: 400 })
    }

    // Create material dispatch
    const materialDispatch = await MaterialDispatch.create({
      purchaseOrder: purchaseOrderId,
      transporterName: transporterName?.trim(),
      docketNo: docketNo?.trim(),
      dispatchDate: parsedDispatchDate,
      vehicleNo: vehicleNo?.trim(),
      driverName: driverName?.trim(),
      driverContact: driverContact?.trim(),
      remarks: remarks?.trim(),
      receiptStatus: 'pending',
      createdBy: session.user.id,
    })

    // Update purchase order status to indicate material is dispatched
    await PurchaseOrder.findByIdAndUpdate(
      purchaseOrderId,
      {
        $set: {
        status: 'Completed',
        lastModifiedBy: session.user.id,
        lastModifiedAt: new Date(),
        }
      },
      { new: true }
    )

    // Return populated dispatch details
    const populatedDispatch = await MaterialDispatch.findById(materialDispatch._id)
      .populate('purchaseOrder', 'poNo vendor materials qty unit')
      .populate('createdBy', 'name email')
      .lean()

    return NextResponse.json(populatedDispatch, { status: 201 })
  } catch (error) {
    console.error('Error creating material dispatch:', error)
    
    if (error instanceof mongoose.Error.ValidationError) {
      return NextResponse.json({
        error: 'Validation error',
        details: Object.fromEntries(
          Object.entries(error.errors).map(([key, value]) => [key, value.message])
        )
      }, { status: 400 })
      }

    if (error instanceof Error) {
      return NextResponse.json({
        error: 'Server error',
        message: error.message
      }, { status: 500 })
    }

    return NextResponse.json({
      error: 'Internal server error',
      message: 'An unexpected error occurred'
    }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Connect to database
    await dbConnect()

    // Parse query parameters
    const searchParams = new URL(req.url).searchParams
    const purchaseOrderId = searchParams.get('purchaseOrderId')
    
    // Build query
    const query: Record<string, any> = {}
    if (purchaseOrderId) {
      if (!mongoose.isValidObjectId(purchaseOrderId)) {
        return NextResponse.json({
          error: 'Validation error',
          details: { purchaseOrderId: 'Invalid purchase order ID format' }
        }, { status: 400 })
    }
      query.purchaseOrder = purchaseOrderId
    }

    // Fetch dispatches with populated references
    const materialDispatches = await MaterialDispatch.find(query)
      .populate('purchaseOrder', 'poNo vendor materials qty unit')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .lean()

    return NextResponse.json({
      data: materialDispatches,
      count: materialDispatches.length
    })
  } catch (error) {
    console.error('Error fetching material dispatches:', error)

    if (error instanceof Error) {
      return NextResponse.json({
        error: 'Server error',
        message: error.message
      }, { status: 500 })
    }

    return NextResponse.json({
      error: 'Internal server error',
      message: 'An unexpected error occurred'
    }, { status: 500 })
  }
} 