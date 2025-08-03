'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'

type PurchaseOrderStatus = 'Draft' | 'Pending' | 'Approved' | 'Rejected' | 'Completed'

interface PurchaseOrder {
  _id: string
  poNo: string
  status: PurchaseOrderStatus
  vendor: {
    _id: string
    vendorName: string
  }
}

interface Props {
  selectedPOs: PurchaseOrder[]
  onClose: () => void
  onSuccess: () => void
}

interface BatchUpdateResponse {
  message: string
  results: {
    successful: string[]
    failed: Array<{ id: string; error: string }>
  }
}

export default function BatchStatusUpdate({ selectedPOs, onClose, onSuccess }: Props) {
  const router = useRouter()
  const [status, setStatus] = useState<PurchaseOrderStatus | ''>('')
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!status) return

    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/purchase-orders/batch-status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          updates: selectedPOs.map((po) => ({
            id: po._id,
            status,
          })),
          comment,
        }),
      })

      const data: BatchUpdateResponse = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update statuses')
      }

      const { successful, failed } = data.results
      if (failed.length > 0) {
        const failedMessages = failed.map(f => `${f.id}: ${f.error}`).join(', ')
        setError(`${successful.length} updates successful, ${failed.length} failed. Failed updates: ${failedMessages}`)
      } else {
        router.refresh()
        onSuccess()
        onClose()
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const statusOptions: PurchaseOrderStatus[] = [
    'Draft',
    'Pending',
    'Approved',
    'Rejected',
    'Completed'
  ]

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-lg max-w-lg w-full">
        <div className="mb-4">
          <h2 className="text-lg font-medium">Update Multiple Purchase Orders</h2>
          <p className="text-sm text-gray-500">
            Updating status for {selectedPOs.length} purchase orders
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="status" className="block text-sm font-medium text-gray-700">
              New Status
            </label>
            <select
              id="status"
              value={status}
              onChange={(e) => setStatus(e.target.value as PurchaseOrderStatus)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
              required
            >
              <option value="">Select status</option>
              {statusOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="comment" className="block text-sm font-medium text-gray-700">
              Comment (Optional)
            </label>
            <textarea
              id="comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
              rows={3}
              placeholder="Add a comment for all updates"
            />
          </div>

          {error && (
            <div className="rounded-md bg-red-50 p-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg
                    className="h-5 w-5 text-red-400"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-md hover:bg-primary-700 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
              disabled={loading || !status}
            >
              {loading ? 'Updating...' : 'Update All'}
            </button>
          </div>

          {selectedPOs.length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-medium text-gray-700 mb-2">
                Selected Purchase Orders
              </h3>
              <div className="max-h-40 overflow-y-auto border rounded-md">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50 sticky top-0">
                    <tr>
                      <th scope="col" className="px-3 py-2 text-left text-xs font-medium text-gray-500">
                        PO No
                      </th>
                      <th scope="col" className="px-3 py-2 text-left text-xs font-medium text-gray-500">
                        Vendor
                      </th>
                      <th scope="col" className="px-3 py-2 text-left text-xs font-medium text-gray-500">
                        Current Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {selectedPOs.map((po) => (
                      <tr key={po._id} className="hover:bg-gray-50">
                        <td className="px-3 py-2 text-sm text-gray-900">
                          {po.poNo}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900">
                          {po.vendor.vendorName}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900">
                          {po.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  )
} 