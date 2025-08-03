import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { Payment } from '@/models/Payment'
import { Receipt } from '@/models/Receipt'
import { startOfMonth, endOfMonth, format, isValid, parseISO, subMonths, endOfDay } from 'date-fns'
import mongoose from 'mongoose'
import { Session } from 'next-auth'

interface Material {
  name: string
  quantity: number
}

interface PaymentStat {
  _id: string;
  poNo: string;
  customPoNo?: string;
  poDate?: string;
  vendorName: string;
  paymentDate: Date;
  amount: number;
  status: string;
  paymentType: string;
  referenceNumber: string;
  poAmount: number;
}

interface PaymentStats {
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  completedCount: number;
  partialCount: number;
  pendingCount: number;
  details: PaymentStat[];
}

interface ReceiptDetail {
  _id: string
  grnNumber: string
  poNo: string
  customPoNo?: string
  poDate?: string
  vendorName: string
  receivedDate: Date
  receivedBy: string
  status: string
  materials: Material[]
}

interface ReceiptStats {
  totalCount: number
  completedCount: number
  partialCount: number
  pendingCount: number
  details: ReceiptDetail[]
}

interface MonthlyDataItem {
  month: string
  payments: number
  receipts: number
}

interface AggregatedPayment {
  _id: {
    year: number;
    month: number;
  };
  total: number;
}

interface AggregatedReceipt {
  _id: {
    year: number;
    month: number;
  };
  total: number;
}

interface PaymentResponse {
  payments: PaymentStats;
  receipts: ReceiptStats;
  monthlyData: MonthlyDataItem[];
}

