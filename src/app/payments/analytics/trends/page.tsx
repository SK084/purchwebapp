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
}

export default function PaymentAnalyticsTrends() {
  const router = useRouter()
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [timeRange, setTimeRange] = useState<'1m' | '3m' | '6m' | '1y'>('3m')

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

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
            <p className="mt-4 text-sm text-gray-500">Loading trends...</p>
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
            <h1 className="text-2xl font-semibold text-gray-900">Payment Trends</h1>
            <p className="mt-2 text-sm text-gray-700">
              Analyze payment patterns and trends over time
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
            <h2 className="text-lg font-medium text-gray-900 mb-4">Payment Type Distribution</h2>
            <PaymentChart payments={filteredPayments} />
          </div>

          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Monthly Payment Trends</h2>
            <div className="h-96">
              {/* Add a line chart component here to show monthly trends */}
            </div>
          </div>

          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Payment Status Trends</h2>
            <div className="h-96">
              {/* Add a stacked area chart component here to show status trends */}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
} 