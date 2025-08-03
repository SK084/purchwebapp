'use client'

import { ArrowUpIcon, ArrowDownIcon } from '@heroicons/react/24/outline'

interface PaymentStatsProps {
  totalAmount: number
  totalPayments: number
  averageAmount: number
  pendingAmount: number
  paidAmount: number
  partialAmount: number
  previousPeriodTotal?: number
  className?: string
}

export default function PaymentStats({
  totalAmount,
  totalPayments,
  averageAmount,
  pendingAmount,
  paidAmount,
  partialAmount,
  previousPeriodTotal,
  className = '',
}: PaymentStatsProps) {
  const calculateGrowth = () => {
    if (!previousPeriodTotal) return null
    const growth = ((totalAmount - previousPeriodTotal) / previousPeriodTotal) * 100
    return {
      value: Math.abs(growth).toFixed(1),
      isPositive: growth >= 0,
    }
  }

  const growth = calculateGrowth()

  return (
    <div className={`grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 ${className}`}>
      {/* Total Amount */}
      <div className="bg-white overflow-hidden shadow rounded-lg">
        <div className="p-5">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg
                className="h-6 w-6 text-gray-400"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Total Amount</dt>
                <dd className="flex items-baseline">
                  <div className="text-2xl font-semibold text-gray-900">
                    ₹{totalAmount.toLocaleString()}
                  </div>
                  {growth && (
                    <div
                      className={`ml-2 flex items-baseline text-sm font-semibold ${
                        growth.isPositive ? 'text-green-600' : 'text-red-600'
                      }`}
                    >
                      {growth.isPositive ? (
                        <ArrowUpIcon className="h-4 w-4 flex-shrink-0 self-center" />
                      ) : (
                        <ArrowDownIcon className="h-4 w-4 flex-shrink-0 self-center" />
                      )}
                      <span className="ml-1">{growth.value}%</span>
                    </div>
                  )}
                </dd>
              </dl>
            </div>
          </div>
        </div>
      </div>

      {/* Total Payments */}
      <div className="bg-white overflow-hidden shadow rounded-lg">
        <div className="p-5">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg
                className="h-6 w-6 text-gray-400"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Total Payments</dt>
                <dd className="text-2xl font-semibold text-gray-900">{totalPayments}</dd>
              </dl>
            </div>
          </div>
        </div>
      </div>

      {/* Average Amount */}
      <div className="bg-white overflow-hidden shadow rounded-lg">
        <div className="p-5">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg
                className="h-6 w-6 text-gray-400"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Average Amount</dt>
                <dd className="text-2xl font-semibold text-gray-900">
                  ₹{averageAmount.toLocaleString()}
                </dd>
              </dl>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Status Distribution */}
      <div className="bg-white overflow-hidden shadow rounded-lg">
        <div className="p-5">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg
                className="h-6 w-6 text-gray-400"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Payment Status</dt>
                <dd className="mt-1">
                  <div className="text-sm text-gray-900">
                    <div className="flex justify-between">
                      <span>Paid:</span>
                      <span>₹{paidAmount.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Partial:</span>
                      <span>₹{partialAmount.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Pending:</span>
                      <span>₹{pendingAmount.toLocaleString()}</span>
                    </div>
                  </div>
                </dd>
              </dl>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
} 