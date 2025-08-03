import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { MaterialDispatch } from '@/models/MaterialDispatch'
import { PurchaseOrder } from '@/models/PurchaseOrder'
import { Receipt } from '@/models/Receipt'
import { MaterialReceipt } from '@/models/MaterialReceipt'
import mongoose from 'mongoose'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import { Session } from 'next-auth'

interface MaterialDispatchDocument {
  _id: mongoose.Types.ObjectId
  purchaseOrder: mongoose.Types.ObjectId
  dispatchDate: Date
  transporterName?: string
  docketNo?: string
  vehicleNo?: string
  driverName?: string
  driverContact?: string
  remarks?: string
  docketDocumentUrl?: string
  docketDocumentFilename?: string
  receiptStatus?: string | null
  createdBy: string
  createdAt: Date
  updatedAt: Date
}

interface MaterialDispatchInput {
  purchaseOrder: string
  dispatchDate: Date
  transporterName?: string
  docketNo?: string
  vehicleNo?: string
  driverName?: string
  driverContact?: string
  remarks?: string
  docketDocumentUrl?: string
  docketDocumentFilename?: string
  createdBy: string
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions) as Session & { user?: { id: string } }
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()

    const searchParams = request.nextUrl.searchParams
    const purchaseOrder = searchParams.get('purchaseOrder')
    
    if (purchaseOrder && !mongoose.isValidObjectId(purchaseOrder)) {
      return NextResponse.json({ error: 'Invalid purchase order ID' }, { status: 400 })
    }

    const query = purchaseOrder ? { purchaseOrder } : {}
    
    // First fetch dispatches
    const dispatches = await MaterialDispatch.find(query)
      .populate({
        path: 'purchaseOrder',
        populate: {
          path: 'vendor',
          select: 'vendorName address city state country'
        },
        select: 'poNo customPoNo poDate vendor status amountWithGst materials division unit qty'
      })
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .lean()

    if (!dispatches) {
      return NextResponse.json([])
    }

    // Then fetch receipts for these dispatches
    const dispatchIds = dispatches.map(d => d._id)
    const receiptStatuses = await MaterialReceipt.find({
      materialDispatch: { $in: dispatchIds }
    }).select('materialDispatch').lean()

    // Create a map of dispatch IDs to receipt status
    const receiptStatusMap = new Map(
      receiptStatuses.map(r => [r.materialDispatch.toString(), 'received'])
    )

    // Fetch all receipts for these purchase orders as well
    const poIds = dispatches.map(d => {
      if (typeof d.purchaseOrder === 'object' && d.purchaseOrder) return d.purchaseOrder._id?.toString?.();
      return d.purchaseOrder?.toString?.();
    }).filter(Boolean);

    const poReceipts = await MaterialReceipt.find({
      purchaseOrder: { $in: poIds }
    }).select('purchaseOrder').lean();
    const poReceiptPoIds = new Set(poReceipts.map(r => r.purchaseOrder.toString()));

    // Only show dispatches whose purchase order does NOT have a receipt
    const filteredDispatches = dispatches.filter(dispatch => {
      const poId = typeof dispatch.purchaseOrder === 'object' && dispatch.purchaseOrder
        ? dispatch.purchaseOrder._id?.toString?.()
        : dispatch.purchaseOrder?.toString?.();
      return !poReceiptPoIds.has(poId);
    });

    // Update dispatch objects with receipt status
    const dispatchesWithStatus = filteredDispatches.map(dispatch => {
      const dispatchId = dispatch._id.toString();
      const poId = typeof dispatch.purchaseOrder === 'object' && dispatch.purchaseOrder
        ? dispatch.purchaseOrder._id?.toString?.()
        : dispatch.purchaseOrder?.toString?.();
      const hasDispatchReceipt = receiptStatusMap.get(dispatchId) === 'received';
      const hasPoReceipt = poReceiptPoIds.has(poId);
      return {
        ...dispatch,
        receiptStatus: hasDispatchReceipt || hasPoReceipt ? 'received' : 'pending'
      };
    });

    return NextResponse.json(dispatchesWithStatus)
  } catch (error) {
    console.error('Error in GET /api/material-dispatches:', error)
    if (error instanceof Error) {
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        name: error.name
      })
    }
    return NextResponse.json(
      { 
        error: 'Failed to fetch material dispatches',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions) as Session & { user?: { id: string } }
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()

    const formData = await request.formData()
    
    // Validate required fields
    const purchaseOrder = formData.get('purchaseOrder') as string
    if (!purchaseOrder) {
      return NextResponse.json({ 
        error: 'Validation error',
        details: { purchaseOrder: { message: 'Purchase order ID is required' } }
      }, { status: 400 })
    }

    if (!mongoose.isValidObjectId(purchaseOrder)) {
      return NextResponse.json({ 
        error: 'Validation error',
        details: { purchaseOrder: { message: 'Invalid purchase order ID format' } }
      }, { status: 400 })
    }

    // Check if purchase order exists and is valid for dispatch
    const existingPO = await PurchaseOrder.findById(purchaseOrder)
    if (!existingPO) {
      return NextResponse.json({ 
        error: 'Validation error',
        details: { purchaseOrder: { message: 'Purchase order not found' } }
      }, { status: 400 })
    }

    // Check if a dispatch already exists for this PO
    const existingDispatch = await MaterialDispatch.findOne({ 
      purchaseOrder 
    })
    
    if (existingDispatch) {
      return NextResponse.json({ 
        error: 'Validation error',
        details: { purchaseOrder: { message: 'A dispatch already exists for this purchase order' } }
      }, { status: 400 })
    }

    // Parse and validate dispatch date
    let dispatchDate: Date
    try {
      const dateStr = formData.get('dispatchDate') as string
      dispatchDate = new Date(dateStr)
      if (isNaN(dispatchDate.getTime())) {
        throw new Error('Invalid date')
      }
    } catch (error) {
      return NextResponse.json({ 
        error: 'Validation error',
        details: { dispatchDate: { message: 'Invalid dispatch date format' } }
      }, { status: 400 })
    }

    // Prepare dispatch data
    const dispatchDataToSave: MaterialDispatchInput = {
      purchaseOrder,
      dispatchDate,
      createdBy: session.user.id,
    }

    // Handle optional fields with trimming
    const optionalFields = [
      'transporterName',
      'docketNo',
      'vehicleNo',
      'driverName',
      'driverContact',
      'remarks'
    ] as const

    optionalFields.forEach(field => {
      const value = formData.get(field) as string
      if (value?.trim()) {
        dispatchDataToSave[field] = value.trim()
      }
    })

    // Handle document upload if present
    const documentFile = formData.get('document') as File | null
    if (documentFile && documentFile.size > 0) {
      try {
        const fileBuffer = Buffer.from(await documentFile.arrayBuffer())
        const originalFilename = documentFile.name
        const fileExtension = path.extname(originalFilename)
        const uniqueFilename = `${Date.now()}-${Math.random().toString(36).substring(2, 10)}${fileExtension}`
        
        const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'dockets')
        await mkdir(uploadDir, { recursive: true })
        
        const filePath = path.join(uploadDir, uniqueFilename)
        await writeFile(filePath, fileBuffer)

        dispatchDataToSave.docketDocumentUrl = `/uploads/dockets/${uniqueFilename}`
        dispatchDataToSave.docketDocumentFilename = originalFilename
      } catch (uploadError) {
        console.error('Error uploading document:', uploadError)
        return NextResponse.json({ 
          error: 'Validation error',
          details: { document: { message: 'Failed to upload document' } }
        }, { status: 400 })
      }
    }

    // Create the dispatch
    const dispatch = await MaterialDispatch.create(dispatchDataToSave)

    // Populate the response data
    const populatedDispatch = await MaterialDispatch.findById(dispatch._id)
      .populate({
        path: 'purchaseOrder',
        populate: {
          path: 'vendor',
          select: 'vendorName address city state country'
        },
        select: 'poNo customPoNo poDate vendor status amountWithGst materials'
      })
      .populate('createdBy', 'name email')
      .lean()

    return NextResponse.json(populatedDispatch)
  } catch (error) {
    console.error('Error in POST /api/material-dispatches:', error)
    return NextResponse.json(
      { 
        error: 'Failed to create material dispatch',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}