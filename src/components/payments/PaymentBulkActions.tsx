'use client'

import { useState } from 'react'

interface Payment {
  _id: string
  status: 'pending' | 'partial' | 'paid'
}

interface PaymentBulkActionsProps {
  selectedPayments: Payment[]
  onBulkStatusChange: (paymentIds: string[], status: 'pending' | 'partial' | 'paid') => void
  onBulkDelete: (paymentIds: string[]) => void
  className?: string
}

export default function PaymentBulkActions({
  selectedPayments,
  onBulkStatusChange,
  onBulkDelete,
  className = '',
}: PaymentBulkActionsProps) {
  const [isOpen, setIsOpen] = useState(false)

  const handleStatusChange = (status: 'pending' | 'partial' | 'paid') => {
    const paymentIds = selectedPayments.map((payment) => payment._id)
    onBulkStatusChange(paymentIds, status)
    setIsOpen(false)
  }

  const handleBulkDelete = () => {
    const paymentIds = selectedPayments.map((payment) => payment._id)
    onBulkDelete(paymentIds)
    setIsOpen(false)
  }

  if (selectedPayments.length === 0) {
    return null
  }

  return (
    <div className={`flex items-center space-x-4 ${className}`}>
      <span className="text-sm text-gray-500">
        {selectedPayments.length} payment{selectedPayments.length !== 1 ? 's' : ''} selected
      </span>
      <div className="relative">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        >
          Bulk Actions
          <svg
            className="ml-2 -mr-0.5 h-4 w-4"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        </button>
        {isOpen && (
          <div className="absolute z-10 mt-2 w-48 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5">
            <div className="py-1" role="menu" aria-orientation="vertical">
              <button
                onClick={() => handleStatusChange('pending')}
                className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                role="menuitem"
              >
                Mark as Pending
              </button>
              <button
                onClick={() => handleStatusChange('partial')}
                className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                role="menuitem"
              >
                Mark as Partial
              </button>
              <button
                onClick={() => handleStatusChange('paid')}
                className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                role="menuitem"
              >
                Mark as Paid
              </button>
              <div className="border-t border-gray-100"></div>
              <button
                onClick={handleBulkDelete}
                className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                role="menuitem"
              >
                Delete Selected
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
} 