'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { toast } from 'react-hot-toast'
import {
  ChevronLeftIcon,
  PrinterIcon,
  ArrowPathIcon,
} from '@heroicons/react/24/outline'
import LoadingSpinner from '@/components/common/LoadingSpinner'

interface PurchaseOrder {
  id: string;
  poNumber: string;
  vendorName: string;
  materialName: string;
  quantity: number;
  unit: string;
  balancePaidAmount: number;
  balancePaymentDate: string | null;
  paymentStatus: 'pending' | 'partial' | 'completed';
  dispatchStatus: 'Dispatched' | 'Pending';
  receiptStatus: 'Received' | 'Pending';
  lastUpdated: string;
}

interface ApiResponse {
  purchaseOrders: PurchaseOrder[];
  totalBalancePaidAmount: number;
  debug?: {
    receipts: any[];
    receiptPOIds: string[];
    poStatuses: { poNo: string; id: string; status: string }[];
  };
  error?: string;
}

export default function PurchaseOrdersPaymentwisePage() {
  const { data: session, status } = useSession()
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([])
  const [totalBalancePaidAmount, setTotalBalancePaidAmount] = useState<number>(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedMonth, setSelectedMonth] = useState(() => {
    // Format current date as YYYY-MM
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    return `${year}-${month}`
  })

  const validateMonth = (month: string): boolean => {
    const dateFormatRegex = /^\d{4}-(?:0[1-9]|1[0-2])$/
    return dateFormatRegex.test(month)
  }

  const handleMonthChange = (newMonth: string) => {
    if (!validateMonth(newMonth)) {
      toast.error('Invalid date format. Please use YYYY-MM format (e.g., 2025-05)')
      return
    }
    setSelectedMonth(newMonth)
  }

  useEffect(() => {
    const fetchPurchaseOrders = async () => {
      try {
        if (!validateMonth(selectedMonth)) {
          throw new Error('Invalid date format. Please use YYYY-MM format (e.g., 2025-05)')
        }

        setError(null)
        setIsLoading(true)
        
        const response = await fetch(`/api/reports/purchase-orders/paymentwise?month=${selectedMonth}`)
        const responseText = await response.text()
        
        let data: ApiResponse
        try {
          data = JSON.parse(responseText)
          
          // Debug logging
          if (data.debug) {
            console.log('=== Debug Information ===')
            console.log('Material Receipts:', data.debug.receipts)
            console.log('POs with receipts:', data.debug.receiptPOIds)
            console.log('PO Statuses:', data.debug.poStatuses)
            console.log('=====================')
          }

        } catch (parseError) {
          console.error('JSON Parse Error:', parseError)
          throw new Error('Invalid response format from server')
        }
        
        if (!response.ok) {
          throw new Error(data.error || 'Failed to fetch purchase orders')
        }
        
        setPurchaseOrders(data.purchaseOrders)
        setTotalBalancePaidAmount(data.totalBalancePaidAmount)
      } catch (error) {
        console.error('Error fetching purchase orders:', error)
        const errorMessage = error instanceof Error ? error.message : 'Failed to load purchase orders'
        setError(errorMessage)
        toast.error(errorMessage)
      } finally {
        setIsLoading(false)
      }
    }

    if (status === 'authenticated') {
      fetchPurchaseOrders()
    }
  }, [status, selectedMonth])

  const handlePrint = () => {
    window.print()
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
      case 'Dispatched':
      case 'Received':
        return 'bg-green-100 text-green-800'
      case 'partial':
        return 'bg-yellow-100 text-yellow-800'
      case 'pending':
      case 'Pending':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusText = (status: string) => {
    // Don't transform Dispatched/Pending/Received as they're already in the correct format
    if (status === 'Dispatched' || status === 'Pending' || status === 'Received') {
      return status
    }
    
    switch (status) {
      case 'completed':
        return 'Paid'
      case 'partial':
        return 'Partial'
      case 'pending':
        return 'Pending'
      default:
    return status.charAt(0).toUpperCase() + status.slice(1)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-6 sm:py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <Link href="/reports" className="flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-800 mb-2">
            <ChevronLeftIcon className="mr-2 h-5 w-5" /> Back to Reports
          </Link>
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-semibold text-gray-900">Purchase Order Wise full Payment vs Dispatch & Receipt Report</h1>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <input
                  type="month"
                  id="month-filter"
                  value={selectedMonth}
                  onChange={(e) => handleMonthChange(e.target.value)}
                  className="block rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                  pattern="\d{4}-(?:0[1-9]|1[0-2])"
                  title="Please use YYYY-MM format (e.g., 2025-05)"
                />
                <button
                  onClick={handlePrint}
                  className="inline-flex items-center px-3 py-1.5 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  <PrinterIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Report Content */}
        <div className="bg-white shadow-sm rounded-lg">
          {isLoading ? (
            <div className="flex justify-center items-center p-8">
              <LoadingSpinner size="lg" />
            </div>
          ) : error ? (
            <div className="p-8 text-center">
              <p className="text-red-600 mb-4">{error}</p>
              <button
                onClick={() => setSelectedMonth(new Date().toISOString().slice(0, 7))}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                <ArrowPathIcon className="h-4 w-4 mr-2" />
                Retry
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <div className="inline-block min-w-full align-middle">
                <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th scope="col" className="py-2 pl-4 pr-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-12">
                          S.No.
                        </th>
                        <th scope="col" className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[120px]">
                          PO Number
                        </th>
                        <th scope="col" className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[150px]">
                          Vendor
                        </th>
                        <th scope="col" className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[150px]">
                          Material
                        </th>
                        <th scope="col" className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-24">
                          Quantity
                        </th>
                        <th scope="col" className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[120px]">
                          Balance Paid
                        </th>
                        <th scope="col" className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[120px]">
                          Payment Date
                        </th>
                        <th scope="col" className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-28">
                          Payment
                        </th>
                        <th scope="col" className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-28">
                          Dispatch
                        </th>
                        <th scope="col" className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-28">
                          Receipt
                        </th>
                        <th scope="col" className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-28">
                          Updated
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {purchaseOrders.length === 0 ? (
                        <tr>
                          <td colSpan={11} className="px-2 py-4 text-center text-sm text-gray-500">
                            No paid purchase orders found for the selected month
                          </td>
                        </tr>
                      ) : (
                        <>
                          {purchaseOrders.map((po, index) => (
                            <tr key={po.id} className="hover:bg-gray-50">
                              <td className="py-2 pl-4 pr-2 whitespace-nowrap text-sm text-gray-500 w-12">
                                {index + 1}
                              </td>
                              <td className="px-2 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                                {po.poNumber}
                              </td>
                              <td className="px-2 py-2 whitespace-nowrap text-sm text-gray-500">
                                {po.vendorName}
                              </td>
                              <td className="px-2 py-2 whitespace-nowrap text-sm text-gray-500">
                                {po.materialName}
                              </td>
                              <td className="px-2 py-2 whitespace-nowrap text-sm text-gray-500">
                                {po.quantity} {po.unit}
                              </td>
                              <td className="px-2 py-2 whitespace-nowrap text-sm text-gray-500">
                                ₹{po.balancePaidAmount?.toLocaleString('en-IN') || '0'}
                              </td>
                              <td className="px-2 py-2 whitespace-nowrap text-sm text-gray-500">
                                {po.balancePaymentDate ? new Date(po.balancePaymentDate).toLocaleDateString() : '-'}
                              </td>
                              <td className="px-2 py-2 whitespace-nowrap">
                                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(po.paymentStatus)}`}>
                                  {getStatusText(po.paymentStatus)}
                                </span>
                              </td>
                              <td className="px-2 py-2 whitespace-nowrap">
                                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(po.dispatchStatus)}`}>
                                  {getStatusText(po.dispatchStatus)}
                                </span>
                              </td>
                              <td className="px-2 py-2 whitespace-nowrap">
                                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(po.receiptStatus)}`}>
                                  {getStatusText(po.receiptStatus)}
                                </span>
                              </td>
                              <td className="px-2 py-2 whitespace-nowrap text-sm text-gray-500">
                                {new Date(po.lastUpdated).toLocaleDateString()}
                              </td>
                            </tr>
                          ))}
                          <tr className="bg-gray-50 font-semibold">
                            <td colSpan={5} className="px-2 py-3 text-right text-sm text-gray-900">
                              Total Balance Paid Amount:
                            </td>
                            <td className="px-2 py-3 whitespace-nowrap text-sm text-gray-900">
                              ₹{totalBalancePaidAmount.toLocaleString('en-IN')}
                            </td>
                            <td colSpan={5}></td>
                          </tr>
                        </>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}