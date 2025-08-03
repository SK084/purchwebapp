import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Invoice } from "@/models/Invoice";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { status } = await req.json();
    
    // Validate status
    if (!['pending', 'paid', 'overdue'].includes(status)) {
      return NextResponse.json(
        { error: "Invalid status. Must be 'pending', 'paid', or 'overdue'" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const invoice = await Invoice.findOneAndUpdate(
      { _id: params.id, userId: session.user.id },
      { 
        $set: { 
          status,
          updatedAt: new Date()
        } 
      },
      { new: true }
    );

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    return NextResponse.json(invoice);
  } catch (error: any) {
    console.error("Error updating invoice status:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update invoice status" },
      { status: 500 }
    );
  }
} 