'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'react-hot-toast'
import Link from 'next/link'
import { formatCurrency } from '@/lib/utils'

interface Material {
  name: string
  description: string
  quantity: number
  unit: string
  baseAmount: number
  gstPercentage: number
  totalAmount: number
}

interface PurchaseOrder {
  _id: string
  poNo: string
  customPoNo: string
  poDate: string
  vendor: {
    _id: string
    name: string
    email: string
    vendorName: string
  }
  status: 'Draft' | 'Pending' | 'Approved' | 'Rejected' | 'Completed'
  deliveryDate: string
  qty: number
  unit: string
  amountWithGst: number
  advanceAmount: number
  advancePercentage: number
  paymentTerm: string
  division: string
  materials: Material[]
}

interface Column {
  name: string;
  selector: keyof PurchaseOrder | ((row: PurchaseOrder) => string | number);
  sortable: boolean;
  cell?: (row: PurchaseOrder) => React.ReactNode;
}

export default function PurchaseOrders() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [error, setError] = useState<string | null>(null)

  const fetchPurchaseOrders = async () => {
    try {
      setIsLoading(true)
      setError(null)
      
      const response = await fetch('/api/purchase-orders', {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        cache: 'no-store'
      })
      
      if (!response.ok) {
        const errorText = await response.text()
        console.error('Server response:', errorText)
        throw new Error(`Failed to fetch purchase orders: ${response.status} ${response.statusText}`)
      }

      const contentType = response.headers.get('content-type')
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Response was not JSON')
      }

      const data = await response.json()
      console.log('Fetched purchase orders:', data)
      
      if (!Array.isArray(data)) {
        console.error('Expected array of purchase orders, got:', data)
        throw new Error('Invalid data format received from server')
      }

      // Ensure each purchase order has the required properties with proper formatting
      const formattedData = data.map(po => ({
        ...po,
        _id: po._id || '',
        poNo: po.poNo || '',
        customPoNo: po.customPoNo || '',
        poDate: po.poDate ? new Date(po.poDate).toISOString() : new Date().toISOString(),
        deliveryDate: po.deliveryDate ? new Date(po.deliveryDate).toISOString() : new Date().toISOString(),
        vendor: {
          _id: po.vendor?._id || '',
          name: po.vendor?.name || '',
          email: po.vendor?.email || '',
          vendorName: po.vendor?.vendorName || po.vendor?.name || ''
        },
        status: po.status || 'Draft',
        materials: Array.isArray(po.materials) ? po.materials.map((m: Material) => ({
          ...m,
          name: m.name || '',
          description: m.description || '',
          quantity: Number(m.quantity) || 0,
          unit: m.unit || '',
          baseAmount: Number(m.baseAmount) || 0,
          gstPercentage: Number(m.gstPercentage) || 0,
          totalAmount: Number(m.totalAmount) || 0
        })) : [],
        amountWithGst: Number(po.amountWithGst) || 0,
        advanceAmount: Number(po.advanceAmount) || 0,
        advancePercentage: Number(po.advancePercentage) || 0,
        qty: Number(po.qty) || 0,
        unit: po.unit || '',
        paymentTerm: po.paymentTerm || '',
        division: po.division || ''
      }))

      setPurchaseOrders(formattedData)
    } catch (error) {
      console.error('Error loading purchase orders:', error)
      setError(error instanceof Error ? error.message : 'Failed to load purchase orders')
      toast.error('Error loading purchase orders. Please try again later.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    // Reset status filter if it's set to an invalid value
    if (statusFilter !== 'all' && !['Draft', 'Pending', 'Approved'].includes(statusFilter)) {
      setStatusFilter('all')
    }
    // Fetch purchase orders
    fetchPurchaseOrders()
  }, [statusFilter]) // Add statusFilter as a dependency

  const getStatusBadgeClass = (status: string) => {
    const classes = {
      Draft: 'bg-gray-100 text-gray-800',
      Pending: 'bg-yellow-100 text-yellow-800',
      Approved: 'bg-green-100 text-green-800',
      Rejected: 'bg-red-100 text-red-800',
      Completed: 'bg-blue-100 text-blue-800'
    }
    return classes[status as keyof typeof classes] || classes.Draft
  }

  const filteredPurchaseOrders = purchaseOrders.filter(po => {
    const matchesSearch = (
      (po.poNo || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (po.vendor?.vendorName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (po.division || '').toLowerCase().includes(searchTerm.toLowerCase())
    )
    const matchesStatus = statusFilter === 'all' || po.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this purchase order?')) {
      return;
    }

    try {
      const response = await fetch(`/api/purchase-orders/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to delete purchase order');
      }

      // Refresh the purchase orders list
      fetchPurchaseOrders();
    } catch (error) {
      console.error('Error deleting purchase order:', error);
      alert('Failed to delete purchase order. Please try again.');
    }
  };

  const handlePrint = (id: string) => {
    window.open(`/purchase-orders/${id}/print`, '_blank');
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  };

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Error loading purchase orders</h3>
              <p className="mt-2 text-sm text-red-700">{error}</p>
              <div className="mt-4 flex space-x-3">
                <button
                  onClick={() => {
                    setError(null)
                    fetchPurchaseOrders()
                  }}
                  className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-red-700 bg-red-100 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                >
                  Try again
                </button>
                <Link
                  href="/"
                  className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-gray-700 bg-gray-100 hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
                >
                  Back to Home
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-center items-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        </div>
      </div>
    )
  }

  const columns: Column[] = [
    {
      name: 'S.No',
      selector: '_id',
      sortable: false,
      cell: (row: PurchaseOrder) => (
        <div className="text-sm text-gray-900 w-12">
          {filteredPurchaseOrders.indexOf(row) + 1}
        </div>
      ),
    },
    {
      name: 'PO Number',
      selector: 'poNo',
      sortable: true,
      cell: (row: PurchaseOrder) => (
        <div className="text-sm text-gray-900 font-medium w-24">
          {row.poNo || '-'}
        </div>
      ),
    },
    {
      name: 'Custom PO No | PO Date',
      selector: (row: PurchaseOrder) => row.customPoNo || row.poDate,
      sortable: true,
      cell: (row: PurchaseOrder) => (
        <div className="text-sm leading-tight w-32">
          <div className="text-gray-900">
            {row.customPoNo ? (
              <span className="font-medium">{row.customPoNo}</span>
            ) : (
              <span className="text-gray-500">-</span>
            )} | {formatDate(row.poDate)}
          </div>
          <div className="text-xs text-gray-500">
            Delivery: {formatDate(row.deliveryDate)}
          </div>
        </div>
      ),
    },
    {
      name: 'Vendor',
      selector: (row: PurchaseOrder) => row.vendor?.vendorName || row.vendor?.name || '',
      sortable: true,
      cell: (row: PurchaseOrder) => (
        <div className="text-sm leading-tight w-40">
          <div className="text-gray-900 font-medium break-words whitespace-normal">
            {row.vendor?.vendorName || row.vendor?.name}
          </div>
          {row.vendor?.email && (
            <div className="text-xs text-gray-500 break-words whitespace-normal">
              {row.vendor.email}
            </div>
          )}
          {row.division && (
            <div className="text-xs text-gray-500 break-words whitespace-normal">
              {row.division}
            </div>
          )}
        </div>
      ),
    },
    {
      name: 'Materials',
      selector: (row: PurchaseOrder) => row.materials?.map(m => m.name).join(', ') || '-',
      sortable: false,
      cell: (row: PurchaseOrder) => (
        <div className="text-sm leading-tight w-48">
          <div className="text-gray-900 whitespace-normal">
            {row.materials && row.materials.length > 0 ? (
              row.materials.map((material, index) => (
              <div key={`${material.name}-${index}`} className="mb-1">
                  <div className="font-medium break-words">{material.name}</div>
                  <div className="text-xs text-gray-500 ml-1 break-words">
                    {material.quantity} {material.unit} | Base: ₹{material.baseAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })} | 
                    GST: {material.gstPercentage}% | 
                    Total: ₹{material.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </div>
              </div>
              ))
            ) : (
              <span className="text-gray-500">-</span>
            )}
          </div>
        </div>
      ),
    },
    {
      name: 'Total Amount with GST',
      selector: 'amountWithGst',
      sortable: true,
      cell: (row: PurchaseOrder) => {
        const totalBaseAmount = row.materials.reduce((sum, m) => sum + (m.quantity * m.baseAmount), 0)
        const advanceWithoutGst = (totalBaseAmount * row.advancePercentage) / 100

        return (
          <div className="text-sm leading-tight text-right w-32">
            <div className="text-gray-900 font-medium">
            ₹{row.amountWithGst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
            {row.advancePercentage > 0 && (
            <div className="text-xs text-gray-500">
                Advance: ₹{advanceWithoutGst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ({row.advancePercentage}%)
            </div>
          )}
        </div>
      )
      }
    },
    {
      name: 'Status',
      selector: 'status',
      sortable: true,
      cell: (row: PurchaseOrder) => (
        <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium w-24 ${
          row.status === 'Completed' ? 'bg-green-100 text-green-800' :
          row.status === 'Approved' ? 'bg-blue-100 text-blue-800' :
          row.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' :
          row.status === 'Rejected' ? 'bg-red-100 text-red-800' :
          'bg-gray-100 text-gray-800'
        }`}>
          {row.status}
        </span>
      ),
    },
    {
      name: 'Actions',
      selector: '_id',
      sortable: false,
      cell: (row: PurchaseOrder) => (
        <div className="flex space-x-2 text-sm w-32">
          <Link
            href={`/purchase-orders/${row._id}`}
            className="text-indigo-600 hover:text-indigo-900 font-medium"
          >
            View
          </Link>
          {row.status === 'Draft' && (
            <>
              <Link
                href={`/purchase-orders/${row._id}/edit`}
                className="text-indigo-600 hover:text-indigo-900 font-medium"
              >
                Edit
              </Link>
              <button
                onClick={() => handleDelete(row._id)}
                className="text-red-600 hover:text-red-900 font-medium"
              >
                Delete
              </button>
            </>
          )}
          <button
            onClick={() => handlePrint(row._id)}
            className="text-indigo-600 hover:text-indigo-900 font-medium pr-[3px]"
          >
            Print
          </button>
        </div>
      )
    }
  ]

  // Status filter options
  const statusOptions = [
    { value: 'all', label: 'All Statuses' },
    { value: 'Draft', label: 'Draft' },
    { value: 'Pending', label: 'Pending' },
    { value: 'Approved', label: 'Approved' }
  ]

  return (
    <div className="container mx-auto px-3 py-4">
      <div className="mb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <h1 className="text-xl font-semibold text-gray-900">Purchase Orders</h1>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <div className="flex-1 sm:flex-none">
            <input
              type="text"
              placeholder="Search POs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div className="flex-1 sm:flex-none">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              {statusOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <Link
            href="/purchase-orders/create"
            className="inline-flex items-center px-4 py-2 text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-1 focus:ring-offset-1 focus:ring-indigo-500"
          >
            Create PO
          </Link>
        </div>
      </div>

      {/* Purchase Orders List */}
      <div className="bg-white shadow-sm rounded-lg">
        <table className="w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {columns.map((column, index) => (
                <th
                  key={index}
                  className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap border-b border-gray-200"
                >
                  {column.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredPurchaseOrders.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-3 py-4 text-center text-sm text-gray-500">
                  {isLoading ? 'Loading purchase orders...' : 'No purchase orders found.'}
                </td>
              </tr>
            ) : (
              filteredPurchaseOrders.map((po) => (
                <tr key={po._id} className="hover:bg-gray-50">
                  {columns.map((column, index) => (
                    <td key={index} className="px-3 py-3 whitespace-nowrap align-top">
                      {column.cell ? column.cell(po) : typeof column.selector === 'function' 
                        ? String(column.selector(po))
                        : String(po[column.selector])}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
} 