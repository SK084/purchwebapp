'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronLeftIcon } from '@heroicons/react/24/outline'
import { IFullPayment } from '../../../models/FullPayment'
import { toast } from 'react-hot-toast'
import { format } from 'date-fns'
import { PaymentSummaryStats } from '../../../components/payments/PaymentSummaryStats'
import { PaymentStatusPieChart } from '../../../components/payments/PaymentStatusPieChart'
import { DailyPaymentsBarChart } from '../../../components/payments/DailyPaymentsBarChart'
import { RecentTransactionsTable } from '../../../components/payments/RecentTransactionsTable'

// Updated statuses to match IFullPayment status values + 'All'
const PAYMENT_STATUSES = ['All', 'Completed', 'Partial', 'Pending'] as const;
type PaymentStatusFilter = typeof PAYMENT_STATUSES[number];

export default function PaymentReportPage() {
  const [payments, setPayments] = useState<IFullPayment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedStatus, setSelectedStatus] = useState<PaymentStatusFilter>('All')
  const [selectedMonth, setSelectedMonth] = useState(() => format(new Date(), "yyyy-MM"))
  const [viewMode, setViewMode] = useState<'summary' | 'detailed'>('summary')

  useEffect(() => {
    const fetchPayments = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const params = new URLSearchParams()
        if (selectedStatus !== 'All') {
          params.append('status', selectedStatus)
        }
        if (selectedMonth) {
          params.append('month', selectedMonth)
        }
        
        const response = await fetch(`/api/reports/full-payments?${params.toString()}`)
        
        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.message || errorData.error || 'Failed to fetch payment report data')
        }
        
        const data = await response.json()
        if (!Array.isArray(data)) {
          throw new Error('Invalid data format received from server')
        }
        
        setPayments(data)
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred'
        setError(errorMessage)
        toast.error(errorMessage)
      } finally {
        setIsLoading(false)
      }
    }

    fetchPayments()
  }, [selectedStatus, selectedMonth])

  const handleRefresh = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      if (selectedStatus !== 'All') {
        params.append('status', selectedStatus)
      }
      if (selectedMonth) {
        params.append('month', selectedMonth)
      }
      
      const response = await fetch(`/api/reports/full-payments?${params.toString()}`)
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || errorData.error || 'Failed to fetch payment report data')
      }
      
      const data = await response.json()
      if (!Array.isArray(data)) {
        throw new Error('Invalid data format received from server')
      }
      
      setPayments(data)
      toast.success('Data refreshed successfully')
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred'
      setError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="sm:flex sm:items-center">
          <div className="sm:flex-auto">
            <Link
              href="/reports"
              className="flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-800 mb-2"
            >
              <ChevronLeftIcon className="mr-2 h-5 w-5" />
              Back to Reports
            </Link>
            <h1 className="text-2xl font-semibold text-gray-900">Payment Report</h1>
            <p className="mt-2 text-sm text-gray-700">
              A comprehensive view of all payment transactions including their status, amounts, and trends.
            </p>
          </div>
          <div className="mt-4 sm:ml-16 sm:mt-0 sm:flex-none">
            <div className="flex items-center gap-4">
              <div className="flex rounded-md shadow-sm">
                <button
                  type="button"
                  onClick={() => setViewMode('summary')}
                  className={`relative inline-flex items-center px-4 py-2 text-sm font-medium rounded-l-md border ${
                    viewMode === 'summary'
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  Summary
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('detailed')}
                  className={`relative inline-flex items-center px-4 py-2 text-sm font-medium rounded-r-md border ${
                    viewMode === 'detailed'
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  Detailed
                </button>
              </div>
              <button
                onClick={handleRefresh}
                disabled={isLoading}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
              >
                {isLoading ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8 bg-white shadow ring-1 ring-black ring-opacity-5 sm:rounded-lg">
          <div className="p-4 border-b border-gray-200 sm:p-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="month-filter" className="block text-sm font-medium text-gray-700 mb-1">
                  Month
                </label>
                <input
                  type="month"
                  id="month-filter"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                />
              </div>
              <div>
                <label htmlFor="status-filter" className="block text-sm font-medium text-gray-700 mb-1">
                  Status
                </label>
                <select
                  id="status-filter"
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value as PaymentStatusFilter)}
                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                >
                  {PAYMENT_STATUSES.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <button
                  onClick={() => {
                    setSelectedMonth(format(new Date(), "yyyy-MM"))
                    setSelectedStatus('All')
                  }}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  Reset Filters
                </button>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-6">
            {isLoading ? (
              <div className="flex justify-center items-center p-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
              </div>
            ) : error ? (
              <div className="text-center py-12">
                <p className="text-sm text-red-500">{error}</p>
                <button
                  onClick={handleRefresh}
                  className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  Try Again
                </button>
              </div>
            ) : payments.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-sm text-gray-500">No payment data available for the selected filters.</p>
              </div>
            ) : viewMode === 'summary' ? (
              <div className="space-y-6">
                <PaymentSummaryStats
                  totalAmount={payments.reduce((sum, p) => sum + (p.totalAmount || 0), 0)}
                  totalPaid={payments.reduce((sum, p) => sum + (p.paidAmount || 0), 0)}
                  pendingAmount={payments.reduce((sum, p) => sum + ((p.totalAmount || 0) - (p.paidAmount || 0)), 0)}
                />
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <PaymentStatusPieChart
                    data={[
                      { name: 'Completed', value: payments.filter(p => p.status === 'Completed').length },
                      { name: 'Partial', value: payments.filter(p => p.status === 'Partial').length },
                      { name: 'Pending', value: payments.filter(p => p.status === 'Pending').length }
                    ]}
                  />
                  <DailyPaymentsBarChart
                    data={Object.entries(
                      payments.reduce((acc, p) => {
                        const date = format(new Date(p.updatedAt), "yyyy-MM-dd")
                        acc[date] = (acc[date] || 0) + (p.paidAmount || 0)
                        return acc
                      }, {} as Record<string, number>)
                    ).map(([date, amount]) => ({
                      date: format(new Date(date), "dd"),
                      amount
                    })).sort((a, b) => a.date.localeCompare(b.date))}
                  />
                </div>
              </div>
            ) : (
              <RecentTransactionsTable payments={payments} />
            )}
          </div>
        </div>
      </div>
    </div>
  )
} 