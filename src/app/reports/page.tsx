'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { toast } from 'react-hot-toast'
import type { Icon } from '@heroicons/react/24/outline'
import {
  HomeIcon,
  BanknotesIcon,
  TruckIcon,
  ArrowDownTrayIcon,
  DocumentChartBarIcon,
  ChevronLeftIcon,
  ChartBarIcon,
} from '@heroicons/react/24/outline'
import LoadingSpinner from '@/components/common/LoadingSpinner'

interface ReportLink {
  href: string
  label: string
  description: string
  icon: Icon
  color: string
}

interface QuickStats {
  recentPayments: number
  pendingDispatches: number
  pendingReceipts: number
  activePOs: number
}

const reports: ReportLink[] = [
  {
    href: '/reports/payments',
    label: 'Payment Report',
    description: 'View and analyze payment transactions, track payment status, and monitor financial flows.',
    icon: BanknotesIcon,
    color: 'bg-blue-500'
  },
  {
    href: '/reports/payment-vs-receipt',
    label: 'Payment vs Receipt',
    description: 'Compare and analyze the relationship between payments and material receipts.',
    icon: ChartBarIcon,
    color: 'bg-indigo-500'
  },
  {
    href: '/reports/dispatches',
    label: 'Material Dispatch Report',
    description: 'Track material dispatches, monitor delivery status, and manage logistics operations.',
    icon: TruckIcon,
    color: 'bg-green-500'
  },
  {
    href: '/reports/receipts',
    label: 'Material Receipt Report',
    description: 'Monitor material receipts, verify deliveries, and track inventory updates.',
    icon: ArrowDownTrayIcon,
    color: 'bg-yellow-500'
  },
  {
    href: '/reports/purchase-orders',
    label: 'Purchase Order Report',
    description: 'Analyze purchase orders, track order status, and monitor procurement activities.',
    icon: DocumentChartBarIcon,
    color: 'bg-purple-500'
  },
]

export default function ReportsPage() {
  const { data: session, status } = useSession()
  const [stats, setStats] = useState<QuickStats>({
    recentPayments: 0,
    pendingDispatches: 0,
    pendingReceipts: 0,
    activePOs: 0
  })
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch('/api/reports/stats')
        if (!response.ok) {
          throw new Error('Failed to fetch statistics')
        }
        const data = await response.json()
        setStats(data)
      } catch (error) {
        console.error('Error fetching stats:', error)
        toast.error('Failed to load statistics')
      } finally {
        setIsLoading(false)
      }
    }

    if (status === 'authenticated') {
      fetchStats()
    }
  }, [status])

  return (
    <div className="min-h-screen bg-gray-50 py-6 sm:py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <Link href="/" className="flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-800 mb-2">
            <ChevronLeftIcon className="mr-2 h-5 w-5" /> Back to Dashboard
          </Link>
          <h1 className="text-2xl font-semibold text-gray-900">Reports & Analytics</h1>
          <p className="mt-2 text-sm text-gray-600">Access and analyze various reports to gain insights into your business operations.</p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {/* Purchase Orders Reports */}
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Purchase Order Reports</h2>
              <div className="space-y-4">
                <Link
                  href="/reports/purchase-orders/status"
                  className="block p-3 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors"
                >
                  <h3 className="font-medium text-gray-900">Purchase Order Status Report</h3>
                  <p className="text-sm text-gray-500">Track the status and progress of all purchase orders</p>
                </Link>
                <Link
                  href="/reports/purchase-orders/timeline"
                  className="block p-3 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors"
                >
                  <h3 className="font-medium text-gray-900">Purchase Order Timeline</h3>
                  <p className="text-sm text-gray-500">View the timeline of purchase orders from creation to completion</p>
                </Link>
              </div>
            </div>
          </div>

          {/* Material Movement Reports */}
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Material Movement Reports</h2>
              <div className="space-y-4">
                <Link
                  href="/reports/dispatches"
                  className="block p-3 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors"
                >
                  <h3 className="font-medium text-gray-900">Material Dispatch Report</h3>
                  <p className="text-sm text-gray-500">Track all material dispatches and their status</p>
                </Link>
                <Link
                  href="/reports/receipts"
                  className="block p-3 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors"
                >
                  <h3 className="font-medium text-gray-900">Material Receipt Report</h3>
                  <p className="text-sm text-gray-500">Monitor material receipts and verify deliveries</p>
                </Link>
              </div>
            </div>
          </div>

          {/* Financial Reports */}
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Financial Reports</h2>
              <div className="space-y-4">
                <Link
                  href="/reports/payments"
                  className="block p-3 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors"
                >
                  <h3 className="font-medium text-gray-900">Payment Status Report</h3>
                  <p className="text-sm text-gray-500">Track payment status and pending payments</p>
                </Link>
                <Link
                  href="/reports/payment-vs-dispatch"
                  className="block p-3 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors"
                >
                  <h3 className="font-medium text-gray-900">Payment vs Dispatch Analysis</h3>
                  <p className="text-sm text-gray-500">Compare payments against material dispatches</p>
                </Link>
                <Link
                  href="/reports/payment-vs-receipt"
                  className="block p-3 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors"
                >
                  <h3 className="font-medium text-gray-900">Payment vs Receipt Analysis</h3>
                  <p className="text-sm text-gray-500">Analyze payments against material receipts</p>
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Stats Section */}
        <div className="mt-8">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Quick Statistics</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <BanknotesIcon className="h-6 w-6 text-gray-400" aria-hidden="true" />
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">Recent Payments</dt>
                      <dd className="text-lg font-semibold text-gray-900">
                        {isLoading ? (
                          <LoadingSpinner size="sm" />
                        ) : (
                          `₹${stats.recentPayments.toLocaleString('en-IN')}`
                        )}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <TruckIcon className="h-6 w-6 text-gray-400" aria-hidden="true" />
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">Pending Dispatches</dt>
                      <dd className="text-lg font-semibold text-gray-900">
                        {isLoading ? (
                          <LoadingSpinner size="sm" />
                        ) : (
                          stats.pendingDispatches
                        )}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <ArrowDownTrayIcon className="h-6 w-6 text-gray-400" aria-hidden="true" />
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">Pending Receipts</dt>
                      <dd className="text-lg font-semibold text-gray-900">
                        {isLoading ? (
                          <LoadingSpinner size="sm" />
                        ) : (
                          stats.pendingReceipts
                        )}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <DocumentChartBarIcon className="h-6 w-6 text-gray-400" aria-hidden="true" />
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">Active POs</dt>
                      <dd className="text-lg font-semibold text-gray-900">
                        {isLoading ? (
                          <LoadingSpinner size="sm" />
                        ) : (
                          stats.activePOs
                        )}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
} 