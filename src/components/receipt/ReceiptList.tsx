'use client'

import { useState } from "react"
import { format } from "date-fns"
import {
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  DocumentTextIcon,
} from "@heroicons/react/24/outline"
import { IReceipt } from "@/models/Receipt"
import DeleteConfirmationModal from "@/components/common/DeleteConfirmationModal"
import EmptyState from "@/components/common/EmptyState"
import LoadingSpinner from "@/components/common/LoadingSpinner"
import { IMaterialDispatch } from "@/types/material-dispatch"
import { IPurchaseOrder } from "@/types/purchase-order"

interface ReceiptListProps {
  receipts: IReceipt[]
  onView: (receipt: IReceipt) => void
  onEdit: (receipt: IReceipt) => void
  onDelete: (receipt: IReceipt) => Promise<void>
  onAdd?: () => void
  isLoading?: boolean
}

function isPurchaseOrder(value: any): value is IPurchaseOrder {
  return (
    typeof value === 'object' &&
    value !== null &&
    'poNo' in value &&
    'poDate' in value &&
    'vendor' in value
  )
}

function isMaterialDispatch(value: any): value is IMaterialDispatch {
  return (
    typeof value === 'object' &&
    value !== null &&
    'dispatchDate' in value &&
    'purchaseOrder' in value
  )
}

export function ReceiptList({
  receipts,
  onView,
  onEdit,
  onDelete,
  onAdd,
  isLoading = false,
}: ReceiptListProps) {
  const [receiptToDelete, setReceiptToDelete] = useState<IReceipt | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    if (!receiptToDelete) return
    setIsDeleting(true)
    try {
      await onDelete(receiptToDelete)
      setReceiptToDelete(null)
    } finally {
      setIsDeleting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (receipts.length === 0) {
    return (
      <div className="min-h-[400px] flex items-center justify-center bg-white px-4 sm:px-6 lg:px-8">
        <EmptyState
          title="No material receipts"
          description="Material receipts will appear here when created from dispatches."
          icon={DocumentTextIcon}
        />
      </div>
    )
  }

  return (
    <div className="overflow-x-auto shadow ring-1 ring-black ring-opacity-5 sm:rounded-lg">
      <table className="min-w-full divide-y divide-gray-300 text-xs">
        <thead className="bg-gray-50">
          <tr>
            <th className="py-2 pl-3 pr-2 text-left font-semibold text-gray-900 sm:pl-4">GRN Number</th>
            <th className="px-2 py-2 text-left font-semibold text-gray-900">PO Number</th>
            <th className="px-2 py-2 text-left font-semibold text-gray-900">Vendor</th>
            <th className="px-2 py-2 text-left font-semibold text-gray-900">Material</th>
            <th className="px-2 py-2 text-left font-semibold text-gray-900">Received By</th>
            <th className="px-2 py-2 text-left font-semibold text-gray-900">Received Date</th>
            <th className="px-2 py-2 text-left font-semibold text-gray-900">Payment Status</th>
            <th scope="col" className="px-2 py-2 text-center font-semibold text-gray-900 sm:pr-4">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 bg-white">
          {receipts.map((receipt) => {
            const dispatch = isMaterialDispatch(receipt.materialDispatch) ? receipt.materialDispatch : null
            const poDetails = dispatch && isPurchaseOrder(dispatch.purchaseOrder) ? dispatch.purchaseOrder : null
            const vendorName = poDetails?.vendor && 
              typeof poDetails.vendor === 'object' && 
              'vendorName' in poDetails.vendor ? 
              poDetails.vendor.vendorName : 'N/A'
            const materials = poDetails?.materials || []

            // Calculate payment status
            let paymentStatus = 'Pending'
            let statusColor = 'bg-gray-100 text-gray-800'
            
            if (poDetails) {
              const totalAmount = poDetails.amountWithGst || 0
              const totalPaid = poDetails.totalPaid || 0
              
              if (totalPaid >= totalAmount) {
                paymentStatus = 'Paid'
                statusColor = 'bg-green-100 text-green-800'
              } else if (totalPaid > 0) {
                paymentStatus = 'Partial'
                statusColor = 'bg-yellow-100 text-yellow-800'
              }
            }

            return (
              <tr key={receipt._id.toString()} className="hover:bg-gray-50 transition-colors">
                <td className="whitespace-nowrap py-2 pl-3 pr-2 font-medium text-gray-900 sm:pl-4 max-w-[120px] truncate">
                  {receipt.grnNumber}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-gray-500 max-w-[120px] truncate" title={poDetails?.poNo}>
                  {poDetails?.poNo || 'N/A'}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-gray-500 max-w-[120px] truncate" title={vendorName}>
                  {vendorName}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-gray-500 max-w-[120px] truncate" title={materials.map(m => m.name).join(', ')}>
                  {materials.length > 0 ? materials.map(m => m.name).join(', ') : 'N/A'}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-gray-500 max-w-[100px] truncate">
                  {receipt.receivedBy}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-gray-500 max-w-[90px] truncate">
                  {format(new Date(receipt.receivedDate), "dd/MM/yyyy")}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-gray-500">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusColor}`}>
                    {paymentStatus}
                  </span>
                </td>
                <td className="relative whitespace-nowrap py-2 pl-2 pr-2 text-right font-medium sm:pr-4 flex gap-1 justify-end">
                  <button
                    onClick={() => onView(receipt)}
                    className="text-blue-600 hover:text-blue-900"
                    title="View"
                  >
                    <EyeIcon className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => onEdit(receipt)}
                    className="text-yellow-600 hover:text-yellow-900"
                    title="Edit"
                  >
                    <PencilSquareIcon className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setReceiptToDelete(receipt)}
                    className="text-red-600 hover:text-red-900"
                    title="Delete"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <DeleteConfirmationModal
        isOpen={!!receiptToDelete}
        onClose={() => setReceiptToDelete(null)}
        onConfirm={handleDelete}
        isDeleting={isDeleting}
        title="Delete Material Receipt"
        message="Are you sure you want to delete this material receipt? This action cannot be undone."
      />
    </div>
  )
} 