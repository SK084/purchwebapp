'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import PaymentAnalytics from '@/components/payments/PaymentAnalytics'
import PaymentChart from '@/components/payments/PaymentChart'
import PaymentStats from '@/components/payments/PaymentStats'

interface Payment {
  _id: string
  amount: number
  paymentDate: string
  status: 'pending' | 'partial' | 'paid'
  paymentType: 'advance' | 'partial' | 'final'
}

export default function PaymentAnalyticsOverview() {
  const router = useRouter()
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchPayments()
  }, [])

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

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
            <p className="mt-4 text-sm text-gray-500">Loading analytics...</p>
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

  const totalAmount = payments.reduce((sum, payment) => sum + payment.amount, 0)
  const totalPayments = payments.length
  const averageAmount = totalPayments > 0 ? totalAmount / totalPayments : 0
  const pendingAmount = payments
    .filter((payment) => payment.status === 'pending')
    .reduce((sum, payment) => sum + payment.amount, 0)
  const paidAmount = payments
    .filter((payment) => payment.status === 'paid')
    .reduce((sum, payment) => sum + payment.amount, 0)
  const partialAmount = payments
    .filter((payment) => payment.status === 'partial')
    .reduce((sum, payment) => sum + payment.amount, 0)

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="sm:flex sm:items-center sm:justify-between mb-8">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Payment Analytics Overview</h1>
            <p className="mt-2 text-sm text-gray-700">
              Comprehensive view of payment metrics and trends
            </p>
          </div>
        </div>

        <div className="space-y-8">
          <PaymentStats
            totalAmount={totalAmount}
            totalPayments={totalPayments}
            averageAmount={averageAmount}
            pendingAmount={pendingAmount}
            paidAmount={paidAmount}
            partialAmount={partialAmount}
          />

          <PaymentAnalytics payments={payments} />

          <PaymentChart payments={payments} />
        </div>
      </div>
    </div>
  )
} 