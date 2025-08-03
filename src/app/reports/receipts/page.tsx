'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { toast } from 'react-hot-toast'
import Link from 'next/link'
import { ChevronLeftIcon, PrinterIcon } from '@heroicons/react/24/outline'
import { format } from 'date-fns'
import LoadingSpinner from '@/components/common/LoadingSpinner'
import { IReceipt } from '@/models/Receipt'
import { IPurchaseOrder } from '@/types/purchase-order'
import { ISupplier } from '@/models/Supplier'
import { 
  getPoNumber, 
  getCustomPoNumber, 
  getPoDate, 
  getVendorNameFromVendor, 
  isPopulatedMaterialDispatch,
  PopulatedPurchaseOrder,
  PopulatedMaterialDispatch
} from '@/utils/typeGuards'

interface IVendor {
  _id: string;
  vendorName: string;
}

interface PopulatedReceipt extends IReceipt {
  materialDispatch: PopulatedMaterialDispatch;
  receiptDate: string;
}

// Type guard functions
function isPurchaseOrder(obj: any): obj is PopulatedPurchaseOrder {
  return (
    obj &&
    typeof obj === 'object' &&
    'poNo' in obj &&
    'amountWithGst' in obj &&
    typeof obj.amountWithGst === 'number'
  )
}

