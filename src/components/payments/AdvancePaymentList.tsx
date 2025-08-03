'use client'

import { useState } from 'react'
import { format } from 'date-fns'
import {
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  CurrencyDollarIcon,
  MagnifyingGlassIcon,
} from '@heroicons/react/24/outline'
import { IAdvancePayment } from '@/models/AdvancePayment'
import { PurchaseOrder } from '@/models/PurchaseOrder'
import { ISupplier } from '@/models/Supplier'
import DeleteConfirmationModal from '@/components/common/DeleteConfirmationModal'
import EmptyState from '@/components/common/EmptyState'
import LoadingSpinner from '@/components/common/LoadingSpinner'
import { toast } from 'react-hot-toast'

// Define the PurchaseOrder type
type PurchaseOrderType = {
  _id: string
  poNo: string
  customPoNo?: string
  poDate: string
  vendor: ISupplier
  amountWithGst: number
  advanceAmount: number
  advancePercentage: number
  status: string
  advancePaid?: number
}

// Extend PurchaseOrder to ensure vendor is populated
interface PopulatedPurchaseOrder extends Omit<PurchaseOrderType, 'vendor'> {
  vendor: ISupplier
}

// Extend IAdvancePayment to ensure purchaseOrder is populated
interface PopulatedAdvancePayment extends Omit<IAdvancePayment, 'purchaseOrder'> {
  purchaseOrder: PopulatedPurchaseOrder
}

interface AdvancePaymentListProps {
  payments: PopulatedAdvancePayment[]
  onView: (payment: PopulatedAdvancePayment) => void
  onEdit: (payment: PopulatedAdvancePayment) => void
  onDelete: (payment: PopulatedAdvancePayment) => Promise<void>
  onAdd?: () => void
  onPayAdvance?: (payment: PopulatedAdvancePayment) => Promise<void>
  isLoading?: boolean
}

