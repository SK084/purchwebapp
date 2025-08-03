import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { PurchaseOrder } from '@/models/PurchaseOrder'
import { IPurchaseOrder } from '@/types/purchase-order'
import { ProformaInvoice, IProformaInvoice } from '@/models/ProformaInvoice'
import { Payment, IPayment } from '@/models/Payment'
import { MaterialDispatch, IMaterialDispatch } from '@/models/MaterialDispatch'
import { Receipt, IReceipt } from '@/models/Receipt'
import { PurchaseOrderHistory, IPurchaseOrderHistory } from '@/models/PurchaseOrderHistory'
import mongoose from 'mongoose'
import { Session } from 'next-auth'

interface PopulatedPurchaseOrderForTimeline extends IPurchaseOrder {
  createdAt: Date;
  createdBy: { name: string };
  statusHistory?: {
    status: string;
    previousStatus?: string;
    newStatus?: string;
    changedBy: string;
    changedAt: Date;
    comment?: string;
  }[];
  customPoNo?: string;
  poDate: Date;
}

interface TimelineEvent {
  type: 'PO_CREATION' | 'PO_STATUS_CHANGE' | 'PI_CREATION' | 'PAYMENT' | 'DISPATCH' | 'RECEIPT'
  date: Date
  description: string
  details?: any
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions) as Session & { user?: { id: string } }
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()

    const purchaseOrders = await PurchaseOrder.find()
      .populate('vendor', 'vendorName name')
      .populate('createdBy', 'name') // Populate createdBy for user name
      .select('+statusHistory materials poNo amountWithGst status customPoNo poDate') // Ensure status is also selected
      .lean() as PopulatedPurchaseOrderForTimeline[]

    console.log('API: Fetched purchaseOrders (before timeline processing):', purchaseOrders);

    const poIds = purchaseOrders.map(po => po._id)

    const proformaInvoices = await ProformaInvoice.find({ purchaseOrder: { $in: poIds } }).lean() as IProformaInvoice[]
    const payments = await Payment.find({ purchaseOrderId: { $in: poIds }, status: 'paid' }).lean() as IPayment[]
    const materialDispatches = await MaterialDispatch.find({ purchaseOrder: { $in: poIds } }).lean() as IMaterialDispatch[]
    const receipts = await Receipt.find({ materialDispatch: { $in: materialDispatches.map(md => md._id) } }).lean() as IReceipt[]


    const timelineData = purchaseOrders.map(po => {
      const events: TimelineEvent[] = []

      // PO Creation Event
      events.push({
        type: 'PO_CREATION',
        date: new Date(po.createdAt),
        description: `Purchase Order ${po.poNo} created by ${po.createdBy?.name || 'Unknown'}`,
        details: { poNo: po.poNo, totalAmount: po.amountWithGst }
      })

      // PO Status History Events
      if (po.statusHistory && Array.isArray(po.statusHistory)) {
        po.statusHistory.forEach(history => {
          events.push({
            type: 'PO_STATUS_CHANGE',
            date: new Date(history.changedAt),
            description: `PO status changed from ${history.previousStatus || 'New'} to ${history.newStatus}${history.comment ? `: ${history.comment}` : ''}`,
            details: { previousStatus: history.previousStatus, newStatus: history.newStatus, comment: history.comment }
          })
        })
      }

      // Proforma Invoice Events
      proformaInvoices.filter(pi => pi.purchaseOrder.toString() === po._id.toString()).forEach(pi => {
        events.push({
          type: 'PI_CREATION',
          date: new Date(pi.createdAt),
          description: `Proforma Invoice ${pi.invoiceNumber} created for ₹${pi.amount.toLocaleString('en-IN')}`,
          details: { invoiceId: pi._id, invoiceNumber: pi.invoiceNumber, amount: pi.amount, status: pi.status }
        })
      })

      // Payment Events
      payments.filter(payment => payment.purchaseOrderId.toString() === po._id.toString()).forEach(payment => {
        events.push({
          type: 'PAYMENT',
          date: new Date(payment.paymentDate || payment.createdAt),
          description: `Payment of ₹${payment.amount.toLocaleString('en-IN')} recorded (${payment.paymentType || 'N/A'})`,
          details: { paymentId: payment._id.toString(), amount: payment.amount, paymentType: payment.paymentType, status: payment.status }
        })
      })

      // Dispatch Events
      materialDispatches.filter((md: IMaterialDispatch) => md.purchaseOrder.toString() === po._id.toString()).forEach(md => {
        events.push({
          type: 'DISPATCH',
          date: new Date(md.dispatchDate || md.createdAt),
          description: `Material Dispatch ${md.docketNo || 'N/A'} created with status: ${md.receiptStatus || 'pending'}`,
          details: { dispatchId: md._id, docketNo: md.docketNo, receiptStatus: md.receiptStatus }
        })
      })

      // Receipt Events
      receipts.filter(receipt => materialDispatches.some((md: IMaterialDispatch) => md._id.toString() === receipt.materialDispatch.toString() && md.purchaseOrder.toString() === po._id.toString())).forEach(receipt => {
        events.push({
          type: 'RECEIPT',
          date: new Date(receipt.receivedDate || receipt.createdAt),
          description: `Material Receipt ${receipt.grnNumber} recorded`,
          details: { receiptId: receipt._id, grnNumber: receipt.grnNumber }
        })
      })

      // Filter out events with invalid dates before sorting
      const validEvents = events.filter(event => event.date instanceof Date && !isNaN(event.date.getTime()));

      // Sort all events by date
      validEvents.sort((a, b) => a.date.getTime() - b.date.getTime());

      return { ...po, timelineEvents: validEvents }
    })

    return NextResponse.json(timelineData)
  } catch (error) {
    console.error('Error in GET /api/reports/purchase-orders/timeline:', error)
    return NextResponse.json(
      { 
        error: 'Failed to fetch purchase order timeline',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
} 