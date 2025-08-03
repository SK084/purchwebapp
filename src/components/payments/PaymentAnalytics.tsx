'use client'

import { useMemo } from 'react'
import { CurrencyRupeeIcon, ArrowTrendingUpIcon, ClockIcon, CheckCircleIcon } from '@heroicons/react/24/outline'

interface Payment {
  _id: string
  amount: number
  paymentType: 'advance' | 'partial' | 'final'
  status: 'pending' | 'partial' | 'paid'
  paymentDate: string
}

interface PaymentAnalyticsProps {
  payments: Payment[]
}

export default function PaymentAnalytics({ payments }: PaymentAnalyticsProps) {
  const stats = useMemo(() => {
    const today = new Date()
    const thirtyDaysAgo = new Date(today.setDate(today.getDate() - 30))
    
    return {
      totalAmount: payments.reduce((sum, payment) => sum + payment.amount, 0),
      pendingAmount: payments
        .filter(p => p.status === 'pending')
        .reduce((sum, payment) => sum + payment.amount, 0),
      last30DaysAmount: payments
        .filter(p => new Date(p.paymentDate) >= thirtyDaysAgo)
        .reduce((sum, payment) => sum + payment.amount, 0),
      completedPayments: payments.filter(p => p.status === 'paid').length
    }
  }, [payments])

  const cards = [
    {
      name: 'Total Payments',
      amount: stats.totalAmount,
      change: '+4.75%',
      changeType: 'positive',
      icon: CurrencyRupeeIcon
    },
    {
      name: 'Last 30 Days',
      amount: stats.last30DaysAmount,
      change: '+54.02%',
      changeType: 'positive',
      icon: ArrowTrendingUpIcon
    },
    {
      name: 'Pending Amount',
      amount: stats.pendingAmount,
      change: '-1.39%',
      changeType: 'negative',
      icon: ClockIcon
    },
    {
      name: 'Completed Payments',
      stat: stats.completedPayments,
      change: '+10.18%',
      changeType: 'positive',
      icon: CheckCircleIcon
    }
  ]

  return (
    <div>
      <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.name}
            className="relative overflow-hidden rounded-lg bg-white px-4 pt-5 pb-12 shadow sm:px-6 sm:pt-6"
          >
            <dt>
              <div className="absolute rounded-md bg-indigo-500 p-3">
                <card.icon className="h-6 w-6 text-white" aria-hidden="true" />
              </div>
              <p className="ml-16 truncate text-sm font-medium text-gray-500">{card.name}</p>
            </dt>
            <dd className="ml-16 flex items-baseline pb-6 sm:pb-7">
              <p className="text-2xl font-semibold text-gray-900">
                {typeof card.amount !== 'undefined' ? 
                  `₹${card.amount.toLocaleString()}` : 
                  card.stat}
              </p>
              <p
                className={`ml-2 flex items-baseline text-sm font-semibold ${
                  card.changeType === 'positive' ? 'text-green-600' : 'text-red-600'
                }`}
              >
                {card.change}
              </p>
              <div className="absolute inset-x-0 bottom-0 bg-gray-50 px-4 py-4 sm:px-6">
                <div className="text-sm">
                  <a href="#" className="font-medium text-indigo-600 hover:text-indigo-500">
                    View details
                  </a>
                </div>
              </div>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
} 