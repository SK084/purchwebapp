import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import { Payment } from "@/models/Payment";
import { PurchaseOrder } from "@/models/PurchaseOrder";
import { IPurchaseOrder } from "@/types/purchase-order";
import { IFullPayment } from "@/models/FullPayment";
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { startOfMonth, endOfMonth, parseISO } from 'date-fns';

interface DateFilter {
  paymentDate?: {
    $gte: Date;
    $lte: Date;
  };
}

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const filterStatus = searchParams.get('status');
    const monthFilter = searchParams.get('month');

    // Create date range filter if month is provided
    let dateFilter: DateFilter = {};
    if (monthFilter) {
      const startDate = startOfMonth(parseISO(monthFilter));
      const endDate = endOfMonth(parseISO(monthFilter));
      dateFilter = {
        paymentDate: {
          $gte: startDate,
          $lte: endDate
        }
      };
    }

    // 1. Fetch all Purchase Orders that might have payments
    const purchaseOrders = await PurchaseOrder.find({
      // Remove any status restrictions to include all POs
      // Add any necessary date filters from the request
      ...(dateFilter.paymentDate ? {
        createdAt: {
          $gte: dateFilter.paymentDate.$gte,
          $lte: dateFilter.paymentDate.$lte
        }
      } : {})
    })
      .populate('vendor', 'vendorName')
      .lean();

    const fullPaymentsData: IFullPayment[] = [];

    // 2. For each PurchaseOrder, aggregate payment data
    for (const po of purchaseOrders) {
      // Find all payments for this PO within the date range
      const relatedPayments = await Payment.find({
        purchaseOrderId: po._id,
        status: 'paid',  // Only include confirmed payments
        ...dateFilter
      }).lean();

      // Calculate payment amounts
      const paidAmount = relatedPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
      const totalAmount = po.amountWithGst;
      const advanceAmount = po.advanceAmount || 0;

      // Calculate advance payments separately
      const advancePaid = relatedPayments
        .filter(p => p.paymentType === 'advance')
        .reduce((sum, p) => sum + (p.amount || 0), 0);

      // Calculate remaining amounts
      const remainingAmount = Math.max(0, totalAmount - paidAmount);
      const remainingAdvance = Math.max(0, advanceAmount - advancePaid);

      let overallStatus: 'Pending' | 'Partial' | 'Completed';
      
      if (paidAmount === 0) {
        overallStatus = 'Pending';
      } else if (remainingAmount === 0) {
        // If total paid equals or exceeds total amount, mark as completed
        // This ensures POs with full payment are marked as completed
        overallStatus = 'Completed';
      } else if (advanceAmount > 0 && remainingAdvance > 0) {
        // If advance payment is required but not fully paid
        overallStatus = 'Partial';
      } else if (paidAmount < totalAmount) {
        // If advance is paid (or not required) but total amount is not fully paid
        overallStatus = 'Partial';
      } else {
        // Both advance (if required) and total amount are fully paid
        overallStatus = 'Completed';
      }

      // Add debug logging
      console.log('Payment Status Calculation:', {
        poNo: po.poNo,
        totalAmount,
        paidAmount,
        advanceAmount,
        advancePaid,
        remainingAmount,
        remainingAdvance,
        status: overallStatus
      });

      // Skip if status filter is applied and doesn't match
      // Modified to properly handle 'All' status and empty filter
      if (filterStatus && filterStatus !== 'All' && overallStatus !== filterStatus) {
        continue;
      }

      // Include PO even if it has no payments in the selected month
      // This ensures pending POs are shown
      const transactions = relatedPayments.map(p => ({
        amount: p.amount,
        date: p.paymentDate,
        referenceNo: p.referenceNumber || 'N/A',
        notes: p.remarks,
        paymentType: p.paymentType
      }));

      fullPaymentsData.push({
        _id: po._id,
        purchaseOrder: po,
        totalAmount: totalAmount,
        paidAmount: paidAmount,
        status: overallStatus,
        transactions: transactions,
        createdAt: po.createdAt,
        updatedAt: po.updatedAt,
      });
    }

    // Sort by most recent payment date
    fullPaymentsData.sort((a, b) => {
      const aTransactions = a.transactions || [];
      const bTransactions = b.transactions || [];
      const aDate = aTransactions.length > 0 ? aTransactions[aTransactions.length - 1]?.date : a.createdAt;
      const bDate = bTransactions.length > 0 ? bTransactions[bTransactions.length - 1]?.date : b.createdAt;
      return new Date(bDate).getTime() - new Date(aDate).getTime();
    });

    return NextResponse.json(fullPaymentsData);

  } catch (error: any) {
    console.error('Error fetching full payment report:', error);
    return NextResponse.json(
      { error: 'Failed to fetch payment report', details: error.message },
      { status: 500 }
    );
  }
} 