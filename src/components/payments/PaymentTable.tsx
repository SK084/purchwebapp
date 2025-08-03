'use client'

import { useState } from 'react'
import { format } from 'date-fns'
import PaymentStatusBadge from './PaymentStatusBadge'
import PaymentTypeBadge from './PaymentTypeBadge'
import PaymentMethodBadge from './PaymentMethodBadge'

interface Payment {
  _id: string
  purchaseOrderId: {
    poNo: string
    customPoNo?: string
  }
  vendorId: {
    name: string
  }
  paymentType: 'advance' | 'partial' | 'final'
  amount: number
  balanceAmount?: number
  paymentDate: string
  status: 'pending' | 'partial' | 'paid'
  paymentMethod?: string
  referenceNumber?: string
  remarks?: string
}

interface PaymentTableProps {
  payments: Payment[]
  onPaymentClick?: (payment: Payment) => void
  selectedPayments?: Payment[]
  onPaymentSelect?: (payment: Payment) => void
  className?: string
}

export default function PaymentTable({
  payments,
  onPaymentClick,
  selectedPayments = [],
  onPaymentSelect,
  className = '',
}: PaymentTableProps) {
  const [sortField, setSortField] = useState<keyof Payment>('paymentDate')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc')

  const handleSort = (field: keyof Payment) => {
    if (field === sortField) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
  }

  const sortedPayments = [...payments].sort((a, b) => {
    const aValue = a[sortField]
    const bValue = b[sortField]
    const direction = sortDirection === 'asc' ? 1 : -1

    if (typeof aValue === 'string' && typeof bValue === 'string') {
      return direction * aValue.localeCompare(bValue)
    }
    if (typeof aValue === 'number' && typeof bValue === 'number') {
      return direction * (aValue - bValue)
    }
    return 0
  })

  return (
    <div className={`overflow-x-auto ${className}`}>
      <table className="min-w-full divide-y divide-gray-300">
        <thead>
          <tr>
            {onPaymentSelect && (
              <th scope="col" className="relative w-12 px-6 sm:w-16 sm:px-8">
                <input
                  type="checkbox"
                  className="absolute left-4 top-1/2 -mt-2 h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 sm:left-6"
                  checked={selectedPayments.length === payments.length}
                  onChange={(e) => {
                    if (e.target.checked) {
                      payments.forEach((payment) => onPaymentSelect(payment))
                    } else {
                      selectedPayments.forEach((payment) => onPaymentSelect(payment))
                    }
                  }}
                />
              </th>
            )}
            <th
              scope="col"
              className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 sm:pl-6 cursor-pointer"
              onClick={() => handleSort('paymentDate')}
            >
              Date
            </th>
            <th
              scope="col"
              className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 cursor-pointer"
              onClick={() => handleSort('purchaseOrderId')}
            >
              PO Number
            </th>
            <th
              scope="col"
              className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 cursor-pointer"
              onClick={() => handleSort('vendorId')}
            >
              Vendor
            </th>
            <th
              scope="col"
              className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 cursor-pointer"
              onClick={() => handleSort('amount')}
            >
              Amount
            </th>
            <th
              scope="col"
              className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 cursor-pointer"
              onClick={() => handleSort('paymentType')}
            >
              Type
            </th>
            <th
              scope="col"
              className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 cursor-pointer"
              onClick={() => handleSort('status')}
            >
              Status
            </th>
            <th
              scope="col"
              className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 cursor-pointer"
              onClick={() => handleSort('paymentMethod')}
            >
              Method
            </th>
            <th scope="col" className="relative py-3.5 pl-3 pr-4 sm:pr-6">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 bg-white">
          {sortedPayments.map((payment) => (
            <tr
              key={payment._id}
              className={onPaymentClick ? 'cursor-pointer hover:bg-gray-50' : ''}
              onClick={() => onPaymentClick?.(payment)}
            >
              {onPaymentSelect && (
                <td className="relative w-12 px-6 sm:w-16 sm:px-8">
                  <input
                    type="checkbox"
                    className="absolute left-4 top-1/2 -mt-2 h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 sm:left-6"
                    checked={selectedPayments.some((p) => p._id === payment._id)}
                    onChange={() => onPaymentSelect(payment)}
                    onClick={(e) => e.stopPropagation()}
                  />
                </td>
              )}
              <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm text-gray-900 sm:pl-6">
                {format(new Date(payment.paymentDate), 'dd MMM yyyy')}
              </td>
              <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                {payment.purchaseOrderId.customPoNo || payment.purchaseOrderId.poNo}
              </td>
              <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                {payment.vendorId.name}
              </td>
              <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                ₹{payment.amount.toLocaleString()}
              </td>
              <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                <PaymentTypeBadge type={payment.paymentType} />
              </td>
              <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                <PaymentStatusBadge status={payment.status} />
              </td>
              <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                {payment.paymentMethod && <PaymentMethodBadge method={payment.paymentMethod} />}
              </td>
              <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                <button
                  type="button"
                  className="text-indigo-600 hover:text-indigo-900"
                  onClick={(e) => {
                    e.stopPropagation()
                    onPaymentClick?.(payment)
                  }}
                >
                  View
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
} 