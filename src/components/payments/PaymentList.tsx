'use client'

import { useState, FC } from 'react'
import { format } from 'date-fns'
import { useRouter } from 'next/navigation'
import { 
  PencilIcon, 
  TrashIcon, 
  CurrencyRupeeIcon,
  MagnifyingGlassIcon 
} from '@heroicons/react/24/outline'
import { Payment, PurchaseOrder, ProformaInvoice } from '@/types/payment'

interface Material {
  name: string
  description: string
  quantity: number
  unit: string
  baseAmount: number
  gstPercentage: number
  totalAmount: number
}

// Extend the PurchaseOrder interface to include materials
interface ExtendedPurchaseOrder extends Omit<PurchaseOrder, 'materials'> {
  materials?: Material[]
}

export interface PaymentListProps {
  payments: Array<Payment & { proformaInvoices?: ProformaInvoice[] }>
  loading: boolean
  onEdit: (po: ExtendedPurchaseOrder) => void
  onDelete: (po: ExtendedPurchaseOrder) => Promise<void>
}

interface PaymentTypeBadgeProps {
  type: 'advance' | 'balance' | 'partial' | 'final'
}

const PaymentList: FC<PaymentListProps> = ({
  payments,
  loading,
  onEdit,
  onDelete,
}) => {
  const router = useRouter()
  const [searchTerm, setSearchTerm] = useState('')
  const [view, setView] = useState<'advance' | 'balance'>('advance')

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
        <p className="mt-4 text-sm text-gray-500">Loading payments...</p>
      </div>
    )
  }

  if (!payments || payments.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-sm text-gray-500">No payments found</p>
      </div>
    )
  }

  const getFormattedAmount = (amount: number) => {
    try {
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0
      }).format(amount)
    } catch (error) {
      return '₹0'
    }
  }

  return (
    <div className="space-y-6">
      {/* Header and Search */}
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <div className="mt-3 sm:mt-0 sm:ml-4">
            <div className="flex rounded-md shadow-sm">
              <button
                onClick={() => setView('advance')}
                className={`px-4 py-2 text-sm font-medium ${
                  view === 'advance'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-50'
                } border rounded-l-md focus:outline-none focus:ring-2 focus:ring-indigo-500`}
              >
                Advance Pending
              </button>
              <button
                onClick={() => setView('balance')}
                className={`px-4 py-2 text-sm font-medium ${
                  view === 'balance'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-50'
                } border-t border-b border-r rounded-r-md focus:outline-none focus:ring-2 focus:ring-indigo-500`}
              >
                Balance Pending
              </button>
            </div>
          </div>
        </div>
        <div className="mt-4 sm:mt-0 sm:ml-16 sm:flex-none">
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" aria-hidden="true" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by vendor or PO number..."
              className="block w-full rounded-md border-gray-300 pl-10 focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
            />
          </div>
        </div>
      </div>

      {/* Payment List Table */}
      <div className="mt-8 flex flex-col">
        <div className="-mx-4 -my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
          <div className="inline-block min-w-full py-2 align-middle md:px-6 lg:px-8">
            <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
              <table className="min-w-full divide-y divide-gray-300">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Vendor</th>
                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">PO Number</th>
                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Date</th>
                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Total Base Amount</th>
                    {view === 'advance' ? (
                      <>
                        <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Advance %</th>
                        <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Advance Amount</th>
                        <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Advance Paid</th>
                        <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Advance Pending</th>
                      </>
                    ) : (
                      <>
                        <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Invoice Amount</th>
                        <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Balance Due</th>
                        <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Status</th>
                      </>
                    )}
                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {payments.map((payment) => {
                    try {
                      const po = payment.purchaseOrderId as ExtendedPurchaseOrder
                      if (!po) {
                        console.error('Purchase order not found for payment:', payment._id)
                        return null
                      }

                      const invoices = payment.proformaInvoices || []
                      // Use pre-calculated values from API
                      const totalBaseAmount = po.totalBaseAmount || 0
                      const advanceAmount = po.advanceAmount || 0
                      const advancePaid = po.advancePaid || 0
                      const advancePending = po.advancePending || 0
                      const totalPaid = po.totalPaid || 0
                      const balancePending = (po.amountWithGst || 0) - totalPaid

                      // Debug log
                      console.log('Rendering payment:', {
                        payment,
                        po,
                        vendorName: po.vendor?.vendorName || po.vendor?.name,
                        totalBaseAmount,
                        advanceAmount,
                        advancePaid,
                        advancePending
                      })

                      return (
                        <tr key={payment._id}>
                          <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-900">
                            {po.vendor?.vendorName || po.vendor?.name || 'Unknown Vendor'}
                          </td>
                          <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-900">
                            {po.customPoNo || po.poNo || 'N/A'}
                          </td>
                          <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-900">
                            {po.poDate ? format(new Date(po.poDate), 'dd/MM/yyyy') : 'N/A'}
                          </td>
                          <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-900">
                            <div>
                              <div>{getFormattedAmount(totalBaseAmount)}</div>
                              <div className="text-xs text-gray-500">
                                With GST: {getFormattedAmount(po.amountWithGst || 0)}
                              </div>
                            </div>
                          </td>
                          {view === 'advance' ? (
                            <>
                              <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-900">
                                {po.advancePercentage || 0}%
                              </td>
                              <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-900">
                                {getFormattedAmount(advanceAmount)}
                              </td>
                              <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-900">
                                {getFormattedAmount(advancePaid)}
                              </td>
                              <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-900">
                                <div className={`${advancePending > 0 ? 'text-red-600' : 'text-green-600'}`}>
                                  {getFormattedAmount(advancePending)}
                                </div>
                              </td>
                            </>
                          ) : (
                            <>
                              <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-900">
                                {invoices.length > 0 ? 
                                  getFormattedAmount(invoices.reduce((sum, inv) => sum + (inv.amount || 0), 0)) :
                                  '-'}
                              </td>
                              <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-900">
                                {getFormattedAmount(balancePending)}
                              </td>
                              <td className="whitespace-nowrap px-3 py-4 text-sm">
                                <span className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${
                                  po.materialDispatchStatus === 'complete' ? 'bg-green-100 text-green-800' :
                                  po.materialDispatchStatus === 'partial' ? 'bg-yellow-100 text-yellow-800' :
                                  'bg-gray-100 text-gray-800'
                                }`}>
                                  {po.materialDispatchStatus || 'pending'}
                                </span>
                              </td>
                            </>
                          )}
                          <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-900">
                            <div className="flex items-center space-x-3">
                              {view === 'advance' ? (
                                <button
                                  onClick={() => onEdit(po)}
                                  className="inline-flex items-center rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500"
                                >
                                  <PencilIcon className="-ml-0.5 mr-1.5 h-4 w-4" />
                                  Edit
                                </button>
                              ) : (
                                <div className="flex items-center space-x-2">
                                  <button
                                    onClick={() => onDelete(po)}
                                    className="inline-flex items-center rounded-md bg-red-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-red-500"
                                  >
                                    <TrashIcon className="-ml-0.5 mr-1.5 h-4 w-4" />
                                    Delete
                                  </button>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    } catch (error) {
                      console.error('Error rendering payment row:', error)
                      return null
                    }
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PaymentList 