export default function AdvancePaymentList({
  payments,
  onView,
  onEdit,
  onDelete,
  onAdd,
  onPayAdvance,
  isLoading = false,
}: AdvancePaymentListProps) {
  const [paymentToDelete, setPaymentToDelete] = useState<PopulatedAdvancePayment | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [searchType, setSearchType] = useState<'vendor' | 'po' | 'amount'>('vendor')
  const [isProcessingPayment, setIsProcessingPayment] = useState(false)

  const handleView = (payment: PopulatedAdvancePayment) => {
    if (onView) {
      onView(payment)
    }
  }

  const handleEdit = (payment: PopulatedAdvancePayment) => {
    if (onEdit) {
      onEdit(payment)
    }
  }

  const handleDelete = async (payment: PopulatedAdvancePayment) => {
    if (onDelete) {
      setIsDeleting(true)
      try {
        await onDelete(payment)
      } catch (error) {
        console.error('Error deleting payment:', error)
      } finally {
        setIsDeleting(false)
      }
    }
  }

  const handlePayAdvance = async (payment: PopulatedAdvancePayment) => {
    if (!onPayAdvance) {
      toast.error('Payment functionality not available')
      return
    }

    try {
      setIsProcessingPayment(true)
      await onPayAdvance(payment)
      toast.success('Advance payment processed successfully')
    } catch (error) {
      console.error('Error processing payment:', error)
      toast.error('Failed to process payment')
    } finally {
      setIsProcessingPayment(false)
    }
  }

  const filteredPayments = payments.filter((payment) => {
    if (!searchTerm.trim()) return true
    
    const searchLower = searchTerm.trim().toLowerCase()
    const po = payment.purchaseOrder
    
    try {
      switch (searchType) {
        case 'vendor':
          const vendorName = po.vendor?.vendorName || ''
          return vendorName.toLowerCase().includes(searchLower)
        
        case 'po':
          const poNo = po.poNo || ''
          const customPoNo = po.customPoNo || ''
          const poDate = po.poDate ? format(new Date(po.poDate), 'dd/MM/yyyy') : ''
          
          return (
            poNo.toLowerCase().includes(searchLower) ||
            customPoNo.toLowerCase().includes(searchLower) ||
            poDate.includes(searchLower)
          )
        
        case 'amount':
          const amount = payment.advancePaidAmount.toString()
          return amount.includes(searchLower)
        
        default:
          return true
      }
    } catch (error) {
      console.error('Error in search filter:', error)
      return true
    }
  })

  if (isLoading) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (payments.length === 0) {
    return (
      <div className="min-h-[400px] flex items-center justify-center bg-white px-4 sm:px-6 lg:px-8">
        <EmptyState
          title="No advance payments"
          description="Get started by creating a new advance payment."
          icon={CurrencyDollarIcon}
          action={
            onAdd
              ? {
                  label: 'New Advance Payment',
                  onClick: onAdd,
                }
              : undefined
          }
        />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Search and Filter Section */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 gap-4">
          <div className="relative flex-1">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              placeholder={`Search by ${searchType}...`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="block w-full rounded-md border border-gray-300 pl-10 pr-3 py-2 focus:border-primary-500 focus:ring-primary-500"
            />
          </div>
          <select
            value={searchType}
            onChange={(e) => {
              setSearchType(e.target.value as 'vendor' | 'po' | 'amount')
              setSearchTerm('') // Clear search when changing type
            }}
            className="rounded-md border border-gray-300 px-3 py-2 focus:border-primary-500 focus:ring-primary-500"
          >
            <option value="vendor">Vendor</option>
            <option value="po">PO Number/Date</option>
            <option value="amount">Advance Amount</option>
          </select>
        </div>
      </div>

      {/* Search Results Info */}
      {searchTerm && (
        <div className="text-sm text-gray-500">
          Showing {filteredPayments.length} of {payments.length} payments
          {filteredPayments.length === 0 && (
            <span className="ml-2 text-red-500">No matching results found</span>
          )}
        </div>
      )}

      {/* Payments Table */}
      <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 sm:rounded-lg">
        <table className="min-w-full divide-y divide-gray-300">
          <thead className="bg-gray-50">
            <tr>
              <th className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 sm:pl-6">
                PO Number
              </th>
              <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                Custom PO
              </th>
              <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                PO Date
              </th>
              <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                Vendor
              </th>
              <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                Amount Paid
              </th>
              <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                Payment Date
              </th>
              <th className="relative py-3.5 pl-3 pr-4 sm:pr-6">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {filteredPayments.map((payment) => {
              const po = payment.purchaseOrder
              const remainingAdvance = po.advanceAmount - (po.advancePaid || 0)
              const canPayAdvance = remainingAdvance > 0

              return (
                <tr key={payment._id?.toString()} className="hover:bg-gray-50">
                  <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-6">
                    {po.poNo || '-'}
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                    {po.customPoNo || '-'}
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                    {po.poDate ? format(new Date(po.poDate), 'dd/MM/yyyy') : '-'}
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                    {po.vendor?.vendorName || '-'}
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                    ₹{payment.advancePaidAmount.toFixed(2)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                    {format(new Date(payment.paymentDate), 'dd/MM/yyyy')}
                  </td>
                  <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                    <div className="flex justify-end gap-2">
                      {canPayAdvance && (
                        <button
                          type="button"
                          onClick={() => handlePayAdvance(payment)}
                          disabled={isProcessingPayment}
                          className="inline-flex items-center rounded-md bg-white p-1.5 text-gray-400 hover:bg-gray-100 hover:text-green-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Pay Advance"
                        >
                          <CurrencyDollarIcon className="h-5 w-5" aria-hidden="true" />
                          <span className="sr-only">Pay Advance</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleView(payment)}
                        className="inline-flex items-center rounded-md bg-white p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
                        title="View Details"
                      >
                        <EyeIcon className="h-5 w-5" aria-hidden="true" />
                        <span className="sr-only">View</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEdit(payment)}
                        className="inline-flex items-center rounded-md bg-white p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
                        title="Edit Payment"
                      >
                        <PencilSquareIcon className="h-5 w-5" aria-hidden="true" />
                        <span className="sr-only">Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentToDelete(payment)}
                        className="inline-flex items-center rounded-md bg-white p-1.5 text-gray-400 hover:bg-gray-100 hover:text-red-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                        title="Delete Payment"
                      >
                        <TrashIcon className="h-5 w-5" aria-hidden="true" />
                        <span className="sr-only">Delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <DeleteConfirmationModal
        isOpen={!!paymentToDelete}
        onClose={() => setPaymentToDelete(null)}
        onConfirm={() => paymentToDelete && handleDelete(paymentToDelete)}
        isDeleting={isDeleting}
        title="Delete Advance Payment"
        message="Are you sure you want to delete this advance payment? This action cannot be undone."
      />
    </div>
  )
} 