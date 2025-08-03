import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import mongoose from 'mongoose'
import { Session } from 'next-auth'
import { Payment } from '@/models/Payment'
import { MaterialDispatch } from '@/models/MaterialDispatch'
import { MaterialReceipt } from '@/models/MaterialReceipt'
import { ProformaInvoice } from '@/models/ProformaInvoice'
import prisma from '@/lib/prisma'
import { PurchaseOrder } from '@/models/PurchaseOrder'

interface Material {
  name: string
  quantity: number
  unit: string
  rate: number
  amount: number
}

interface Vendor {
  _id: mongoose.Types.ObjectId
  vendorName: string
  address: string
  city: string
  state: string
  country: string
  email?: string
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
  createdBy: string
  createdAt: Date
  updatedAt: Date
}

interface PaymentDetail {
  amount: number
  paymentType: string
  status: string
}

interface PaymentAggregation {
  _id: mongoose.Types.ObjectId
  totalPaid: number
  payments: PaymentDetail[]
}

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()

    // Parse query parameters
    const url = new URL(request.url)
    const excludeDispatched = url.searchParams.get('excludeDispatched') === 'true'
    const excludeReceived = url.searchParams.get('excludeReceived') === 'true'

    // Get all purchase orders
    let purchaseOrders = await PurchaseOrder.find()
      .populate('vendor', 'vendorName email')
      .select('+statusHistory')
      .lean()

    // If excludeDispatched=true, filter out POs that have a dispatch
    if (excludeDispatched) {
      const dispatched = await MaterialDispatch.find({}, 'purchaseOrder').lean()
      const dispatchedPoIds = new Set(dispatched.map(d => d.purchaseOrder.toString()))
      purchaseOrders = purchaseOrders.filter(po => !dispatchedPoIds.has(po._id.toString()))
    }

    // If excludeReceived=true, filter out POs that have a material receipt
    if (excludeReceived) {
      const received = await MaterialReceipt.find({}, 'purchaseOrder').lean()
      const receivedPoIds = new Set(received.map(r => r.purchaseOrder.toString()))
      purchaseOrders = purchaseOrders.filter(po => !receivedPoIds.has(po._id.toString()))
    }

    // Get all payments for these purchase orders
    const payments = await Payment.find({
      purchaseOrderId: { $in: purchaseOrders.map(po => po._id) },
      status: 'paid'
    }).lean()

    // Create a map of total payments per PO
    const paymentMap = new Map()
    payments.forEach(payment => {
      const poId = payment.purchaseOrderId.toString()
      const currentTotal = paymentMap.get(poId) || 0
      paymentMap.set(poId, currentTotal + (payment.amount || 0))
    })

    // Transform the data to match the frontend expectations
    const transformedOrders = purchaseOrders.map(po => {
      const poId = po._id.toString()
      const totalPaid = paymentMap.get(poId) || 0

      // Calculate payment status based on totalPaid and amountWithGst
      const paymentStatus = (() => {
        if (totalPaid >= po.amountWithGst) return 'Paid'
        if (totalPaid > 0) return 'Partial'
        return 'Pending'
      })()

      return {
        _id: poId,
        poNo: po.poNo,
        customPoNo: po.customPoNo || '',
        poDate: po.poDate.toISOString(),
        deliveryDate: po.deliveryDate.toISOString(),
        vendor: {
          _id: po.vendor._id.toString(),
          vendorName: po.vendor.vendorName,
          email: po.vendor.email || ''
        },
        status: po.status,
        amountWithGst: po.amountWithGst,
        advanceAmount: po.advanceAmount || 0,
        advancePercentage: po.advancePercentage || 0,
        totalPaid,
        paymentStatus,
        materials: po.materials.map((m: any) => ({
          name: m.name || '',
          description: m.description || '',
          quantity: Number(m.quantity) || 0,
          unit: m.unit || '',
          baseAmount: Number(m.baseAmount) || 0,
          gstPercentage: Number(m.gstPercentage) || 0,
          totalAmount: Number(m.totalAmount) || 0
        })),
        qty: Number(po.qty) || 0,
        unit: po.unit || '',
        paymentTerm: po.paymentTerm || '',
        division: po.division || ''
      }
    })

    return NextResponse.json(transformedOrders)
  } catch (error) {
    console.error('Error in GET /api/purchase-orders:', error)
    return NextResponse.json(
      { 
        error: 'Failed to fetch purchase orders',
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

    // Create purchase order with all required fields
    const purchaseOrder = await PurchaseOrder.create({
      poNo: data.poNo,
      customPoNo: data.customPoNo || '',
      poDate: new Date(data.poDate),
      vendor: data.vendor,
      division: data.division,
      priority: data.priority,
      incoterms: data.incoterms || 'FOB',
      deliveryDate: new Date(data.deliveryDate),
      deliveryPeriod: {
        value: Number(data.deliveryPeriod.value),
        unit: data.deliveryPeriod.unit
      },
      materials: data.materials.map((item: any) => ({
        name: item.name,
        description: item.description || item.name,
        quantity: Number(item.quantity),
        unit: item.unit,
        baseAmount: Number(item.baseAmount),
        gstPercentage: Number(item.gstPercentage),
        totalAmount: Number(item.totalAmount)
      })),
      qty: Number(data.qty),
      unit: data.unit,
      amountWithGst: Number(data.amountWithGst),
      advanceAmount: advanceAmount,
      advancePercentage: advancePercentage,
      paymentTerm: data.paymentTerm,
      calculationType: data.calculationType,
      status: 'Draft',
      createdBy: session.user.id,
      notificationSettings: data.notificationSettings || {
        emailNotifications: true,
        notifyVendor: true,
        additionalEmails: []
      }
    })

    const populatedPO = await PurchaseOrder.findById(purchaseOrder._id)
      .populate('vendor', 'vendorName address city state country')
      .lean()

    return NextResponse.json(populatedPO)
  } catch (error) {
    console.error('Error in POST /api/purchase-orders:', error)
    return NextResponse.json(
      { 
        error: 'Failed to create purchase order',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
} 