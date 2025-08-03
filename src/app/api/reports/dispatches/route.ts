import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import dbConnect from '@/lib/dbConnect';
import { MaterialDispatch } from '@/models/MaterialDispatch';
import mongoose from 'mongoose';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const vendorId = searchParams.get('vendorId');
    const transporterName = searchParams.get('transporterName');
    const poNumberFilter = searchParams.get('poNumber');
    const poStatusFilter = searchParams.get('poStatus');

    const query: any = {};
    const purchaseOrderQuery: any = {};

    if (startDate || endDate) {
      query.dispatchDate = {};
      if (startDate) {
        query.dispatchDate.$gte = new Date(startDate);
      }
      if (endDate) {
        // Add 1 day to endDate to make the range inclusive of the endDate
        const endOfDay = new Date(endDate);
        endOfDay.setDate(endOfDay.getDate() + 1);
        query.dispatchDate.$lt = endOfDay;
      }
    }

    if (vendorId) {
      if (!mongoose.isValidObjectId(vendorId)) {
        return NextResponse.json({ error: 'Invalid Vendor ID format' }, { status: 400 });
      }
      const poQuery: any = { vendor: vendorId };
      if (poNumberFilter) {
        poQuery.$or = [
          { poNo: { $regex: poNumberFilter, $options: 'i' } },
          { customPoNo: { $regex: poNumberFilter, $options: 'i' } }
        ];
      }
      if (poStatusFilter) {
        poQuery.status = poStatusFilter;
      }
      const purchaseOrders = await mongoose.model('PurchaseOrder').find(poQuery).select('_id').lean();
      const purchaseOrderIds = purchaseOrders.map(po => po._id);
      
      if (purchaseOrderIds.length === 0) {
        return NextResponse.json([]);
      }
      query.purchaseOrder = { $in: purchaseOrderIds };
    } else if (poNumberFilter || poStatusFilter) {
        const poQuery: any = {};
        if (poNumberFilter) {
            poQuery.$or = [
                { poNo: { $regex: poNumberFilter, $options: 'i' } },
                { customPoNo: { $regex: poNumberFilter, $options: 'i' } }
            ];
        }
        if (poStatusFilter) {
            poQuery.status = poStatusFilter;
        }
        const purchaseOrders = await mongoose.model('PurchaseOrder').find(poQuery).select('_id').lean();
        const poIds = purchaseOrders.map(po => po._id);
        
        if (poIds.length === 0) {
            return NextResponse.json([]);
        }
        query.purchaseOrder = { $in: poIds };
    }

    if (transporterName) {
      query.transporterName = { $regex: transporterName, $options: 'i' }; // Case-insensitive regex search
    }

    const dispatches = await MaterialDispatch.find(query)
      .populate({
        path: 'purchaseOrder',
        select: 'poNo poDate vendor status customPoNo',
        populate: {
          path: 'vendor',
          select: 'vendorName',
        },
      })
      .populate('createdBy', 'name email')
      .sort({ dispatchDate: -1, createdAt: -1 });

    return NextResponse.json(dispatches);
  } catch (error) {
    console.error('Error fetching material dispatches for report:', error);
    let errorMessage = 'An unknown error occurred';
    if (error instanceof Error) {
      errorMessage = error.message;
    }
    return NextResponse.json(
      { error: 'Failed to fetch dispatch report data', details: errorMessage },
      { status: 500 }
    );
  }
} 