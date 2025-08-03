'use client'

import { useState } from 'react'
import { format } from 'date-fns'
import Link from 'next/link'
import { IPurchaseOrder } from '@/types/purchase-order'
import { ISupplier } from '@/types/supplier'
import { Types } from 'mongoose'
import {
  PencilIcon,
  TrashIcon,
  EyeIcon,
} from '@heroicons/react/24/outline'
import DeleteConfirmationModal from '@/components/common/DeleteConfirmationModal'
import { getPoNumber, getVendorName } from '@/utils/typeGuards'
import { toast } from 'react-hot-toast'

type Status = 'Draft' | 'Pending' | 'Approved' | 'Rejected' | 'Completed'

type PopulatedPurchaseOrder = Omit<IPurchaseOrder, 'vendor'> & {
  _id: Types.ObjectId
  vendor: {
    _id: Types.ObjectId;
    vendorName: string;
    email?: string;
  };
  status: Status
  division: string
  amountWithGst: number
}

interface PurchaseOrderListProps {
  purchaseOrders: PopulatedPurchaseOrder[]
  onStatusChange?: (poId: string, newStatus: Status) => Promise<void>
  onDelete?: (id: string) => Promise<void>
}

type SortableFields = 'poNo' | 'poDate' | 'amountWithGst' | 'status'

const STATUS_COLORS: Record<Status, string> = {
  Draft: 'bg-gray-100 text-gray-800',
  Pending: 'bg-yellow-100 text-yellow-800',
  Approved: 'bg-green-100 text-green-800',
  Rejected: 'bg-red-100 text-red-800',
  Completed: 'bg-blue-100 text-blue-800',
} as const

export default function PurchaseOrderList({
  purchaseOrders = [],
  onStatusChange,
  onDelete,
}: PurchaseOrderListProps) {
  const [filterDivision, setFilterDivision] = useState<string>('')
  const [filterStatus, setFilterStatus] = useState<Status | ''>('')
  const [sortField, setSortField] = useState<SortableFields>('poNo')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')
  const [poToDelete, setPoToDelete] = useState<PopulatedPurchaseOrder | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const filteredOrders = (purchaseOrders ?? [])
    .filter((po) => !filterDivision || po.division === filterDivision)
    .filter((po) => !filterStatus || po.status === filterStatus)
    .sort((a, b) => {
      const aValue = a[sortField]
      const bValue = b[sortField]
      
      if (aValue === undefined && bValue === undefined) return 0
      if (aValue === undefined) return 1
      if (bValue === undefined) return -1

      if (sortField === 'poNo') {
        const aNum = parseInt(aValue.toString().replace(/[^0-9]/g, ''))
        const bNum = parseInt(bValue.toString().replace(/[^0-9]/g, ''))
        return sortDirection === 'asc' ? aNum - bNum : bNum - aNum
      }

      if (aValue instanceof Date && bValue instanceof Date) {
        return sortDirection === 'asc' 
          ? aValue.getTime() - bValue.getTime()
          : bValue.getTime() - aValue.getTime()
      }

      const aString = String(aValue)
      const bString = String(bValue)
      
      return sortDirection === 'asc'
        ? aString.localeCompare(bString)
        : bString.localeCompare(aString)
    })

  const handleSort = (field: SortableFields) => {
    if (field === sortField) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
  }

  const handleDelete = async () => {
    if (!poToDelete?._id || !onDelete) return
    
    setIsDeleting(true)
    try {
      await onDelete(poToDelete._id.toString())
      setPoToDelete(null)
    } catch (error: any) {
      console.error('Failed to delete purchase order:', error)
      // Show error message from the API
      const errorMessage = error.response?.data?.message || 'Failed to delete purchase order'
      toast.error(errorMessage)
    } finally {
      setIsDeleting(false)
    }
  }

  const getStatusColor = (status: string): string => {
    return STATUS_COLORS[status as Status] || STATUS_COLORS.Draft
  }

  if (!purchaseOrders?.length) {
    return (
      <div className="text-center bg-white shadow rounded-lg p-6">
        <p className="text-sm text-gray-500">No purchase orders found</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex space-x-4 mb-4">
        <select
          value={filterDivision}
          onChange={(e) => setFilterDivision(e.target.value)}
          className="rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
        >
          <option value="">All Divisions</option>
          <option value="Sugar">Sugar</option>
          <option value="Power">Power</option>
          <option value="Sugar Beet">Sugar Beet</option>
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as Status | '')}
          className="rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
        >
          <option value="">All Status</option>
          {Object.keys(STATUS_COLORS).map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 sm:rounded-lg">
        <table className="min-w-full divide-y divide-gray-300">
          <thead className="bg-gray-50">
            <tr>
              <th
                scope="col"
                className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 sm:pl-6 w-16"
              >
                S.No
              </th>
              <th
                scope="col"
                className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 sm:pl-6 cursor-pointer"
                onClick={() => handleSort('poNo')}
              >
                PO Number
              </th>
              <th
                scope="col"
                className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 cursor-pointer"
                onClick={() => handleSort('poDate')}
              >
                Date
              </th>
              <th
                scope="col"
                className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900"
              >
                Vendor
              </th>
              <th
                scope="col"
                className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 cursor-pointer"
                onClick={() => handleSort('amountWithGst')}
              >
                Amount with GST
              </th>
              <th
                scope="col"
                className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 cursor-pointer"
                onClick={() => handleSort('status')}
              >
                Status
              </th>
              <th scope="col" className="relative py-3.5 pl-3 pr-4 sm:pr-6">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {filteredOrders.map((po, index) => (
              <tr key={po._id?.toString()}>
                <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm text-gray-900 sm:pl-6 w-16">
                  {index + 1}
                </td>
                <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-6">
                  {getPoNumber(po)}
                </td>
                <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                  {format(new Date(po.poDate), 'dd/MM/yyyy')}
                </td>
                <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                  {getVendorName(po)}
                </td>
                <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                  ₹{po.amountWithGst.toLocaleString()}
                </td>
                <td className="whitespace-nowrap px-3 py-4 text-sm">
                  <span className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${getStatusColor(po.status)}`}>
                    {po.status}
                  </span>
                </td>
                <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                  <div className="flex justify-end gap-2">
                    <Link
                      href={`/purchase-orders/${po._id}`}
                      className="text-primary-600 hover:text-primary-900"
                    >
                      <EyeIcon className="h-5 w-5" aria-hidden="true" />
                    </Link>
                    {po.status === 'Draft' && (
                      <Link
                        href={`/purchase-orders/${po._id}/edit`}
                        className="text-primary-600 hover:text-primary-900"
                      >
                        <PencilIcon className="h-5 w-5" aria-hidden="true" />
                      </Link>
                    )}
                    {po.status === 'Draft' && (
                      <button
                        onClick={() => setPoToDelete(po)}
                        className="text-red-600 hover:text-red-900"
                      >
                        <TrashIcon className="h-5 w-5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <DeleteConfirmationModal
        isOpen={!!poToDelete}
        onClose={() => setPoToDelete(null)}
        onConfirm={handleDelete}
        title="Delete Purchase Order"
        message={`Are you sure you want to delete purchase order ${poToDelete ? getPoNumber(poToDelete) : ''}? This action cannot be undone.`}
        isDeleting={isDeleting}
      />
    </div>
  )
}