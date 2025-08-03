import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { MaterialDispatch } from '@/models/MaterialDispatch'
import mongoose from 'mongoose'

interface Material {
  name: string
  quantity: number
  unit: string
}

interface MaterialDispatchDocument {
  _id: mongoose.Types.ObjectId
  purchaseOrder: {
    _id: mongoose.Types.ObjectId
    poNo: string
    vendor: {
      _id: mongoose.Types.ObjectId
      vendorName: string
    }
    materials: Material[]
    amountWithGst: number
  }
  dispatchDate: Date
  docketNo?: string
  transporterName?: string
  vehicleNo?: string
  driverName?: string
  driverContact?: string
  receiptStatus: string
}

export async function GET() {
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

    const dispatches = await MaterialDispatch.find()
      .populate({
        path: 'purchaseOrder',
        select: 'poNo vendor materials amountWithGst',
        populate: {
          path: 'vendor',
          select: 'vendorName'
        }
      })
      .sort({ dispatchDate: -1 })
      .lean()

    // Transform the data to match the frontend expectations
    const transformedDispatches = dispatches.map(dispatch => ({
      _id: dispatch._id.toString(),
      dispatchNo: dispatch.docketNo || `DISP-${dispatch._id.toString().slice(-6)}`,
      dispatchDate: dispatch.dispatchDate.toISOString(),
      vendor: {
        _id: dispatch.purchaseOrder.vendor._id.toString(),
        vendorName: dispatch.purchaseOrder.vendor.vendorName
      },
      status: dispatch.receiptStatus === 'received' ? 'Delivered' : 
              dispatch.receiptStatus === 'pending' ? 'In Transit' : 'Pending',
      totalAmount: dispatch.purchaseOrder.amountWithGst,
      materials: dispatch.purchaseOrder.materials.map((material: Material) => ({
        name: material.name,
        quantity: material.quantity,
        unit: material.unit
      }))
    }))

    return NextResponse.json(transformedDispatches)
  } catch (error) {
    console.error('Error fetching dispatches:', error)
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