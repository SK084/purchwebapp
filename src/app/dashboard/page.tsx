'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import {
  HomeIcon,
  ShoppingCartIcon,
  UserGroupIcon,
  CurrencyDollarIcon,
  ClipboardListIcon,
  ReceiptRefundIcon,
  BanknotesIcon,
  ArrowDownTrayIcon,
  DocumentChartBarIcon,
  ChartBarIcon,
  TruckIcon,
  DocumentTextIcon,
  ClockIcon,
  CheckCircleIcon,
  XMarkIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline'
import LoadingSpinner from '@/components/common/LoadingSpinner'
import ActivePOsReport from '@/components/reports/ActivePOsReport'
import { toast } from 'react-hot-toast'

interface DashboardStats {
  totalPurchaseOrders: number
  activePOs: number
  activeSuppliers: number
  pendingDispatches: number
  pendingReceipts: number
  totalPayments: string
}

interface ActivityItem {
  type: 'purchase_order' | 'dispatch' | 'receipt' | 'payment'
  title: string
  description: string
  date: string
  status: string
}

interface DashboardData {
  stats: DashboardStats
  recentActivity: ActivityItem[]
}

export default function DashboardPage() {
  return (
    <div className="py-6">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
      </div>
    </div>
  )
} 