import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { ProformaInvoice } from '@/models/ProformaInvoice'
import { PurchaseOrder } from '@/models/PurchaseOrder'
import mongoose from 'mongoose'

// Define interface for materials from purchase order
interface Material {
  name: string;
  quantity: number;
  unit?: string;
  baseAmount: number;
  gstPercentage: number;
  totalAmount: number;
}

// Define interface for invoice items
interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  amount?: number;
  gstRate: number;
  gstAmount?: number;
  totalAmount?: number;
  unit: string;
  materialCode: string;
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()

    const invoice = await ProformaInvoice.findById(params.id)
      .populate({
        path: 'purchaseOrder',
        select: 'poNo vendor status amountWithGst materials advancePercentage advanceAmount',
        populate: {
          path: 'vendor',
          select: 'vendorName'
        }
      })
      .select('invoiceNumber invoiceDate dueDate amount status createdBy documentPath')
      .lean()

    if (!invoice) {
      return NextResponse.json({ message: 'Invoice not found' }, { status: 404 })
    }

    // Generate items array from purchase order materials if not present
    let items: InvoiceItem[] = [];
    if (invoice.purchaseOrder && invoice.purchaseOrder.materials && invoice.purchaseOrder.materials.length > 0) {
      items = invoice.purchaseOrder.materials.map((material: Material) => ({
        materialCode: material.name.replace(/\s+/g, '_').toUpperCase(),
        description: material.name,
        quantity: material.quantity,
        unit: material.unit || 'PCS',
        unitPrice: material.baseAmount / material.quantity,
        amount: material.baseAmount,
        gstRate: material.gstPercentage,
        gstAmount: material.totalAmount - material.baseAmount,
        totalAmount: material.totalAmount
      }));
    }

    // Serialize the response with proper date handling
    const serializedInvoice = {
      ...invoice,
      _id: invoice._id.toString(),
      invoiceNo: invoice.invoiceNumber, // Map invoiceNumber to invoiceNo for frontend consistency
      invoiceDate: invoice.invoiceDate instanceof Date ? invoice.invoiceDate.toISOString() : null,
      dueDate: invoice.dueDate instanceof Date ? invoice.dueDate.toISOString() : null,
      total: invoice.amount || 0, // Map amount to total for frontend consistency
      documentPath: invoice.documentPath || null,
      items: items, // Add the generated items array
      purchaseOrder: invoice.purchaseOrder ? {
        ...invoice.purchaseOrder,
        _id: invoice.purchaseOrder._id.toString(),
        vendor: invoice.purchaseOrder.vendor ? {
          ...invoice.purchaseOrder.vendor,
          _id: invoice.purchaseOrder.vendor._id.toString()
        } : null
      } : null
    }

    return NextResponse.json(serializedInvoice)
  } catch (error) {
    console.error('Error in GET /api/proforma-invoices/[id]:', error)
    return NextResponse.json(
      { message: 'Internal Server Error' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()
    console.log('Connected to database'); // Debug log

    const body = await request.json()
    console.log('Received update data:', body); // Debug log

    // Validate required fields
    if (!body.invoiceNo || !body.invoiceDate || !body.dueDate || !body.status || !body.items) {
      return NextResponse.json(
        { message: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Validate dates
    const invoiceDate = new Date(body.invoiceDate)
    const dueDate = new Date(body.dueDate)
    
    if (isNaN(invoiceDate.getTime()) || isNaN(dueDate.getTime())) {
      return NextResponse.json(
        { message: 'Invalid date format' },
        { status: 400 }
      )
    }

    // Find the existing invoice
    const existingInvoice = await ProformaInvoice.findById(params.id)
    if (!existingInvoice) {
      return NextResponse.json({ message: 'Invoice not found' }, { status: 404 })
    }

    // Calculate totals for each item
    const items = body.items.map((item: InvoiceItem) => {
      const quantity = Number(item.quantity) || 0
      const unitPrice = Number(item.unitPrice) || 0
      const gstRate = Number(item.gstRate) || 0
      const amount = quantity * unitPrice
      const gstAmount = (amount * gstRate) / 100
      const totalAmount = amount + gstAmount
      return {
        ...item,
        quantity,
        unitPrice,
        amount,
        gstRate,
        gstAmount,
        totalAmount
      }
    })

    // Calculate invoice total
    const total = items.reduce((sum: number, item: any) => sum + item.totalAmount, 0)

    // Update the invoice
    const updatedInvoice = await ProformaInvoice.findByIdAndUpdate(
      params.id,
      {
        ...body,
        invoiceDate,
        dueDate,
        items,
        total,
        updatedBy: session.user.id,
        // Preserve documentPath unless explicitly changed
        documentPath: body.documentPath !== undefined ? body.documentPath : existingInvoice.documentPath
      },
      { new: true }
    ).populate({
      path: 'purchaseOrder',
      select: 'poNo vendor status amountWithGst advancePercentage advanceAmount',
      populate: {
        path: 'vendor',
        select: 'vendorName'
      }
    })

    if (!updatedInvoice) {
      return NextResponse.json({ message: 'Failed to update invoice' }, { status: 500 })
    }

    // Serialize the response with proper date handling
    const serializedInvoice = {
      ...updatedInvoice.toObject(),
      _id: updatedInvoice._id.toString(),
      invoiceDate: updatedInvoice.invoiceDate instanceof Date ? updatedInvoice.invoiceDate.toISOString() : null,
      dueDate: updatedInvoice.dueDate instanceof Date ? updatedInvoice.dueDate.toISOString() : null,
      documentPath: updatedInvoice.documentPath || null,
      purchaseOrder: updatedInvoice.purchaseOrder ? {
        ...updatedInvoice.purchaseOrder,
        _id: updatedInvoice.purchaseOrder._id.toString(),
        vendor: updatedInvoice.purchaseOrder.vendor ? {
          ...updatedInvoice.purchaseOrder.vendor,
          _id: updatedInvoice.purchaseOrder.vendor._id.toString()
        } : null
      } : null
    }

    return NextResponse.json(serializedInvoice)
  } catch (error) {
    console.error('Error in PUT /api/proforma-invoices/[id]:', error)
    return NextResponse.json(
      { message: 'Internal Server Error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()

    const invoice = await ProformaInvoice.findById(params.id)
    if (!invoice) {
      return NextResponse.json({ message: 'Invoice not found' }, { status: 404 })
    }

    // Remove the proforma invoice reference from the purchase order
    if (invoice.purchaseOrder) {
      await PurchaseOrder.findByIdAndUpdate(
        invoice.purchaseOrder,
        { $unset: { proformaInvoice: 1 } }
      )
    }

    // Delete the invoice
    await ProformaInvoice.findByIdAndDelete(params.id)

    return NextResponse.json({ message: 'Invoice deleted successfully' })
  } catch (error) {
    console.error('Error in DELETE /api/proforma-invoices/[id]:', error)
    return NextResponse.json(
      { message: 'Internal Server Error' },
      { status: 500 }
    )
  }
} 