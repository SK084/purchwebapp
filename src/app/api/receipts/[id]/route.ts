import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { MaterialReceipt } from '@/models/MaterialReceipt'
import mongoose from 'mongoose'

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
  }
  status: 'Pending' | 'Partial' | 'Completed'
  expectedDate: Date
  actualDeliveryDate?: Date
  items: MaterialReceiptItem[]
  qualityCheck?: {
    passed: boolean
    comments?: string
    checkedBy?: mongoose.Types.ObjectId
    checkedAt?: Date
  }
  notes?: string
  createdAt: Date
  updatedAt: Date
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return new NextResponse('Unauthorized', { status: 401 })
    }

    if (session.user.role !== 'admin') {
      return new NextResponse('Forbidden', { status: 403 })
    }

    // Ensure database connection is established
    await dbConnect()

    // Validate ID format
    if (!mongoose.isValidObjectId(params.id)) {
      return new NextResponse('Invalid receipt ID', { status: 400 })
    }

    const receipt = await MaterialReceipt.findById(params.id)
      .populate({
        path: 'purchaseOrder',
        select: 'poNo vendor amountWithGst',
        populate: {
          path: 'vendor',
          select: 'vendorName'
        }
      })
      .populate('qualityCheck.checkedBy', 'name')
      .lean()

    if (!receipt) {
      return new NextResponse('Receipt not found', { status: 404 })
    }

    // Handle dates safely
    let receiptDate = new Date().toISOString() // Default to current date
    if (receipt.actualDeliveryDate) {
      receiptDate = new Date(receipt.actualDeliveryDate).toISOString()
    } else if (receipt.expectedDate) {
      receiptDate = new Date(receipt.expectedDate).toISOString()
    }

    // Transform the data to match the frontend expectations
    const transformedReceipt = {
      _id: receipt._id.toString(),
      receiptNo: `REC-${receipt._id.toString().slice(-6)}`,
      receiptDate,
      vendor: {
        _id: receipt.purchaseOrder?.vendor?._id?.toString() || '',
        vendorName: receipt.purchaseOrder?.vendor?.vendorName || 'Unknown Vendor'
      },
      status: receipt.status || 'Pending',
      totalAmount: receipt.purchaseOrder?.amountWithGst || 0,
      materials: (receipt.items || []).map((item: MaterialReceiptItem) => ({
        name: item.itemName,
        quantity: item.receivedQuantity,
        unit: item.unit || 'units'
      })),
      qualityCheck: receipt.qualityCheck ? {
        passed: receipt.qualityCheck.passed,
        comments: receipt.qualityCheck.comments,
        checkedBy: receipt.qualityCheck.checkedBy?.name,
        checkedAt: receipt.qualityCheck.checkedAt?.toISOString()
      } : undefined,
      notes: receipt.notes
    }

    return NextResponse.json(transformedReceipt)
  } catch (error) {
    console.error('Error fetching receipt:', error)
    if (error instanceof Error) {
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        name: error.name
      })
    }
    return new NextResponse(
      JSON.stringify({ 
        error: 'Internal Server Error',
        details: error instanceof Error ? error.message : 'Unknown error'
      }), 
      { 
        status: 500,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    )
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return new NextResponse('Unauthorized', { status: 401 })
    }

    if (session.user.role !== 'admin') {
      return new NextResponse('Forbidden', { status: 403 })
    }

    await dbConnect()

    if (!mongoose.isValidObjectId(params.id)) {
      return new NextResponse('Invalid receipt ID', { status: 400 })
    }

    const data = await request.json()
    const { status, actualDeliveryDate, items, qualityCheck, notes } = data

    // Find the receipt
    const receipt = await MaterialReceipt.findById(params.id)
    if (!receipt) {
      return new NextResponse('Receipt not found', { status: 404 })
    }

    // Update receipt
    const updatedReceipt = await MaterialReceipt.findByIdAndUpdate(
      params.id,
      {
        status,
        actualDeliveryDate: actualDeliveryDate ? new Date(actualDeliveryDate) : undefined,
        items: items?.map((item: any) => ({
          itemName: item.name,
          quantity: Number(item.quantity) || 0,
          receivedQuantity: Number(item.receivedQuantity) || 0,
          pendingQuantity: Number(item.quantity) - (Number(item.receivedQuantity) || 0),
          unit: item.unit || 'units',
          notes: item.notes
        })),
        qualityCheck: qualityCheck ? {
          passed: qualityCheck.passed,
          comments: qualityCheck.comments,
          checkedBy: session.user.id,
          checkedAt: new Date()
        } : undefined,
        notes
      },
      { new: true, runValidators: true }
    )
    .populate({
      path: 'purchaseOrder',
      select: 'poNo vendor amountWithGst',
      populate: {
        path: 'vendor',
        select: 'vendorName'
      }
    })
    .populate('qualityCheck.checkedBy', 'name')
    .lean()

    if (!updatedReceipt) {
      return new NextResponse('Failed to update receipt', { status: 500 })
    }

    return NextResponse.json(updatedReceipt)
  } catch (error) {
    console.error('Error updating receipt:', error)
    return new NextResponse(
      JSON.stringify({ 
        error: 'Internal Server Error',
        details: error instanceof Error ? error.message : 'Unknown error'
      }), 
      { 
        status: 500,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    )
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return new NextResponse('Unauthorized', { status: 401 })
    }

    if (session.user.role !== 'admin') {
      return new NextResponse('Forbidden', { status: 403 })
    }

    await dbConnect()

    if (!mongoose.isValidObjectId(params.id)) {
      return new NextResponse('Invalid receipt ID', { status: 400 })
    }

    const receipt = await MaterialReceipt.findByIdAndDelete(params.id)
    if (!receipt) {
      return new NextResponse('Receipt not found', { status: 404 })
    }

    return new NextResponse(
      JSON.stringify({ message: 'Receipt deleted successfully' }), 
      { 
        status: 200,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    )
  } catch (error) {
    console.error('Error deleting receipt:', error)
    return new NextResponse(
      JSON.stringify({ 
        error: 'Internal Server Error',
        details: error instanceof Error ? error.message : 'Unknown error'
      }), 
      { 
        status: 500,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    )
  }
} 