export default function ReceiptsReportPage() {
  const router = useRouter()
  const { data: session, status: authStatus } = useSession()
  const [receipts, setReceipts] = useState<PopulatedReceipt[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // Filters State
  const [startDate, setStartDate] = useState<string>('')
  const [endDate, setEndDate] = useState<string>('')
  const [vendors, setVendors] = useState<IVendor[]>([])
  const [selectedVendor, setSelectedVendor] = useState<string>('')
  const [grnNumberFilter, setGrnNumberFilter] = useState<string>('')
  const [selectedPaymentStatus, setSelectedPaymentStatus] = useState<string>('')

  const paymentStatuses = ['paid', 'partial', 'pending']

  const fetchVendors = useCallback(async () => {
    try {
      const response = await fetch('/api/suppliers')
      if (!response.ok) throw new Error('Failed to fetch vendors')
      const data = await response.json()
      console.log('Fetched vendors data:', data)
      setVendors(data || [])
    } catch (err) {
      console.error("Failed to fetch vendors:", err)
      toast.error('Could not load vendors for filtering.')
      setVendors([])
    }
  }, [])

  const fetchReceiptsReport = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    
    const params = new URLSearchParams()
    if (startDate) params.append('startDate', startDate)
    if (endDate) params.append('endDate', endDate)
    if (selectedVendor) params.append('vendorId', selectedVendor)
    if (grnNumberFilter) params.append('grnNumber', grnNumberFilter.trim())
    if (selectedPaymentStatus) params.append('paymentStatus', selectedPaymentStatus)

    try {
      const response = await fetch(`/api/receipts?${params.toString()}`, { headers: { 'Cache-Control': 'no-cache' } })
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || errorData.message || 'Failed to fetch receipts data')
      }
      const data = await response.json()
      setReceipts(data)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred'
      setError(errorMessage)
      toast.error(`Failed to load report: ${errorMessage}`)
      setReceipts([])
    } finally {
      setIsLoading(false)
    }
  }, [startDate, endDate, selectedVendor, grnNumberFilter, selectedPaymentStatus])

  useEffect(() => {
    if (authStatus === 'authenticated') {
      fetchReceiptsReport()
      fetchVendors()
    } else if (authStatus === 'unauthenticated') {
      toast.error('Please log in to view reports.')
      router.push('/auth/signin')
    }
  }, [authStatus, router, fetchReceiptsReport, fetchVendors])

  const handlePrint = () => window.print()

  if (authStatus === 'loading' || (isLoading && receipts.length === 0 && !error)) {
    return <div className="flex justify-center items-center min-h-[calc(100vh-200px)]"><LoadingSpinner size="lg" /></div>
  }

  // Calculate summary statistics
  const totalReceipts = receipts.length
  const paymentStatusCounts = receipts.reduce((acc, receipt) => {
    let status = 'pending'
    const dispatch = receipt.materialDispatch
    
    if (isPopulatedMaterialDispatch(dispatch)) {
      const poDetails = dispatch.purchaseOrder
      const totalAmount = poDetails.amountWithGst
      const totalPaid = poDetails.totalPaid || 0
      
      if (totalPaid >= totalAmount) {
        status = 'paid'
      } else if (totalPaid > 0) {
        status = 'partial'
      }
    }

    acc[status] = (acc[status] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  return (
    <div className="min-h-screen bg-gray-50 py-6 sm:py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col sm:flex-row justify-between items-center gap-4 print:hidden">
          <div>
            <Link href="/reports" className="flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-800 mb-2">
              <ChevronLeftIcon className="mr-2 h-5 w-5" /> Back to Reports
            </Link>
            <h1 className="text-2xl font-semibold text-gray-900">Material Receipts Report</h1>
          </div>
          <button type="button" onClick={handlePrint} className="inline-flex items-center gap-x-1.5 rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">
            <PrinterIcon className="-ml-0.5 h-5 w-5" aria-hidden="true" /> Print Report
          </button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="bg-blue-500 rounded-md p-3">
                    <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                  </div>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Total Receipts</dt>
                    <dd className="text-lg font-semibold text-gray-900">{totalReceipts}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="bg-green-500 rounded-md p-3">
                    <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Paid</dt>
                    <dd className="text-lg font-semibold text-gray-900">{paymentStatusCounts['paid'] || 0}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="bg-yellow-500 rounded-md p-3">
                    <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Partial</dt>
                    <dd className="text-lg font-semibold text-gray-900">{paymentStatusCounts['partial'] || 0}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="bg-red-500 rounded-md p-3">
                    <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Pending</dt>
                    <dd className="text-lg font-semibold text-gray-900">{paymentStatusCounts['pending'] || 0}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white shadow rounded-lg p-6 mb-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 items-end">
            <div>
              <label htmlFor="startDate" className="block text-sm font-medium text-gray-700">Receipt Start Date</label>
              <input
                type="date"
                id="startDate"
                name="startDate"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
              />
            </div>
            <div>
              <label htmlFor="endDate" className="block text-sm font-medium text-gray-700">Receipt End Date</label>
              <input
                type="date"
                id="endDate"
                name="endDate"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
              />
            </div>
            <div>
              <label htmlFor="vendor" className="block text-sm font-medium text-gray-700">Vendor</label>
              <select
                id="vendor"
                name="vendor"
                value={selectedVendor}
                onChange={(e) => setSelectedVendor(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
              >
                <option value="">All Vendors</option>
                {vendors.map((vendor) => (
                  <option key={vendor._id} value={vendor._id}>{vendor.vendorName}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="grnNumberFilter" className="block text-sm font-medium text-gray-700">GRN Number</label>
              <input
                type="text"
                id="grnNumberFilter"
                name="grnNumberFilter"
                value={grnNumberFilter}
                onChange={(e) => setGrnNumberFilter(e.target.value)}
                placeholder="Enter GRN number"
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
              />
            </div>
            <div>
              <label htmlFor="paymentStatus" className="block text-sm font-medium text-gray-700">Payment Status</label>
              <select
                id="paymentStatus"
                name="paymentStatus"
                value={selectedPaymentStatus}
                onChange={(e) => setSelectedPaymentStatus(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
              >
                <option value="">All Statuses</option>
                {paymentStatuses.map((status) => (
                  <option key={status} value={status}>{status.charAt(0).toUpperCase() + status.slice(1)}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-start-auto md:col-start-auto lg:col-start-5">
              <button
                onClick={fetchReceiptsReport}
                disabled={isLoading}
                className="w-full items-center justify-center rounded-md bg-green-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-green-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 disabled:opacity-50"
              >
                {isLoading ? <LoadingSpinner size="sm" /> : 'Apply Filters'}
              </button>
            </div>
          </div>
        </div>

        {/* Error Messages */}
        {(isLoading && receipts.length === 0 && error) && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md my-4">
            <p className="font-bold">Error loading initial report:</p>
            <p>{error}</p>
          </div>
        )}
        
        {(!isLoading && error) && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md my-4">
            <p className="font-bold">Error loading report:</p>
            <p>{error}</p>
            <button onClick={fetchReceiptsReport} className="mt-2 text-sm text-red-600 hover:underline">Try again</button>
          </div>
        )}

        {/* Receipts Table */}
        <div className="bg-white shadow rounded-lg overflow-hidden print-container">
          <style jsx global>{`
            @media print {
              body * { visibility: hidden; }
              .print-container, .print-container * { visibility: visible; }
              .print-container { position: absolute; left: 0; top: 0; width: 100%; margin: 0; padding: 0; }
              table { width: 100% !important; font-size: 9pt !important; }
              th, td { padding: 3px 6px !important; word-break: break-word; }
              .no-print { display: none !important; }
            }
          `}</style>
          <table className="min-w-full divide-y divide-gray-300">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="py-2.5 pl-3 pr-2 text-left text-xs font-semibold text-gray-900 sm:pl-4">Sr. No.</th>
                <th scope="col" className="py-2.5 pl-3 pr-2 text-left text-xs font-semibold text-gray-900 sm:pl-4">GRN Number</th>
                <th scope="col" className="px-2 py-2.5 text-left text-xs font-semibold text-gray-900">PO Number</th>
                <th scope="col" className="px-2 py-2.5 text-left text-xs font-semibold text-gray-900">Custom PO</th>
                <th scope="col" className="px-2 py-2.5 text-left text-xs font-semibold text-gray-900">PO Date</th>
                <th scope="col" className="px-2 py-2.5 text-left text-xs font-semibold text-gray-900">Vendor</th>
                <th scope="col" className="px-2 py-2.5 text-left text-xs font-semibold text-gray-900">Received By</th>
                <th scope="col" className="px-2 py-2.5 text-left text-xs font-semibold text-gray-900">Received Date</th>
                <th scope="col" className="px-2 py-2.5 text-right text-xs font-semibold text-gray-900">Amount (GST)</th>
                <th scope="col" className="px-2 py-2.5 text-left text-xs font-semibold text-gray-900">Payment Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {receipts.map((receipt, index) => {
                const dispatch = receipt.materialDispatch
                let paymentStatus = 'Pending'
                let statusColor = 'bg-gray-100 text-gray-800'
                
                if (isPopulatedMaterialDispatch(dispatch)) {
                  const poDetails = dispatch.purchaseOrder
                  const totalAmount = poDetails.amountWithGst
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
                  <tr key={receipt._id.toString()} className="hover:bg-gray-50">
                    <td className="whitespace-nowrap py-2 pl-3 pr-2 text-xs text-gray-700 sm:pl-4">{index + 1}</td>
                    <td className="whitespace-nowrap py-2 pl-3 pr-2 text-xs text-gray-700 sm:pl-4">{receipt.grnNumber}</td>
                    <td className="whitespace-nowrap px-2 py-2 text-xs text-gray-500">{getPoNumber(receipt)}</td>
                    <td className="whitespace-nowrap px-2 py-2 text-xs text-gray-500">{getCustomPoNumber(receipt)}</td>
                    <td className="whitespace-nowrap px-2 py-2 text-xs text-gray-500">{getPoDate(receipt)}</td>
                    <td className="whitespace-nowrap px-2 py-2 text-xs text-gray-500">
                      {getVendorNameFromVendor(dispatch?.purchaseOrder?.vendor)}
                    </td>
                    <td className="whitespace-nowrap px-2 py-2 text-xs text-gray-500">{receipt.receivedBy}</td>
                    <td className="whitespace-nowrap px-2 py-2 text-xs text-gray-500">{format(new Date(receipt.receiptDate), 'dd/MM/yyyy')}</td>
                    <td className="whitespace-nowrap px-2 py-2 text-xs text-gray-500 text-right">
                      {isPopulatedMaterialDispatch(dispatch) && dispatch.purchaseOrder?.amountWithGst ? 
                        `₹${dispatch.purchaseOrder.amountWithGst.toLocaleString('en-IN')}` : 'N/A'}
                    </td>
                    <td className="whitespace-nowrap px-2 py-2">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColor}`}>
                        {paymentStatus}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {(!isLoading && !error && receipts.length === 0) && (
            <div className="text-center py-10">
              <p className="text-lg text-gray-500">No receipt data found for the selected criteria.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
} 