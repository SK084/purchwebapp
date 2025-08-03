import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import dbConnect from '@/lib/dbConnect'
import { PurchaseOrder } from '@/models/PurchaseOrder'
import { MaterialReceipt } from '@/models/MaterialReceipt'
import { FullPayment } from '@/models/FullPayment'
import { Types } from 'mongoose'

interface DateRange {
  $gte: Date;
  $lte: Date;
}

interface AnalyticsQuery {
  poDate?: DateRange;
  division?: string;
}

export async function GET(request: Request) {
  try {
    const session = await getServerSession()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()

    // Get query parameters
    const url = new URL(request.url)
    const startDate = url.searchParams.get('startDate')
    const endDate = url.searchParams.get('endDate')
    const division = url.searchParams.get('division')

    // Build query
    const query: AnalyticsQuery = {}
    if (startDate && endDate) {
      query.poDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      }
    }
    if (division) {
      query.division = division
    }

    // Get status-wise counts and amounts
    const [
      statusAnalytics,
      totalAmount,
      deliveryAnalytics,
      paymentAnalytics,
      monthlyTrends,
      vendorAnalytics
    ] = await Promise.all([
      // Status-wise breakdown
      PurchaseOrder.aggregate<{
        _id: string;
        count: number;
        totalAmount: number;
      }>([
        { $match: query },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalAmount: { $sum: '$amountWithGst' },
          },
        },
      ]),

      // Total amount statistics
      PurchaseOrder.aggregate<{
        _id: null;
        total: number;
        average: number;
        min: number;
        max: number;
      }>([
        { $match: query },
        {
          $group: {
            _id: null,
            total: { $sum: '$amountWithGst' },
            average: { $avg: '$amountWithGst' },
            min: { $min: '$amountWithGst' },
            max: { $max: '$amountWithGst' },
          },
        },
      ]),

      // Delivery status analytics
      MaterialReceipt.aggregate<{
        _id: string;
        count: number;
        totalQuantity: number;
        receivedQuantity: number;
      }>([
        {
          $lookup: {
            from: 'purchaseorders',
            localField: 'purchaseOrder',
            foreignField: '_id',
            as: 'po',
          },
        },
        { $unwind: '$po' },
        { $match: { 'po.poDate': query.poDate } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalQuantity: { $sum: '$quantity' },
            receivedQuantity: { $sum: '$receivedQuantity' },
          },
        },
      ]),

      // Payment analytics
      FullPayment.aggregate<{
        _id: string;
        count: number;
        totalAmount: number;
        paidAmount: number;
      }>([
        {
          $lookup: {
            from: 'purchaseorders',
            localField: 'purchaseOrder',
            foreignField: '_id',
            as: 'po',
          },
        },
        { $unwind: '$po' },
        { $match: { 'po.poDate': query.poDate } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalAmount: { $sum: '$totalAmount' },
            paidAmount: { $sum: '$paidAmount' },
          },
        },
      ]),

      // Monthly trends
      PurchaseOrder.aggregate<{
        _id: { year: number; month: number };
        count: number;
        totalAmount: number;
      }>([
        { $match: query },
        {
          $group: {
            _id: {
              year: { $year: '$poDate' },
              month: { $month: '$poDate' },
            },
            count: { $sum: 1 },
            totalAmount: { $sum: '$amountWithGst' },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),

      // Vendor analytics
      PurchaseOrder.aggregate<{
        _id: Types.ObjectId;
        vendorName: string;
        count: number;
        totalAmount: number;
      }>([
        { $match: query },
        {
          $lookup: {
            from: 'suppliers',
            localField: 'vendor',
            foreignField: '_id',
            as: 'vendorInfo',
          },
        },
        { $unwind: '$vendorInfo' },
        {
          $group: {
            _id: '$vendor',
            vendorName: { $first: '$vendorInfo.vendorName' },
            count: { $sum: 1 },
            totalAmount: { $sum: '$amountWithGst' },
          },
        },
        { $sort: { totalAmount: -1 } },
        { $limit: 10 },
      ]),
    ])

    return NextResponse.json({
      statusAnalytics,
      totalAmount: totalAmount[0],
      deliveryAnalytics,
      paymentAnalytics,
      monthlyTrends,
      vendorAnalytics,
    })
  } catch (error) {
    console.error('Error generating analytics:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
} 