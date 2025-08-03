import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { MaterialDispatch } from '@/models/MaterialDispatch'
import { PurchaseOrder } from '@/models/PurchaseOrder'
import mongoose from 'mongoose'
import { writeFile, mkdir, unlink } from 'fs/promises'
import path from 'path'
import { Session } from 'next-auth'
import { Receipt } from '@/models/Receipt'
import { MaterialReceipt } from '@/models/MaterialReceipt'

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
  createdBy: string
  createdAt: Date
  updatedAt: Date
}

interface RouteParams {
  params: {
    id: string
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions) as Session & { user?: { id: string } }
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()

    const { id } = params
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: 'Invalid dispatch ID' }, { status: 400 })
    }

    const dispatch = await MaterialDispatch.findById(id)
      .populate({
        path: 'purchaseOrder',
        populate: {
          path: 'vendor',
          select: 'vendorName address city state country'
        },
        select: 'poNo customPoNo poDate vendor status amountWithGst materials division unit qty'
      })
      .populate('createdBy', 'name email')
      .lean()

    if (!dispatch) {
      return NextResponse.json({ error: 'Dispatch not found' }, { status: 404 })
    }

    // Check if there's a receipt for this dispatch
    const receipt = await Receipt.findOne({ materialDispatch: id })
      .select('_id')
      .lean()

    const dispatchWithStatus = {
      ...dispatch,
      receiptStatus: receipt ? 'received' : 'pending'
    }

    return NextResponse.json(dispatchWithStatus)
  } catch (error) {
    console.error('Error in GET /api/material-dispatches/[id]:', error)
    if (error instanceof Error) {
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        name: error.name
      })
    }
    return NextResponse.json(
      { 
        error: 'Failed to fetch material dispatch',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions) as Session & { user?: { id: string } }
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()

    if (!mongoose.isValidObjectId(params.id)) {
      return NextResponse.json({ error: 'Invalid dispatch ID' }, { status: 400 })
    }

    const existingDispatch = await MaterialDispatch.findById(params.id)
    if (!existingDispatch) {
      return NextResponse.json({ error: 'Material dispatch not found' }, { status: 404 })
    }

    const formData = await request.formData()
    const updateData: Partial<MaterialDispatchDocument> = {}

    // Handle purchase order ID update
    if (formData.has('purchaseOrder')) {
      const purchaseOrderId = formData.get('purchaseOrder') as string
      if (!mongoose.isValidObjectId(purchaseOrderId)) {
        return NextResponse.json({ 
          error: 'Validation error',
          details: { purchaseOrder: { message: 'Invalid purchase order ID format' } }
        }, { status: 400 })
      }
      updateData.purchaseOrder = purchaseOrderId
    }

    // Handle other fields
    const optionalFields = [
      'transporterName',
      'docketNo',
      'vehicleNo',
      'driverName',
      'driverContact',
      'remarks'
    ] as const

    optionalFields.forEach(field => {
      if (formData.has(field)) {
        const value = formData.get(field) as string
        if (value?.trim()) {
          updateData[field] = value.trim()
        }
      }
    })

    // Handle dispatch date
    if (formData.has('dispatchDate')) {
      const dateStr = formData.get('dispatchDate') as string
      const dispatchDate = new Date(dateStr)
      if (isNaN(dispatchDate.getTime())) {
        return NextResponse.json({ 
          error: 'Validation error',
          details: { dispatchDate: { message: 'Invalid dispatch date format' } }
        }, { status: 400 })
      }
      updateData.dispatchDate = dispatchDate
    }

    // Handle document updates
    const documentFile = formData.get('document') as File | null
    const removeDocument = formData.get('removeDocketDocument') === 'true'

    if (removeDocument && existingDispatch.docketDocumentUrl) {
      try {
        const oldFilePath = path.join(process.cwd(), 'public', existingDispatch.docketDocumentUrl)
        await unlink(oldFilePath)
      } catch (error) {
        console.error('Error deleting old docket:', error)
      }
      updateData.docketDocumentUrl = undefined
      updateData.docketDocumentFilename = undefined
    } else if (documentFile && documentFile.size > 0) {
      if (existingDispatch.docketDocumentUrl) {
        try {
          const oldFilePath = path.join(process.cwd(), 'public', existingDispatch.docketDocumentUrl)
          await unlink(oldFilePath)
        } catch (error) {
          console.error('Error deleting old docket:', error)
        }
      }
      try {
        const fileBuffer = Buffer.from(await documentFile.arrayBuffer())
        const originalFilename = documentFile.name
        const fileExtension = path.extname(originalFilename)
        const uniqueFilename = `${Date.now()}-${Math.random().toString(36).substring(2, 10)}${fileExtension}`
        const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'dockets')
        await mkdir(uploadDir, { recursive: true })
        const filePath = path.join(uploadDir, uniqueFilename)
        await writeFile(filePath, fileBuffer)
        updateData.docketDocumentUrl = `/uploads/dockets/${uniqueFilename}`
        updateData.docketDocumentFilename = originalFilename
      } catch (error) {
        console.error('Error uploading document:', error)
        return NextResponse.json({ 
          error: 'Failed to upload document',
          details: error instanceof Error ? error.message : 'Unknown error'
        }, { status: 500 })
      }
    }

    const updatedDispatch = await MaterialDispatch.findByIdAndUpdate(
      params.id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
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

    if (!updatedDispatch) {
      return NextResponse.json(
        { error: 'Failed to update material dispatch' },
        { status: 404 }
      )
    }

    return NextResponse.json(updatedDispatch)
  } catch (error) {
    console.error('Error in PUT /api/material-dispatches/[id]:', error)
    return NextResponse.json(
      { 
        error: 'Failed to update material dispatch',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions) as Session & { user?: { id: string } }
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()

    const { id } = params
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: 'Invalid dispatch ID' }, { status: 400 })
    }

    // Check if dispatch exists
    const dispatch = await MaterialDispatch.findById(id)
    if (!dispatch) {
      return NextResponse.json({ error: 'Dispatch not found' }, { status: 404 })
    }

    console.log('Checking receipts for dispatch:', id)

    // Check if there's a receipt for this dispatch
    const receipt = await Receipt.findOne({ materialDispatch: id })
    console.log('Regular receipt check:', receipt ? 'Found' : 'Not found')

    // Check if there's a material receipt for this dispatch
    const materialReceipt = await MaterialReceipt.findOne({ materialDispatch: id })
    console.log('Material receipt check:', materialReceipt ? 'Found' : 'Not found')

    // If no receipts exist, proceed with deletion
    await MaterialDispatch.findByIdAndDelete(id)
    console.log('Successfully deleted dispatch:', id)

    return NextResponse.json({ message: 'Dispatch deleted successfully' })
  } catch (error) {
    console.error('Error in DELETE /api/material-dispatches/[id]:', error)
    if (error instanceof Error) {
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        name: error.name
      })
    }
    return NextResponse.json(
      { 
        error: 'Failed to delete material dispatch',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
} 