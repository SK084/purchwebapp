'use client'

import { format } from 'date-fns'
import PaymentStatusBadge from './PaymentStatusBadge'
import { FC } from 'react'

interface Payment {
  _id: string
  purchaseOrderId: {
    _id: string
    poNo: string
    customPoNo?: string
  }
  vendorId: {
    _id: string
    name: string
  }
  paymentType: 'advance' | 'partial' | 'final'
  amount: number
  balanceAmount: number
  paymentDate: string
  status: 'pending' | 'partial' | 'paid'
  paymentMethod?: string
  referenceNumber?: string
  remarks?: string
}

export interface PaymentDetailsCardProps {
  title: string
  value: number
  type: 'count' | 'currency'
  trend?: 'success' | 'warning' | 'danger'
}

const PaymentDetailsCard: FC<PaymentDetailsCardProps> = ({ title, value, type, trend }) => {
  const formatValue = () => {
    if (type === 'currency') {
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0
      }).format(value)
    }
    return value.toLocaleString()
  }

  const getTrendColor = () => {
    switch (trend) {
      case 'success':
        return 'text-green-600'
      case 'warning':
        return 'text-yellow-600'
      case 'danger':
        return 'text-red-600'
      default:
        return 'text-gray-900'
    }
  }

  return (
    <div className="bg-white overflow-hidden shadow rounded-lg">
      <div className="p-5">
        <div className="flex items-center">
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-500 truncate">
              {title}
            </p>
            <p className={`mt-1 text-3xl font-semibold ${getTrendColor()}`}>
              {formatValue()}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PaymentDetailsCard 