export async function GET(request: NextRequest): Promise<NextResponse<PaymentResponse | { error: string; details?: string }>> {
  try {
    // Get session
    const session = await getServerSession(authOptions) as Session & { user?: { id: string } }
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()
    console.log("DB Connected for /api/reports/payment-vs-receipt");

    const { searchParams } = new URL(request.url)
    const month = searchParams.get('month')
    const year = searchParams.get('year')

    console.log(`Received month: ${month}, year: ${year}`);

    let parsedDate: Date

    if (month && year) {
      parsedDate = parseISO(`${month} ${year}`)
    } else {
      console.warn('Month or year not provided, using current date.');
      parsedDate = new Date();
    }

    console.log(`Parsed date: ${parsedDate.toISOString()}`);

    const startDate = startOfMonth(parsedDate)
    const endDate = endOfDay(endOfMonth(parsedDate))

    console.log(`Querying for startDate: ${startDate.toISOString()}, endDate: ${endDate.toISOString()}`);

    // Initialize stats objects
    const paymentStats: PaymentStats = {
      totalAmount: 0,
      paidAmount: 0,
      pendingAmount: 0,
      completedCount: 0,
      partialCount: 0,
      pendingCount: 0,
      details: []
    }

    const receiptStats: ReceiptStats = {
      totalCount: 0,
      completedCount: 0,
      partialCount: 0,
      pendingCount: 0,
      details: []
    }

    try {
      // Fetch payments with proper error handling
      const payments = await Payment.find({
        paymentDate: {
          $gte: startDate,
          $lte: endDate
        }
      })
      .populate([
        {
          path: 'purchaseOrderId',
          select: 'poNo customPoNo poDate totalAmount amountWithGst vendor',
          populate: {
            path: 'vendor',
            select: 'name vendorName'
          }
        },
        {
          path: 'vendorId',
          select: 'name vendorName'
        }
      ])
      .sort({ paymentDate: -1 })
      .lean<Array<{
        _id?: mongoose.Types.ObjectId;
        purchaseOrderId?: {
          poNo?: string;
          customPoNo?: string;
          poDate?: Date;
          totalAmount?: number;
          amountWithGst?: number;
          vendor?: {
            name?: string;
            vendorName?: string;
          };
        };
        vendorId?: {
          name?: string;
          vendorName?: string;
        };
        amount: string | number;
        status?: string;
        paymentType?: string;
        referenceNumber?: string;
        paymentDate: Date;
      }>>()

      console.log(`Successfully fetched ${payments.length} payments`)

      // Process payments with validation
      for (const payment of payments) {
        if (!payment.purchaseOrderId || typeof payment.purchaseOrderId !== 'object') {
          console.warn('Skipping payment - invalid PO:', payment._id?.toString())
          continue
        }

        const po = payment.purchaseOrderId
        const vendor = payment.vendorId || po.vendor || {}
        const amount = Number(payment.amount)
        
        if (isNaN(amount)) {
          console.warn('Skipping payment - invalid amount:', payment._id?.toString())
          continue
        }

        const poAmount = Number(po.totalAmount || po.amountWithGst)
        const status = (payment.status || 'pending').toLowerCase()
        
        switch (status) {
          case 'completed':
            paymentStats.completedCount++
            break
          case 'partial':
            paymentStats.partialCount++
            break
          default:
            paymentStats.pendingCount++
        }

        console.log(`Processing Payment - PO No: ${po.poNo}, Custom PO No (raw): ${po.customPoNo}, PO Date (raw): ${po.poDate}`);
        paymentStats.details.push({
          _id: payment._id?.toString() || '',
          poNo: po.poNo || 'N/A',
          customPoNo: po.customPoNo || 'N/A',
          poDate: po.poDate ? format(po.poDate, 'yyyy-MM-dd') : 'N/A',
          vendorName: vendor.vendorName || vendor.name || 'Unknown',
          paymentDate: new Date(payment.paymentDate),
          amount,
          status: payment.status || 'pending',
          paymentType: payment.paymentType || 'partial',
          referenceNumber: payment.referenceNumber || '',
          poAmount: isNaN(poAmount) ? 0 : poAmount
        })

        paymentStats.paidAmount += amount
        if (!isNaN(poAmount)) {
          paymentStats.totalAmount += poAmount
        }
      }

      paymentStats.pendingAmount = Math.max(0, paymentStats.totalAmount - paymentStats.paidAmount)

      // Fetch receipts
      const receipts = await Receipt.find({
        receivedDate: {
          $gte: startDate,
          $lte: endDate
        }
      })
      .populate({
        path: 'purchaseOrder',
        select: 'poNo customPoNo poDate vendor',
        populate: {
          path: 'vendor',
          select: 'name vendorName'
        }
      })
      .sort({ receivedDate: -1 })
      .lean<Array<{
        _id: mongoose.Types.ObjectId;
        purchaseOrder?: {
          poNo?: string;
          customPoNo?: string;
          poDate?: Date;
          vendor?: {
            name?: string;
            vendorName?: string;
          };
        };
        grnNumber: string;
        receivedDate: Date;
        receivedBy: string;
        status: string;
        materials?: Material[];
      }>>()

      console.log(`Successfully fetched ${receipts.length} receipts`)
      if (receipts.length === 0) {
        console.log('No receipts found for the given date range.');
      }

      // Process receipts
      for (const receipt of receipts) {
        if (!receipt.purchaseOrder || typeof receipt.purchaseOrder !== 'object') {
          console.warn('Skipping receipt - invalid PO:', receipt._id?.toString())
          continue
        }

        const po = receipt.purchaseOrder
        const vendor = po.vendor || {}

        console.log(`Processing Receipt - PO No: ${po.poNo}, Custom PO No (raw): ${po.customPoNo}, PO Date (raw): ${po.poDate}`);

        receiptStats.details.push({
          _id: receipt._id.toString(),
          grnNumber: receipt.grnNumber,
          poNo: po.poNo || 'N/A',
          customPoNo: po.customPoNo || 'N/A',
          poDate: po.poDate ? format(po.poDate, 'yyyy-MM-dd') : 'N/A',
          vendorName: (vendor as any)?.vendorName || (vendor as any)?.name || 'N/A',
          receivedDate: receipt.receivedDate,
          receivedBy: receipt.receivedBy,
          status: receipt.status,
          materials: receipt.materials || [],
        })
      }

      receiptStats.totalCount = receipts.length

      // Combine monthly data
      const monthlyData: MonthlyDataItem[] = []
      const allMonths = new Set<string>()

      // Add current month and two previous months to ensure chart continuity
      for (let i = 0; i < 3; i++) {
        allMonths.add(format(subMonths(parsedDate, i), 'MMM yyyy'))
      }

      // Aggregate monthly payment data
      const monthlyPayments: AggregatedPayment[] = await Payment.aggregate([
        {
          $match: {
            paymentDate: { $gte: startOfMonth(subMonths(parsedDate, 2)), $lte: endDate }
          }
        },
        {
          $group: {
            _id: {
              year: { $year: '$paymentDate' },
              month: { $month: '$paymentDate' }
            },
            total: { $sum: '$amount' }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ])

      // Aggregate monthly receipt data
      const monthlyReceipts: AggregatedReceipt[] = await Receipt.aggregate([
        {
          $match: {
            receivedDate: { $gte: startOfMonth(subMonths(parsedDate, 2)), $lte: endDate }
          }
        },
        {
          $group: {
            _id: {
              year: { $year: '$receivedDate' },
              month: { $month: '$receivedDate' }
            },
            total: { $sum: 1 } // Count receipts
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ])

      // Merge aggregated data into monthlyData
      const monthlyPaymentMap = new Map<string, number>()
      monthlyPayments.forEach(item => {
        const monthKey = format(new Date(item._id.year, item._id.month - 1), 'MMM yyyy')
        monthlyPaymentMap.set(monthKey, item.total)
      })

      const monthlyReceiptMap = new Map<string, number>()
      monthlyReceipts.forEach(item => {
        const monthKey = format(new Date(item._id.year, item._id.month - 1), 'MMM yyyy')
        monthlyReceiptMap.set(monthKey, item.total)
      })

      Array.from(allMonths).sort((a, b) => parseISO(`01 ${a}`).getTime() - parseISO(`01 ${b}`).getTime()).forEach(month => {
        monthlyData.push({
          month,
          payments: monthlyPaymentMap.get(month) || 0,
          receipts: monthlyReceiptMap.get(month) || 0
        })
      })

      return NextResponse.json({
        payments: paymentStats,
        receipts: receiptStats,
        monthlyData: monthlyData
      })
    } catch (dbError: any) {
      console.error('Database operation error:', dbError)
      throw new Error(`Database error: ${dbError.message}`)
    }
  } catch (error: any) {
    console.error('Error in GET /api/reports/payment-vs-receipt:', error)
    return NextResponse.json(
      {
        error: 'Failed to fetch payment vs receipt report',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}