'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns'
import PaymentChart from '@/components/payments/PaymentChart'

interface Payment {
  _id: string
  amount: number
  paymentDate: string
  status: 'pending' | 'partial' | 'paid'
  paymentType: 'advance' | 'partial' | 'final'
  vendorId: {
    _id: string
    name: string
  }
}

export default function PaymentAnalyticsVendors() {
  const router = useRouter()
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [timeRange, setTimeRange] = useState<'1m' | '3m' | '6m' | '1y'>('3m')
  const [selectedVendor, setSelectedVendor] = useState<string | null>(null)

  useEffect(() => {
    fetchPayments()
  }, [timeRange])

  const fetchPayments = async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/payments', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include'
      })

      if (!response.ok) {
        throw new Error('Failed to fetch payments')
      }

      const data = await response.json()
      setPayments(data)
    } catch (err) {
      console.error('Error fetching payments:', err)
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const getDateRange = () => {
    const end = new Date()
    let start: Date

    switch (timeRange) {
      case '1m':
        start = subMonths(end, 1)
        break
      case '3m':
        start = subMonths(end, 3)
        break
      case '6m':
        start = subMonths(end, 6)
        break
      case '1y':
        start = subMonths(end, 12)
        break
      default:
        start = subMonths(end, 3)
    }

    return { start, end }
  }

  const { start, end } = getDateRange()

  const filteredPayments = payments.filter(
    (payment) => new Date(payment.paymentDate) >= start && new Date(payment.paymentDate) <= end
  )

  const vendorPayments = filteredPayments.reduce((acc, payment) => {
    const vendorId = payment.vendorId._id
    if (!acc[vendorId]) {
      acc[vendorId] = {
        name: payment.vendorId.name,
        totalAmount: 0,
        payments: [],
      }
    }
    acc[vendorId].totalAmount += payment.amount
    acc[vendorId].payments.push(payment)
    return acc
  }, {} as Record<string, { name: string; totalAmount: number; payments: Payment[] }>)

  const sortedVendors = Object.entries(vendorPayments)
    .sort(([, a], [, b]) => b.totalAmount - a.totalAmount)
    .map(([id, data]) => ({ id, ...data }))

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
            <p className="mt-4 text-sm text-gray-500">Loading vendor analytics...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="rounded-md bg-red-50 p-4">
            <div className="flex">
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">Error</h3>
                <div className="mt-2 text-sm text-red-700">{error}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="sm:flex sm:items-center sm:justify-between mb-8">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Vendor Payment Analytics</h1>
            <p className="mt-2 text-sm text-gray-700">
              Analyze payment patterns by vendor
            </p>
          </div>
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as '1m' | '3m' | '6m' | '1y')}
            className="rounded-md border-gray-300 text-sm focus:border-indigo-500 focus:ring-indigo-500"
          >
            <option value="1m">Last 1 Month</option>
            <option value="3m">Last 3 Months</option>
            <option value="6m">Last 6 Months</option>
            <option value="1y">Last 1 Year</option>
          </select>
        </div>

        <div className="space-y-8">
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Top Vendors by Payment Amount</h2>
            <div className="space-y-4">
              {sortedVendors.slice(0, 5).map((vendor) => (
                <div key={vendor.id} className="flex items-center justify-between">
                  <div className="flex items-center">
                    <button
                      onClick={() => setSelectedVendor(selectedVendor === vendor.id ? null : vendor.id)}
                      className="text-sm font-medium text-indigo-600 hover:text-indigo-900"
                    >
                      {vendor.name}
                    </button>
                  </div>
                  <div className="text-sm text-gray-500">
                    ₹{vendor.totalAmount.toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {selectedVendor && (
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">
                Payment Details for {vendorPayments[selectedVendor].name}
              </h2>
              <PaymentChart payments={vendorPayments[selectedVendor].payments} />
            </div>
          )}

          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Vendor Payment Distribution</h2>
            <div className="h-96">
              {/* Add a pie chart component here to show vendor distribution */}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
} 