import React, { useState, useEffect, useCallback } from 'react'
import { format } from 'date-fns'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts'

interface MonthlyTrend {
  _id: {
    year: number;
    month: number;
  };
  count: number;
  totalAmount: number;
}

interface AnalyticsData {
  statusAnalytics: Array<{
    _id: string;
    count: number;
    totalAmount: number;
  }>;
  totalAmount: {
    total: number;
    average: number;
    min: number;
    max: number;
  };
  deliveryAnalytics: Array<{
    _id: string;
    count: number;
    totalQuantity: number;
    receivedQuantity: number;
  }>;
  paymentAnalytics: Array<{
    _id: string;
    count: number;
    totalAmount: number;
    paidAmount: number;
  }>;
  monthlyTrends: MonthlyTrend[];
  vendorAnalytics: Array<{
    _id: string;
    vendorName: string;
    count: number;
    totalAmount: number;
  }>;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8']

export default function AnalyticsDashboard() {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState({
    startDate: format(new Date().setMonth(new Date().getMonth() - 1), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd'),
  })
  const [division, setDivision] = useState('')

  const fetchAnalytics = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        ...(division && { division }),
      })

      const response = await fetch(`/api/analytics/purchase-orders?${params}`)
      if (!response.ok) {
        throw new Error('Failed to fetch analytics data')
      }
      const analyticsData: AnalyticsData = await response.json()
      setData(analyticsData)
    } catch (error) {
      console.error('Error fetching analytics:', error)
    } finally {
      setLoading(false)
    }
  }, [dateRange.startDate, dateRange.endDate, division])

  useEffect(() => {
    fetchAnalytics()
  }, [fetchAnalytics])

  const formatMonthYear = (value: { year: number; month: number }) => {
    const date = new Date(value.year, value.month - 1)
    return format(date, 'MMM yyyy')
  }

  if (loading) {
    return <div>Loading analytics...</div>
  }

  if (!data) {
    return <div>No data available</div>
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Start Date</label>
            <input
              type="date"
              value={dateRange.startDate}
              onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">End Date</label>
            <input
              type="date"
              value={dateRange.endDate}
              onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Division</label>
            <select
              value={division}
              onChange={(e) => setDivision(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
            >
              <option value="">All Divisions</option>
              <option value="Sugar">Sugar</option>
              <option value="Power">Power</option>
              <option value="Sugar Beet">Sugar Beet</option>
            </select>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-lg font-medium text-gray-900">Total Amount</h3>
          <p className="mt-2 text-3xl font-semibold text-primary-600">
            {data.totalAmount?.total.toLocaleString('en-IN', {
              style: 'currency',
              currency: 'INR',
            })}
          </p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-lg font-medium text-gray-900">Average PO Value</h3>
          <p className="mt-2 text-3xl font-semibold text-primary-600">
            {data.totalAmount?.average.toLocaleString('en-IN', {
              style: 'currency',
              currency: 'INR',
              maximumFractionDigits: 0,
            })}
          </p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-lg font-medium text-gray-900">Total POs</h3>
          <p className="mt-2 text-3xl font-semibold text-primary-600">
            {data.statusAnalytics.reduce((acc, curr) => acc + curr.count, 0)}
          </p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-lg font-medium text-gray-900">Pending Deliveries</h3>
          <p className="mt-2 text-3xl font-semibold text-primary-600">
            {data.deliveryAnalytics.find(d => d._id === 'Pending')?.count || 0}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Status Distribution */}
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Status Distribution</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.statusAnalytics}
                  dataKey="count"
                  nameKey="_id"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label
                >
                  {data.statusAnalytics.map((entry, index) => (
                    <Cell key={entry._id} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Trends */}
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Monthly Trends</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthlyTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="_id"
                  tickFormatter={formatMonthYear}
                />
                <YAxis />
                <Tooltip
                  labelFormatter={formatMonthYear}
                />
                <Legend />
                <Bar dataKey="totalAmount" fill="#8884d8" name="Amount" />
                <Bar dataKey="count" fill="#82ca9d" name="Count" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Vendors */}
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Top Vendors</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.vendorAnalytics}
                layout="vertical"
                margin={{ left: 100 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis
                  type="category"
                  dataKey="vendorName"
                  width={100}
                />
                <Tooltip />
                <Legend />
                <Bar dataKey="totalAmount" fill="#8884d8" name="Amount" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Payment Status */}
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Payment Status</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.paymentAnalytics}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="_id" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="totalAmount" fill="#8884d8" name="Total Amount" />
                <Bar dataKey="paidAmount" fill="#82ca9d" name="Paid Amount" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
} 