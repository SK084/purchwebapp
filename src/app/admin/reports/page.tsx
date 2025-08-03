'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  DocumentChartBarIcon,
  TruckIcon,
  CurrencyDollarIcon,
  ArrowLeftIcon,
} from '@heroicons/react/24/outline'
import { toast } from 'react-hot-toast'

export default function AdminReports() {
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    // Redirect if not authenticated or not an admin
    if (status === 'unauthenticated') {
      router.push('/login')
      return
    }

    if (status === 'authenticated' && session?.user?.role !== 'admin') {
      router.push('/dashboard')
      return
    }
  }, [status, session, router])

  // Don't render anything if not authenticated or not admin
  if (status === 'unauthenticated' || session?.user?.role !== 'admin') {
    return null
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <Link
          href="/admin"
          className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900"
        >
          <ArrowLeftIcon className="mr-2 h-5 w-5" /> Back to Admin Dashboard
        </Link>
        <h1 className="text-2xl font-semibold text-gray-900 mt-2">Administrative Reports</h1>
        <p className="mt-2 text-sm text-gray-600">
          Access comprehensive reports and analytics for administrative oversight.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {/* Purchase Order Reports */}
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Purchase Order Reports</h2>
            <div className="space-y-4">
              <Link
                href="/admin/reports/purchase-orders/status"
                className="block p-3 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors"
              >
                <h3 className="font-medium text-gray-900">Purchase Order Status Report</h3>
                <p className="text-sm text-gray-500">Track the status and progress of all purchase orders</p>
              </Link>
              <Link
                href="/admin/reports/purchase-orders/timeline"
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
                href="/admin/reports/dispatches"
                className="block p-3 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors"
              >
                <h3 className="font-medium text-gray-900">Material Dispatch Report</h3>
                <p className="text-sm text-gray-500">Track all material dispatches and their status</p>
              </Link>
              <Link
                href="/admin/reports/receipts"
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
                href="/admin/reports/payments"
                className="block p-3 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors"
              >
                <h3 className="font-medium text-gray-900">Payment Status Report</h3>
                <p className="text-sm text-gray-500">Track payment status and pending payments</p>
              </Link>
              <Link
                href="/admin/reports/payment-vs-dispatch"
                className="block p-3 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors"
              >
                <h3 className="font-medium text-gray-900">Payment vs Dispatch Analysis</h3>
                <p className="text-sm text-gray-500">Compare payments against material dispatches</p>
              </Link>
              <Link
                href="/admin/reports/payment-vs-receipt"
                className="block p-3 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors"
              >
                <h3 className="font-medium text-gray-900">Payment vs Receipt Analysis</h3>
                <p className="text-sm text-gray-500">Analyze payments against material receipts</p>
              </Link>
            </div>
          </div>
        </div>

        {/* Supplier Reports */}
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Supplier Reports</h2>
            <div className="space-y-4">
              <Link
                href="/admin/reports/suppliers/performance"
                className="block p-3 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors"
              >
                <h3 className="font-medium text-gray-900">Supplier Performance Report</h3>
                <p className="text-sm text-gray-500">Evaluate supplier performance and delivery metrics</p>
              </Link>
              <Link
                href="/admin/reports/suppliers/activity"
                className="block p-3 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors"
              >
                <h3 className="font-medium text-gray-900">Supplier Activity Report</h3>
                <p className="text-sm text-gray-500">Monitor supplier activity and engagement</p>
              </Link>
            </div>
          </div>
        </div>

        {/* System Reports */}
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <h2 className="text-lg font-medium text-gray-900 mb-4">System Reports</h2>
            <div className="space-y-4">
              <Link
                href="/admin/reports/system/activity"
                className="block p-3 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors"
              >
                <h3 className="font-medium text-gray-900">System Activity Log</h3>
                <p className="text-sm text-gray-500">View system activity and user actions</p>
              </Link>
              <Link
                href="/admin/reports/system/audit"
                className="block p-3 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors"
              >
                <h3 className="font-medium text-gray-900">Audit Trail Report</h3>
                <p className="text-sm text-gray-500">Track changes and modifications in the system</p>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
} 