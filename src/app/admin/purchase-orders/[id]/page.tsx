'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import PurchaseOrderTimeline from '@/components/PurchaseOrderTimeline'

interface StatusUpdateModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (status: string, comment: string) => void
  currentStatus: string
}

function StatusUpdateModal({
  isOpen,
  onClose,
  onSubmit,
  currentStatus,
}: StatusUpdateModalProps) {
  const [status, setStatus] = useState(currentStatus)
  const [comment, setComment] = useState('')

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center">
      <div className="bg-white p-6 rounded-lg max-w-md w-full">
        <h3 className="text-lg font-medium mb-4">Update Status</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              New Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
            >
              <option value="Draft">Draft</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Comment (Optional)
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
              rows={3}
            />
          </div>
          <div className="flex justify-end space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={() => onSubmit(status, comment)}
              className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-md hover:bg-primary-700"
            >
              Update
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function PurchaseOrderDetail({
  params,
}: {
  params: { id: string }
}) {
  const router = useRouter()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [purchaseOrder, setPurchaseOrder] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  const handleStatusUpdate = async (status: string, comment: string) => {
    try {
      const response = await fetch(`/api/purchase-orders/${params.id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status, comment }),
      })

      if (!response.ok) {
        throw new Error('Failed to update status')
      }

      // Refresh the page data
      router.refresh()
      setIsModalOpen(false)
    } catch (error) {
      console.error('Error updating status:', error)
      // Handle error (show toast notification, etc.)
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="space-y-6">
        {/* PO Details Section */}
        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold text-gray-900">
              Purchase Order Details
            </h2>
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-md hover:bg-primary-700"
            >
              Update Status
            </button>
          </div>
          {/* Add your PO details here */}
        </div>

        {/* Timeline Section */}
        <div className="bg-white shadow rounded-lg p-6">
          <PurchaseOrderTimeline purchaseOrderId={params.id} />
        </div>
      </div>

      <StatusUpdateModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleStatusUpdate}
        currentStatus={purchaseOrder?.status || 'Draft'}
      />
    </div>
  )
} 