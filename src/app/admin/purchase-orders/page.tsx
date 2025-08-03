'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import BatchStatusUpdate from '@/components/BatchStatusUpdate'
import LoadingSpinner from '@/components/common/LoadingSpinner'
import { ErrorIcon } from '@/components/icons/ErrorIcon'
import PurchaseOrderList from '@/components/purchase-orders/PurchaseOrderList'
import { IPurchaseOrder } from '@/types/purchase-order'
import { toast } from 'react-hot-toast'
import { ISupplier } from '@/types/supplier'
// import { Types } from 'mongoose' // Removed: This seems to cause the issue with `new Types.ObjectId`

type PurchaseOrderStatus = 'Draft' | 'Pending' | 'Approved' | 'Rejected' | 'Completed'

interface PurchaseOrderDisplayData extends Omit<IPurchaseOrder, 'vendor'> {
  _id: string
  poNo: string
  poDate: Date // Changed to Date to match IPurchaseOrder
  deliveryDate: Date // Changed to Date to match IPurchaseOrder
  vendor: { // Redefine vendor to match API response, _id as string
    _id: string;
    vendorName: string;
    email?: string;
    // Add other properties from ISupplier if needed that are returned by the API as strings
  };
  status: PurchaseOrderStatus
  amountWithGst: number
  totalPaid: number
  paymentStatus: 'Paid' | 'Partial' | 'Pending'
  advanceAmount: number
  advancePercentage: number
}

export default function PurchaseOrders() {
  console.log('[Frontend] PurchaseOrders component mounted')
  const router = useRouter()
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrderDisplayData[]>([])
  const [selectedPOs, setSelectedPOs] = useState<PurchaseOrderDisplayData[]>([])
  const [showBatchUpdate, setShowBatchUpdate] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchPurchaseOrders()
  }, [])

  const fetchPurchaseOrders = async () => {
    try {
      const response = await fetch('/api/purchase-orders')
      if (!response.ok) {
        throw new Error('Failed to fetch purchase orders')
      }
      const data = await response.json()
      console.log('[Frontend] Raw data from API:', data)

      // Transform data to match PurchaseOrderDisplayData and ensure Date objects
      const transformedData = data.map((po: any) => ({
        ...po,
        poDate: new Date(po.poDate),
        deliveryDate: new Date(po.deliveryDate),
        vendor: {
          ...po.vendor,
          _id: po.vendor._id, // _id is already a string from the API
        },
      }))
      setPurchaseOrders(transformedData as PurchaseOrderDisplayData[])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred while fetching purchase orders')
    } finally {
      setLoading(false)
    }
  }

  const handleSelectPO = (po: PurchaseOrderDisplayData) => {
    if (selectedPOs.find((selected) => selected._id === po._id)) {
      setSelectedPOs(selectedPOs.filter((selected) => selected._id !== po._id))
    } else {
      setSelectedPOs([...selectedPOs, po])
    }
  }

  const handleBatchUpdateSuccess = () => {
    setSelectedPOs([])
    fetchPurchaseOrders()
  }

  const handleUpdateStatus = async (poId: string, newStatus: PurchaseOrderStatus) => {
    try {
      const response = await fetch(`/api/purchase-orders/${poId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      })
      if (!response.ok) {
        throw new Error('Failed to update purchase order status')
      }
      toast.success('Purchase order status updated successfully!')
      fetchPurchaseOrders() // Re-fetch to update the list
    } catch (error: any) {
      console.error('Error updating purchase order status:', error)
      toast.error(error.message || 'Failed to update status')
    }
  }

  const handleDeletePO = async (poId: string) => {
    try {
      const response = await fetch(`/api/purchase-orders/${poId}`, {
        method: 'DELETE',
      })
      if (!response.ok) {
        throw new Error('Failed to delete purchase order')
      }
      toast.success('Purchase order deleted successfully!')
      fetchPurchaseOrders() // Re-fetch to update the list
    } catch (error: any) {
      console.error('Error deleting purchase order:', error)
      toast.error(error.message || 'Failed to delete purchase order')
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-md bg-red-50 p-4 m-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <ErrorIcon />
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-red-800">Error</h3>
            <p className="text-sm text-red-700 mt-2">{error}</p>
            <button
              onClick={fetchPurchaseOrders}
              className="mt-4 text-sm font-medium text-red-600 hover:text-red-500"
            >
              Try again
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="sm:flex sm:items-center">
        <div className="sm:flex-auto">
          <h1 className="text-xl font-semibold text-gray-900">Purchase Orders</h1>
          <p className="mt-2 text-sm text-gray-700">
            A list of all purchase orders including their number, vendor, status, and amount.
          </p>
        </div>
        <div className="mt-4 sm:mt-0 sm:ml-16 sm:flex-none space-x-3">
          {selectedPOs.length > 0 && (
            <button
              onClick={() => setShowBatchUpdate(true)}
              className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700"
            >
              Update Selected ({selectedPOs.length})
            </button>
          )}
          <Link
            href="/admin/purchase-orders/new"
            className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700"
          >
            Add Purchase Order
          </Link>
        </div>
      </div>

      <div className="mt-8">
        <PurchaseOrderList
          purchaseOrders={purchaseOrders.map((po) => ({
            ...po,
            _id: new (require('mongoose').Types.ObjectId)(po._id),
            vendor: {
              ...po.vendor,
              _id: new (require('mongoose').Types.ObjectId)(po.vendor._id),
            },
            poDate: new Date(po.poDate),
            deliveryDate: new Date(po.deliveryDate),
          }))}
          onStatusChange={handleUpdateStatus}
          onDelete={handleDeletePO}
        />
      </div>

      {showBatchUpdate && (
        <BatchStatusUpdate
          selectedPOs={selectedPOs.map(po => ({
            _id: po._id,
            poNo: po.poNo,
            status: po.status,
            vendor: {
              _id: po.vendor._id, 
              vendorName: po.vendor.vendorName
            }
          }))}
          onClose={() => setShowBatchUpdate(false)}
          onSuccess={handleBatchUpdateSuccess}
        />
      )}
    </div>
  )
} 