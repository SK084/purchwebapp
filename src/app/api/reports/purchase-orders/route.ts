import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import dbConnect from '@/lib/dbConnect';
import { PurchaseOrder } from '@/models/PurchaseOrder';
import mongoose from 'mongoose';
import { Session } from 'next-auth';

interface QueryParams {
  startDate?: string;
  endDate?: string;
  vendorId?: string;
  poNumber?: string;
  status?: string;
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions) as Session & { user?: { id: string } };
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();

    const { searchParams } = new URL(request.url);
    const queryParams: QueryParams = {
      startDate: searchParams.get('startDate') || undefined,
      endDate: searchParams.get('endDate') || undefined,
      vendorId: searchParams.get('vendorId') || undefined,
      poNumber: searchParams.get('poNumber') || undefined,
      status: searchParams.get('status') || undefined
    };

    const query: Record<string, any> = {};

    if (queryParams.startDate || queryParams.endDate) {
      query.poDate = {};
      if (queryParams.startDate) {
        query.poDate.$gte = new Date(queryParams.startDate);
      }
      if (queryParams.endDate) {
        const endOfDay = new Date(queryParams.endDate);
        endOfDay.setHours(23, 59, 59, 999);
        query.poDate.$lte = endOfDay;
      }
    }

    if (queryParams.vendorId) {
      if (!mongoose.isValidObjectId(queryParams.vendorId)) {
        return NextResponse.json({ error: 'Invalid Vendor ID format' }, { status: 400 });
      }
      query.vendor = queryParams.vendorId;
    }
    
    if (queryParams.poNumber) {
      const regex = new RegExp(queryParams.poNumber, 'i');
      query.$or = [
        { poNo: regex },
        { customPoNo: regex }
      ];
    }

    if (queryParams.status) {
      query.status = queryParams.status;
    }

    const purchaseOrders = await PurchaseOrder.find(query)
      .select('poNo customPoNo poDate vendor materials amountWithGst status createdAt')
      .populate('vendor', 'vendorName')
      .populate('createdBy', 'name email')
      .sort({ poDate: -1, createdAt: -1 })
      .lean();

    return NextResponse.json(purchaseOrders);
  } catch (error) {
    console.error('Error fetching purchase orders for report:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
    return NextResponse.json(
      { error: 'Failed to fetch purchase order report data', details: errorMessage },
      { status: 500 }
    );
  }
} 