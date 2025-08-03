'use client'

import { useState } from 'react'
import { format, addDays } from 'date-fns'
import { BellIcon, EnvelopeIcon, PhoneIcon } from '@heroicons/react/24/outline'

interface Payment {
  _id: string
  purchaseOrderId: {
    poNo: string
    customPoNo?: string
  }
  vendorId: {
    name: string
    email?: string
    phone?: string
  }
  amount: number
  paymentDate: string
  status: 'pending' | 'partial' | 'paid'
  dueDate?: string
}

interface PaymentReminderProps {
  payment: Payment
  onSendReminder: (type: 'email' | 'sms', payment: Payment) => Promise<void>
  className?: string
}

export default function PaymentReminder({ payment, onSendReminder, className = '' }: PaymentReminderProps) {
  const [isSending, setIsSending] = useState<'email' | 'sms' | null>(null)
  const [reminderDate, setReminderDate] = useState<string>(
    payment.dueDate || format(addDays(new Date(), 7), 'yyyy-MM-dd')
  )

  const handleSendReminder = async (type: 'email' | 'sms') => {
    if (!payment.vendorId.email && type === 'email') {
      alert('Vendor email is not available')
      return
    }
    if (!payment.vendorId.phone && type === 'sms') {
      alert('Vendor phone number is not available')
      return
    }

    try {
      setIsSending(type)
      await onSendReminder(type, payment)
    } catch (error) {
      console.error('Error sending reminder:', error)
      alert('Failed to send reminder')
    } finally {
      setIsSending(null)
    }
  }

  return (
    <div className={`rounded-lg bg-white p-6 shadow-sm ${className}`}>
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-gray-900">Payment Reminder</h3>
        <span className="text-sm text-gray-500">
          Due Date: {format(new Date(reminderDate), 'dd MMM yyyy')}
        </span>
      </div>

      <div className="mt-4 space-y-4">
        <div className="rounded-md bg-gray-50 p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <BellIcon className="h-5 w-5 text-gray-400" aria-hidden="true" />
            </div>
            <div className="ml-3">
              <h4 className="text-sm font-medium text-gray-900">Payment Details</h4>
              <div className="mt-2 text-sm text-gray-500">
                <p>PO Number: {payment.purchaseOrderId.customPoNo || payment.purchaseOrderId.poNo}</p>
                <p>Vendor: {payment.vendorId.name}</p>
                <p>Amount: ₹{payment.amount.toLocaleString()}</p>
                <p>Status: {payment.status}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label htmlFor="reminderDate" className="block text-sm font-medium text-gray-700">
              Reminder Date
            </label>
            <input
              type="date"
              id="reminderDate"
              value={reminderDate}
              onChange={(e) => setReminderDate(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
            />
          </div>

          <div className="flex space-x-3">
            <button
              type="button"
              onClick={() => handleSendReminder('email')}
              disabled={isSending === 'email' || !payment.vendorId.email}
              className="inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <EnvelopeIcon className="-ml-1 mr-2 h-5 w-5 text-gray-400" aria-hidden="true" />
              {isSending === 'email' ? 'Sending...' : 'Send Email'}
            </button>

            <button
              type="button"
              onClick={() => handleSendReminder('sms')}
              disabled={isSending === 'sms' || !payment.vendorId.phone}
              className="inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <PhoneIcon className="-ml-1 mr-2 h-5 w-5 text-gray-400" aria-hidden="true" />
              {isSending === 'sms' ? 'Sending...' : 'Send SMS'}
            </button>
          </div>
        </div>

        {(!payment.vendorId.email || !payment.vendorId.phone) && (
          <div className="rounded-md bg-yellow-50 p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <BellIcon className="h-5 w-5 text-yellow-400" aria-hidden="true" />
              </div>
              <div className="ml-3">
                <h4 className="text-sm font-medium text-yellow-800">Missing Contact Information</h4>
                <div className="mt-2 text-sm text-yellow-700">
                  {!payment.vendorId.email && <p>Vendor email is not available</p>}
                  {!payment.vendorId.phone && <p>Vendor phone number is not available</p>}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
} 