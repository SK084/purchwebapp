'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import PaymentStatusBadge from '@/components/payments/PaymentStatusBadge'
import PaymentTypeBadge from '@/components/payments/PaymentTypeBadge'
import PaymentMethodBadge from '@/components/payments/PaymentMethodBadge'
import PaymentTimeline from '@/components/payments/PaymentTimeline'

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

interface TimelineEvent {
  id: string
  type: 'status_change' | 'payment' | 'comment' | 'reminder'
  title: string
  description?: string
  date: string
  user?: {
    name: string
    email: string
  }
  amount?: number
  status?: 'pending' | 'partial' | 'paid'
}

export default function PaymentDetails({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [payment, setPayment] = useState<Payment | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchPayment()
  }, [params.id])

  const fetchPayment = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/payments/${params.id}`)
      if (!response.ok) {
        throw new Error('Failed to fetch payment')
      }
      const data = await response.json()
      setPayment(data)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this payment?')) {
      return
    }

    try {
      const response = await fetch(`/api/payments/${params.id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to delete payment')
      }

      router.push('/payments')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete payment')
    }
  }

  const createTimelineEvents = (payment: Payment): TimelineEvent[] => {
    const events: TimelineEvent[] = [
      {
        id: payment._id,
        type: 'payment',
        title: `${payment.paymentType.charAt(0).toUpperCase() + payment.paymentType.slice(1)} Payment Created`,
        date: payment.paymentDate,
        amount: payment.amount,
        status: payment.status,
        user: {
          name: 'System',
          email: 'system@example.com'
        }
      }
    ]

    if (payment.remarks) {
      events.push({
        id: `${payment._id}-remarks`,
        type: 'comment',
        title: 'Remarks Added',
        description: payment.remarks,
        date: payment.paymentDate,
        user: {
          name: 'System',
          email: 'system@example.com'
        }
      })
    }

    return events
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-sm text-gray-500">Loading payment details...</p>
        </div>
      </div>
    )
  }

  if (error || !payment) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="rounded-md bg-red-50 p-4">
          <div className="flex">
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Error</h3>
              <div className="mt-2 text-sm text-red-700">{error || 'Payment not found'}</div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="sm:flex sm:items-center sm:justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Payment Details</h1>
          <p className="mt-2 text-sm text-gray-700">
            View and manage payment information
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex space-x-3">
          <button
            type="button"
            onClick={() => router.push(`/payments/${params.id}/edit`)}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            Edit Payment
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
          >
            Delete Payment
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="bg-white shadow rounded-lg overflow-hidden">
            <div className="px-4 py-5 sm:p-6">
              <div className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2">
                <div>
                  <h3 className="text-lg font-medium text-gray-900">Payment Information</h3>
                  <dl className="mt-4 space-y-4">
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Payment ID</dt>
                      <dd className="mt-1 text-sm text-gray-900">{payment._id}</dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Payment Type</dt>
                      <dd className="mt-1">
                        <PaymentTypeBadge type={payment.paymentType} />
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Status</dt>
                      <dd className="mt-1">
                        <PaymentStatusBadge status={payment.status} />
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Amount</dt>
                      <dd className="mt-1 text-sm text-gray-900">
                        ₹{payment.amount.toLocaleString()}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Balance Amount</dt>
                      <dd className="mt-1 text-sm text-gray-900">
                        ₹{payment.balanceAmount.toLocaleString()}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Payment Date</dt>
                      <dd className="mt-1 text-sm text-gray-900">
                        {format(new Date(payment.paymentDate), 'MMM d, yyyy')}
                      </dd>
                    </div>
                    {payment.paymentMethod && (
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Payment Method</dt>
                        <dd className="mt-1">
                          <PaymentMethodBadge method={payment.paymentMethod} />
                        </dd>
                      </div>
                    )}
                    {payment.referenceNumber && (
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Reference Number</dt>
                        <dd className="mt-1 text-sm text-gray-900">{payment.referenceNumber}</dd>
                      </div>
                    )}
                  </dl>
                </div>

                <div>
                  <h3 className="text-lg font-medium text-gray-900">Related Information</h3>
                  <dl className="mt-4 space-y-4">
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Purchase Order</dt>
                      <dd className="mt-1 text-sm text-gray-900">
                        {payment.purchaseOrderId.customPoNo || payment.purchaseOrderId.poNo}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Vendor</dt>
                      <dd className="mt-1 text-sm text-gray-900">{payment.vendorId.name}</dd>
                    </div>
                    {payment.remarks && (
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Remarks</dt>
                        <dd className="mt-1 text-sm text-gray-900">{payment.remarks}</dd>
                      </div>
                    )}
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div>
          <div className="bg-white shadow rounded-lg overflow-hidden">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Payment History</h3>
              <PaymentTimeline events={createTimelineEvents(payment)} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
} 