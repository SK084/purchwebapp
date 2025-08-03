import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import connectDB from '@/lib/db'
import { Invoice, InvoiceItem, InvoiceModel } from "@/models/Invoice";

// Get a single invoice
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    
    const invoice = await Invoice.findOne({
      _id: params.id,
      userId: session.user.id,
    });

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    return NextResponse.json(invoice);
  } catch (error: any) {
    console.error("Error fetching invoice:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch invoice" },
      { status: 500 }
    );
  }
}

// Update an invoice
export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const data = await req.json();
    await connectDB();

    // Calculate amounts for each item and update totals if items are present
    if (data.items) {
      // Validate and calculate amounts for each item
      data.items = data.items.map((item: InvoiceItem) => ({
        ...item,
        amount: Number(item.quantity) * Number(item.unitPrice)
      }));

      // Calculate subtotal
      data.subtotal = data.items.reduce((sum: number, item: InvoiceItem) => sum + item.amount, 0);
      
      // Calculate total with tax
      data.total = data.subtotal + (data.tax || 0);
      
      // Update total amount
      data.totalAmount = data.total;
    }

    // Update status based on paid amount if it's provided
    if (data.paidAmount !== undefined) {
      const currentInvoice = await Invoice.findById(params.id);
      if (!currentInvoice) {
        return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
      }

      const totalAmount = data.totalAmount || currentInvoice.totalAmount;
      const paidAmount = Number(data.paidAmount);

      if (paidAmount >= totalAmount) {
        data.status = 'paid';
      } else if (paidAmount > 0) {
        data.status = 'partially_paid';
    }
    }

    // Update timestamp
    data.updatedAt = new Date();

    const invoice = await Invoice.findOneAndUpdate(
      { _id: params.id, userId: session.user.id },
      { $set: data },
      { new: true, runValidators: true }
    );

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    return NextResponse.json(invoice);
  } catch (error: any) {
    console.error("Error updating invoice:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update invoice" },
      { status: 500 }
    );
  }
}

// Delete an invoice
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const invoice = await Invoice.findOneAndDelete({
      _id: params.id,
      userId: session.user.id,
    });

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Invoice deleted successfully" });
  } catch (error: any) {
    console.error("Error deleting invoice:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete invoice" },
      { status: 500 }
    );
  }
} 