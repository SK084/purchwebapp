'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { toast } from 'react-hot-toast'
import { format } from 'date-fns'
import {
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  PrinterIcon,
  ArrowDownTrayIcon,
  PlusIcon
} from '@heroicons/react/24/outline'
import LoadingSpinner from '@/components/common/LoadingSpinner'
import EmptyState from '@/components/common/EmptyState'
import DeleteConfirmationModal from '@/components/common/DeleteConfirmationModal'

interface MaterialReceipt {
  _id: string
  receiptNo: string
  receiptDate: string
  status: 'Pending' | 'Partial' | 'Completed'
  paymentStatus: 'Paid' | 'Partial' | 'Unpaid'
  totalAmount: number
  materials: {
    name: string
    quantity: number
    unit: string
  }[]
  qualityCheck?: {
    passed: boolean
    comments?: string
    checkedBy?: string
    checkedAt?: string
  }
  notes?: string
  purchaseOrder: {
    poNo: string
    customPoNo?: string
    poDate: string
    vendor: {
      _id: string
      vendorName: string
    }
  }
}

export default function ReceiptPage() {
  const router = useRouter()
  const { data: session } = useSession()
  const [receipts, setReceipts] = useState<MaterialReceipt[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [receiptToDelete, setReceiptToDelete] = useState<MaterialReceipt | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')

  useEffect(() => {
    const fetchReceipts = async () => {
      try {
        const response = await fetch('/api/receipts')
        if (!response.ok) {
          throw new Error('Failed to fetch receipts')
        }
        const data = await response.json()
        setReceipts(data)
      } catch (error) {
        console.error('Error fetching receipts:', error)
        toast.error('Failed to fetch receipts')
      } finally {
        setIsLoading(false)
      }
    }

    if (session?.user) {
      fetchReceipts()
    }
  }, [session])

  const handleDelete = async () => {
    if (!receiptToDelete) return

    setIsDeleting(true)
    try {
      const response = await fetch(`/api/receipts/${receiptToDelete._id}`, {
        method: 'DELETE'
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to delete receipt')
      }

      setReceipts(prevReceipts => 
        prevReceipts.filter(receipt => receipt._id !== receiptToDelete._id)
      )
      toast.success('Receipt deleted successfully')
    } catch (error) {
      console.error('Error deleting receipt:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to delete receipt')
    } finally {
      setIsDeleting(false)
      setReceiptToDelete(null)
    }
  }

  const filteredReceipts = receipts.filter(receipt => {
    const matchesSearch =
      (receipt.receiptNo || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (receipt.purchaseOrder?.vendor?.vendorName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (receipt.purchaseOrder?.poNo || '').toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesStatus = statusFilter === 'all' || receipt.status === statusFilter

    return matchesSearch && matchesStatus
  })

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex justify-center items-center min-h-[400px]">
            <LoadingSpinner size="lg" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="sm:flex sm:items-center sm:justify-between">
          <div className="sm:flex-auto">
            <h1 className="text-2xl font-semibold text-gray-900">Material Receipts</h1>
            <p className="mt-2 text-sm text-gray-700">
              A list of all material receipts in your account.
            </p>
          </div>
          <div className="mt-4 sm:mt-0 sm:ml-16 sm:flex-none">
            <button
              onClick={() => router.push('/receipt/new')}
              className="inline-flex items-center justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:w-auto"
            >
              <PlusIcon className="h-5 w-5 mr-2" />
              New Receipt
            </button>
          </div>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search by receipt no, vendor, or PO number..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
            />
          </div>
          <div className="sm:w-48">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
            >
              <option value="all">All Status</option>
              <option value="Pending">Pending</option>
              <option value="Partial">Partial</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>

        {filteredReceipts.length === 0 ? (
          <EmptyState
            title="No receipts found"
            description={searchTerm || statusFilter !== 'all' 
              ? "Try adjusting your search or filter criteria."
              : "Get started by creating a new receipt."}
            icon={ArrowDownTrayIcon}
          />
        ) : (
          <div className="mt-8 overflow-hidden shadow ring-1 ring-black ring-opacity-5 sm:rounded-lg">
            <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-300">
              <thead className="bg-gray-50">
                <tr>
                    <th scope="col" className="py-2 pl-3 pr-2 text-left text-xs font-semibold text-gray-900">
                    Receipt No
                  </th>
                    <th scope="col" className="px-2 py-2 text-left text-xs font-semibold text-gray-900">
                      Date
                  </th>
                    <th scope="col" className="px-2 py-2 text-left text-xs font-semibold text-gray-900">
                    PO Number
                  </th>
                    <th scope="col" className="px-2 py-2 text-left text-xs font-semibold text-gray-900">
                    Vendor
                  </th>
                    <th scope="col" className="px-2 py-2 text-left text-xs font-semibold text-gray-900">
                    Materials
                  </th>
                    <th scope="col" className="px-2 py-2 text-left text-xs font-semibold text-gray-900">
                    Status
                  </th>
                    <th scope="col" className="px-2 py-2 text-left text-xs font-semibold text-gray-900">
                      Payment Status
                    </th>
                    <th scope="col" className="px-2 py-2 text-left text-xs font-semibold text-gray-900">
                    Amount
                  </th>
                    <th scope="col" className="relative py-2 pl-2 pr-3">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                  {filteredReceipts.map((receipt) => {
                  const statusColors = {
                    Pending: 'bg-yellow-100 text-yellow-800',
                    Partial: 'bg-blue-100 text-blue-800',
                    Completed: 'bg-green-100 text-green-800'
                  }

                    const paymentStatusColors = {
                      Paid: 'bg-green-100 text-green-800',
                      Partial: 'bg-blue-100 text-blue-800',
                      Unpaid: 'bg-red-100 text-red-800'
                    }

                    const materialsText = (receipt.materials || [])
                      .map(m => `${m.name || ''} (${m.quantity || 0} ${m.unit || ''})`)
                      .join(', ')

                  return (
                      <tr key={receipt._id} className="hover:bg-gray-50">
                        <td className="whitespace-nowrap py-2 pl-3 pr-2 text-sm font-medium text-gray-900">
                        {receipt.receiptNo}
                      </td>
                        <td className="whitespace-nowrap px-2 py-2 text-sm text-gray-500">
                        {format(new Date(receipt.receiptDate), 'dd/MM/yyyy')}
                      </td>
                        <td className="whitespace-nowrap px-2 py-2 text-sm text-gray-500">
                          {receipt.purchaseOrder?.customPoNo 
                            ? `${receipt.purchaseOrder.poNo} / ${receipt.purchaseOrder.customPoNo}`
                            : receipt.purchaseOrder?.poNo || 'N/A'}
                      </td>
                        <td className="whitespace-nowrap px-2 py-2 text-sm text-gray-500 max-w-[150px] truncate" title={receipt.purchaseOrder?.vendor?.vendorName || ''}>
                        {receipt.purchaseOrder?.vendor?.vendorName || 'N/A'}
                      </td>
                        <td className="px-2 py-2 text-sm text-gray-500 max-w-[200px] truncate" title={materialsText}>
                          {materialsText}
                      </td>
                        <td className="whitespace-nowrap px-2 py-2 text-sm">
                        <span className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${statusColors[receipt.status]}`}>
                          {receipt.status}
                        </span>
                      </td>
                        <td className="whitespace-nowrap px-2 py-2 text-sm">
                          <span className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${paymentStatusColors[receipt.paymentStatus]}`}>
                            {receipt.paymentStatus}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-2 py-2 text-sm text-gray-500">
                          ₹{(receipt.totalAmount || 0).toLocaleString('en-IN')}
                      </td>
                        <td className="whitespace-nowrap py-2 pl-2 pr-3 text-sm text-gray-500">
                          <div className="flex items-center gap-2">
                          <button
                            onClick={() => router.push(`/receipt/${receipt._id}`)}
                              className="text-gray-400 hover:text-gray-500"
                              title="View Details"
                          >
                              <EyeIcon className="h-4 w-4" />
                          </button>
                          <button
                              onClick={() => router.push(`/receipt/${receipt._id}/edit`)}
                              className="text-gray-400 hover:text-gray-500"
                              title="Edit"
                          >
                              <PencilSquareIcon className="h-4 w-4" />
                          </button>
                          <button
                              onClick={() => router.push(`/receipt/${receipt._id}/print`)}
                              className="text-gray-400 hover:text-gray-500"
                              title="Print"
                          >
                              <PrinterIcon className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setReceiptToDelete(receipt)}
                              className="text-gray-400 hover:text-red-500"
                              title="Delete"
                          >
                              <TrashIcon className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            </div>
          </div>
        )}

        {receiptToDelete && (
      <DeleteConfirmationModal
        isOpen={!!receiptToDelete}
        onClose={() => setReceiptToDelete(null)}
        onConfirm={handleDelete}
        title="Delete Receipt"
            message={`Are you sure you want to delete receipt ${receiptToDelete.receiptNo}? This action cannot be undone.`}
            isDeleting={isDeleting}
      />
        )}
      </div>
    </div>
  )
} 