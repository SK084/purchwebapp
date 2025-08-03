'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { toast } from 'react-hot-toast'
import Link from 'next/link'
import { PlusIcon } from '@heroicons/react/24/outline'
import { MaterialDispatchList } from '@/components/dispatch/MaterialDispatchList'
import { IMaterialDispatch } from '@/types/material-dispatch'
import { Receipt } from '@/types/receipt'

export default function Dispatch() {
  const router = useRouter()
  const { data: session } = useSession()
  const [dispatches, setDispatches] = useState<IMaterialDispatch[]>([])
  const [receipts, setReceipts] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [dispatchRes, receiptRes] = await Promise.all([
          fetch('/api/material-dispatches'),
          fetch('/api/receipts')
        ]);
        const dispatchData = await dispatchRes.json();
        const receiptData = await receiptRes.json();
        setDispatches(dispatchData);
        setReceipts(receiptData);
      } catch (error) {
        console.error('Error fetching dispatches or receipts:', error);
        toast.error('Failed to load dispatches or receipts');
      } finally {
        setIsLoading(false);
      }
    };
    if (session?.user) fetchData();
  }, [session]);

  // Build a set of purchase order IDs from receipts
  const receiptPoIds = new Set(
    receipts
      .map((r: any) => {
        if (r.purchaseOrder) {
          if (typeof r.purchaseOrder === 'string') return r.purchaseOrder;
          if (typeof r.purchaseOrder === 'object' && r.purchaseOrder._id) return r.purchaseOrder._id;
        }
        return null;
      })
      .filter(Boolean)
  );

  // Filter out dispatches whose purchase order is present in receipts
  const filteredDispatches = dispatches.filter((d: any) => {
    let poId = null;
    if (d.purchaseOrder) {
      if (typeof d.purchaseOrder === 'string') poId = d.purchaseOrder;
      if (typeof d.purchaseOrder === 'object' && d.purchaseOrder._id) poId = d.purchaseOrder._id;
    }
    return !receiptPoIds.has(poId);
  });

  const handleDelete = async (dispatch: IMaterialDispatch) => {
    if (!dispatch._id) return

    try {
      const response = await fetch(`/api/material-dispatches/${dispatch._id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const error = await response.json()
        if (error.error === 'Cannot delete dispatch with an existing receipt' || 
            error.error === 'Cannot delete dispatch with an existing material receipt') {
          toast.error('Cannot delete this dispatch because it has an associated receipt. Please delete the receipt first.')
          return
        }
        throw new Error(error.error || 'Failed to delete dispatch')
      }

      setDispatches(prev => prev.filter(d => d._id !== dispatch._id))
      toast.success('Dispatch deleted successfully')
    } catch (error) {
      console.error('Error deleting dispatch:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to delete dispatch')
    }
  }

  const handleView = (dispatch: IMaterialDispatch) => {
    router.push(`/dispatch/${dispatch._id}`)
  }

  const handleEdit = (dispatch: IMaterialDispatch) => {
    router.push(`/dispatch/${dispatch._id}/edit`)
  }

  const handlePrint = async (dispatch: IMaterialDispatch) => {
    router.push(`/dispatch/${dispatch._id}/print`)
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="sm:flex sm:items-center">
          <div className="sm:flex-auto">
            <h1 className="text-2xl font-semibold text-gray-900">Material Dispatches</h1>
            <p className="mt-2 text-sm text-gray-700">
              A list of all material dispatches including their purchase order, vendor, transporter, and dispatch details.
            </p>
          </div>
          <div className="mt-4 sm:ml-16 sm:mt-0 sm:flex-none">
            <Link
              href="/dispatch/create"
              className="block rounded-md bg-indigo-600 px-3 py-2 text-center text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <span className="flex items-center gap-x-2">
                <PlusIcon className="h-5 w-5" />
                New Dispatch
              </span>
            </Link>
          </div>
        </div>

        <div className="mt-8">
          <MaterialDispatchList
            dispatches={filteredDispatches}
            onDelete={handleDelete}
            onView={handleView}
            onEdit={handleEdit}
            onPrint={handlePrint}
            isLoading={isLoading}
          />
        </div>
      </div>
    </div>
  )
} 