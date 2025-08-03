import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { PurchaseOrder } from '@/models/PurchaseOrder'
import mongoose from 'mongoose'
import { Payment } from '@/models/Payment'
import { MaterialDispatch } from '@/models/MaterialDispatch'
import { Session } from 'next-auth'
import { isValidObjectId } from 'mongoose'

interface RouteParams {
  params: {
    id: string
  }
}

interface Material {
  name: string
  description?: string
  quantity: number
  unit: string
  baseAmount: number
  gstPercentage: number
  totalAmount: number
}

interface Vendor {
  _id: mongoose.Types.ObjectId
  vendorName: string
  address: string
  city: string
  state: string
  country: string
}

interface StatusHistoryEntry {
  status: string
  changedBy: string
  changedAt: Date
  comment?: string
}

interface PurchaseOrderDocument {
  _id: mongoose.Types.ObjectId
  poNo: string
  poDate: Date
  vendor: Vendor
  materials: Material[]
  totalAmount: number
  amountWithGst: number
  status: string
  statusHistory: StatusHistoryEntry[]
  createdBy: string
  createdAt: Date
  updatedAt: Date
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    if (!mongoose.isValidObjectId(params.id)) {
      return NextResponse.json(
        { error: 'Invalid purchase order ID format' },
        { status: 400 }
      )
    }

    const session = await getServerSession(authOptions) as Session & { user?: { id: string } }
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()
    
    const purchaseOrder = await PurchaseOrder.findById(params.id)
      .populate('vendor', 'vendorName address city state country')
      .populate('createdBy', 'name email')
      .select('-__v')
      .lean()

    if (!purchaseOrder) {
      return NextResponse.json(
        { error: 'Purchase order not found' },
        { status: 404 }
      )
    }

    // Ensure materials is an array and has the correct structure
    if (!Array.isArray(purchaseOrder.materials)) {
      purchaseOrder.materials = []
    }

    // Ensure statusHistory is an array and sort by date
    if (!Array.isArray(purchaseOrder.statusHistory)) {
      purchaseOrder.statusHistory = []
    } else {
      purchaseOrder.statusHistory.sort((a: StatusHistoryEntry, b: StatusHistoryEntry) => 
        new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime()
      )
    }

    // Validate and transform materials data
    purchaseOrder.materials = purchaseOrder.materials.map((material: any) => ({
      name: material.name || '',
      description: material.description || material.name || '',
      quantity: Number(material.quantity) || 0,
      unit: material.unit || 'units',
      baseAmount: Number(material.baseAmount) || 0,
      gstPercentage: Number(material.gstPercentage) || 0,
      totalAmount: Number(material.totalAmount) || 0
    }))

    return NextResponse.json(purchaseOrder)
  } catch (error) {
    console.error('Error in GET /api/purchase-orders/[id]:', error)
    return NextResponse.json(
      { 
        error: 'Failed to fetch purchase order',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions) as Session & { user?: { id: string } }
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!isValidObjectId(params.id)) {
      return NextResponse.json({ error: 'Invalid purchase order ID' }, { status: 400 })
    }

    await dbConnect()

    const data = await request.json()

    // Calculate total base amount from materials
    const totalBaseAmount = data.materials.reduce((sum: number, item: any) => {
      return sum + (Number(item.baseAmount) || 0);
    }, 0);

    // Calculate advance amount if advance percentage is provided
    const advancePercentage = Number(data.advancePercentage) || 0;
    const advanceAmount = advancePercentage > 0 
      ? Number((totalBaseAmount * advancePercentage / 100).toFixed(2))
      : Number(data.advanceAmount) || 0;

    // Validate amounts
    if (totalBaseAmount <= 0) {
      return NextResponse.json(
        { error: 'Total base amount must be greater than 0' },
        { status: 400 }
      );
    }

    if (advancePercentage < 0 || advancePercentage > 100) {
      return NextResponse.json(
        { error: 'Advance percentage must be between 0 and 100' },
        { status: 400 }
      );
    }

    if (advanceAmount < 0) {
      return NextResponse.json(
        { error: 'Advance amount cannot be negative' },
        { status: 400 }
      );
    }

    // Update purchase order
    const purchaseOrder = await PurchaseOrder.findByIdAndUpdate(
      params.id,
      {
        ...data,
        materials: data.materials.map((item: any) => ({
          name: item.name,
          description: item.description || item.name,
          quantity: Number(item.quantity),
          unit: item.unit,
          baseAmount: Number(item.baseAmount),
          gstPercentage: Number(item.gstPercentage),
          totalAmount: Number(item.totalAmount)
        })),
        advanceAmount: advanceAmount,
        advancePercentage: advancePercentage,
        amountWithGst: Number(data.amountWithGst),
        qty: Number(data.qty),
        poDate: new Date(data.poDate),
        deliveryDate: new Date(data.deliveryDate),
        deliveryPeriod: {
          value: Number(data.deliveryPeriod.value),
          unit: data.deliveryPeriod.unit
        }
      },
      { new: true, runValidators: true }
    ).populate('vendor', 'vendorName address city state country')

    if (!purchaseOrder) {
      return NextResponse.json({ error: 'Purchase order not found' }, { status: 404 })
    }

    return NextResponse.json(purchaseOrder)
  } catch (error) {
    console.error('Error updating purchase order:', error)
    return NextResponse.json(
      { 
        error: 'Failed to update purchase order',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions) as Session & { user?: { id: string } }
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!mongoose.isValidObjectId(params.id)) {
      return NextResponse.json(
        { error: 'Invalid purchase order ID format' },
        { status: 400 }
      )
    }

    await dbConnect()

    // Check if purchase order exists
    const purchaseOrder = await PurchaseOrder.findById(params.id)
    if (!purchaseOrder) {
      return NextResponse.json(
        { error: 'Purchase order not found' },
        { status: 404 }
      )
    }

    // Check if purchase order has any payments
    const hasPayments = await Payment.exists({ purchaseOrderId: params.id })
    if (hasPayments) {
      return NextResponse.json(
        { error: 'Cannot delete purchase order with existing payments' },
        { status: 400 }
      )
    }

    // Check if purchase order has any dispatches
    const hasDispatches = await MaterialDispatch.exists({ purchaseOrderId: params.id })
    if (hasDispatches) {
      return NextResponse.json(
        { error: 'Cannot delete purchase order with existing dispatches' },
        { status: 400 }
      )
    }

    // Delete the purchase order
    await PurchaseOrder.findByIdAndDelete(params.id)

    return NextResponse.json({ message: 'Purchase order deleted successfully' })
  } catch (error) {
    console.error('Error in DELETE /api/purchase-orders/[id]:', error)
    return NextResponse.json(
      { 
        error: 'Failed to delete purchase order',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
} 