import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { connectToMongoose } from "@/lib/server";
import { Invoice } from "@/models/Invoice";
import { PurchaseOrder } from "@/models/PurchaseOrder";
import { Supplier } from "@/models/Supplier";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToMongoose();
    
    // Get all invoices with related purchase order and supplier information
    const invoices = await Invoice.aggregate([
      {
        $match: { userId: session.user.id }
      },
      {
        $lookup: {
          from: 'purchaseorders',
          localField: 'purchaseOrderId',
          foreignField: '_id',
          as: 'po'
        }
      },
      {
        $lookup: {
          from: 'suppliers',
          localField: 'supplierId',
          foreignField: '_id',
          as: 'supplier'
        }
      },
      {
        $unwind: '$po'
      },
      {
        $unwind: '$supplier'
      },
      {
        $project: {
          _id: 1,
          invoiceNo: '$invoiceNumber',
          poId: '$purchaseOrderId',
          poNo: '$po.poNo',
          supplier: {
            name: '$supplier.name',
            email: '$supplier.email'
          },
          date: '$issueDate',
          dueDate: 1,
          amount: '$total',
          status: 1,
          paymentStatus: {
            totalAmount: '$total',
            paidAmount: { $ifNull: ['$paidAmount', 0] },
            remainingAmount: { $subtract: ['$total', { $ifNull: ['$paidAmount', 0] }] },
            lastPaymentDate: '$lastPaymentDate'
          },
          proformaInvoice: {
            amount: { $ifNull: ['$proformaInvoice.amount', null] },
            status: { $ifNull: ['$proformaInvoice.status', null] },
            receivedDate: { $ifNull: ['$proformaInvoice.receivedDate', null] },
            attachment: { $ifNull: ['$proformaInvoice.attachment', null] }
          }
        }
      },
      {
        $sort: { date: -1 }
      }
    ]);

    return NextResponse.json(invoices);
  } catch (error: any) {
    console.error("Error fetching invoices:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch invoices" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    await connectToMongoose();
    const data = await request.json();

    // Generate unique invoice number
    const invoiceNumber = `INV-${Date.now()}`;

    // Create new invoice document
    const invoice = new Invoice({
      invoiceNumber,
      purchaseOrderId: data.purchaseOrderId,
      supplierId: data.supplierId,
      issueDate: new Date(),
      dueDate: new Date(data.dueDate),
      items: data.items,
      subtotal: data.subtotal,
      tax: data.tax,
      total: data.total,
      status: data.status,
      paymentStatus: data.paymentStatus,
      notes: data.notes,
    });

    // Save invoice
    await invoice.save();

    // Update purchase order status
    await PurchaseOrder.findByIdAndUpdate(
      data.purchaseOrderId,
      { status: 'invoiced' }
    );

    return NextResponse.json({
      success: true,
      invoiceId: invoice._id,
      invoiceNumber
    });
  } catch (error) {
    console.error('Failed to create invoice:', error);
    return NextResponse.json(
      { error: 'Failed to create invoice' },
      { status: 500 }
    );
  }
} 