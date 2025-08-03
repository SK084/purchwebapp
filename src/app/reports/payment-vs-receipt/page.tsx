'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { ChevronLeftIcon, PrinterIcon } from '@heroicons/react/24/outline'
import { format } from 'date-fns'
import { toast } from 'react-hot-toast'
import LoadingSpinner from '@/components/common/LoadingSpinner'
import { PaymentSummaryStats } from '@/components/reports/PaymentSummaryStats'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'

interface Material {
  name: string
  quantity: number
}

interface PaymentDetail {
  _id: string
  poNo: string
  customPoNo?: string
  poDate?: string
  vendorName: string
  paymentDate: string
  status: string
  paymentType: string
  amount: number
  poAmount: number
  referenceNumber?: string
}

interface ReceiptDetail {
  _id: string
  poNo: string
  customPoNo?: string
  poDate?: string
  vendorName: string
  grnNumber: string
  receivedDate: string
  receivedBy: string
  status: string
  materials: Material[]
}

interface MonthlyDataItem {
  month: string
  payments: number
  receipts: number
}

interface PaymentVsReceiptData {
  payments: {
    totalAmount: number
    paidAmount: number
    pendingAmount: number
    completedCount: number
    partialCount: number
    pendingCount: number
    details: PaymentDetail[]
  }
  receipts: {
    totalCount: number
    completedCount: number
    partialCount: number
    pendingCount: number
    details: ReceiptDetail[]
  }
  monthlyData: MonthlyDataItem[]
}

interface PaymentDetailsTableProps {
  payments: PaymentDetail[]
}

interface ReceiptDetailsTableProps {
  receipts: ReceiptDetail[]
}

type PaymentSummary = {
  poNo: string
  vendorName: string
  customPoNo?: string
  poDate?: string
  advance: number
  partial: number
  final: number
  status: string
  poAmount: number
  referenceNumbers: Set<string>
}

function PaymentDetailsTable({ payments }: PaymentDetailsTableProps) {
  // Helper function to format currency with 2 decimal places
  const formatCurrency = (amount: number) => {
    return amount.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  // Group payments by PO to consolidate different payment types
  const paymentsByPO = payments.reduce((acc, payment) => {
    const key = `${payment.poNo}-${payment.vendorName}`
    if (!acc[key]) {
      acc[key] = {
        poNo: payment.poNo,
        vendorName: payment.vendorName || 'Unknown Vendor',
        advance: 0,
        partial: 0,
        final: 0,
        status: payment.status,
        poAmount: payment.poAmount || 0,
        referenceNumbers: new Set<string>()
      }
    }
    if (payment.paymentType === 'advance' || payment.paymentType === 'partial' || payment.paymentType === 'final') {
      acc[key][payment.paymentType] += payment.amount
    }
    if (payment.referenceNumber) {
      acc[key].referenceNumbers.add(payment.referenceNumber)
    }
    return acc
  }, {} as Record<string, PaymentSummary>)

  const consolidatedPayments = Object.values(paymentsByPO)
    .sort((a, b) => {
      const aNum = parseInt(a.poNo.replace(/\D/g, '')) || 0
      const bNum = parseInt(b.poNo.replace(/\D/g, '')) || 0
      return aNum - bNum
    })

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200">
      <table className="min-w-full divide-y divide-gray-200">
        <thead>
          <tr className="bg-gray-50">
            <th scope="col" className="py-2 px-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">No</th>
            <th scope="col" className="py-2 px-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">PO No</th>
            <th scope="col" className="py-2 px-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Custom PO No | PO Date</th>
            <th scope="col" className="py-2 px-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vendor</th>
            <th scope="col" className="py-2 px-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">PO Total</th>
            <th scope="col" className="py-2 px-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Advance</th>
            <th scope="col" className="py-2 px-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Partial</th>
            <th scope="col" className="py-2 px-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Final</th>
            <th scope="col" className="py-2 px-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Total Paid</th>
            <th scope="col" className="py-2 px-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Balance</th>
            <th scope="col" className="py-2 px-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
            <th scope="col" className="py-2 px-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ref#</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {consolidatedPayments.map((payment, index) => {
            const totalPaid = payment.advance + payment.partial + payment.final;
            const balance = Math.max(0, payment.poAmount - totalPaid);
            return (
              <tr key={`${payment.poNo}-${payment.vendorName}`} className="hover:bg-gray-50">
                <td className="py-2 px-3 whitespace-nowrap text-sm text-gray-500">{index + 1}</td>
                <td className="py-2 px-3 whitespace-nowrap text-sm font-medium text-gray-900">{payment.poNo}</td>
                <td className="py-2 px-3 whitespace-nowrap text-sm text-gray-500">
                  {payment.customPoNo ? `${payment.customPoNo} | ` : ''}
                  {payment.poDate ? format(new Date(payment.poDate), 'dd/MM/yyyy') : 'N/A'}
                </td>
                <td className="py-2 px-3 whitespace-nowrap text-sm text-gray-900">{payment.vendorName}</td>
                <td className="py-2 px-3 whitespace-nowrap text-sm text-gray-900 text-right font-medium">
                  ₹{formatCurrency(payment.poAmount)}
                </td>
                <td className="py-2 px-3 whitespace-nowrap text-sm text-gray-900 text-right">
                  {payment.advance > 0 ? `₹${formatCurrency(payment.advance)}` : '-'}
                </td>
                <td className="py-2 px-3 whitespace-nowrap text-sm text-gray-900 text-right">
                  {payment.partial > 0 ? `₹${formatCurrency(payment.partial)}` : '-'}
                </td>
                <td className="py-2 px-3 whitespace-nowrap text-sm text-gray-900 text-right">
                  {payment.final > 0 ? `₹${formatCurrency(payment.final)}` : '-'}
                </td>
                <td className="py-2 px-3 whitespace-nowrap text-sm text-gray-900 text-right font-medium">
                  ₹{formatCurrency(totalPaid)}
                </td>
                <td className="py-2 px-3 whitespace-nowrap text-sm text-right font-medium">
                  <span className={balance > 0 ? 'text-red-600' : 'text-green-600'}>
                    ₹{formatCurrency(balance)}
                  </span>
                </td>
                <td className="py-2 px-3 whitespace-nowrap text-center">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                    payment.status === 'paid' ? 'bg-green-100 text-green-800' :
                    payment.status === 'partial' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                  </span>
                </td>
                <td className="py-2 px-3 whitespace-nowrap text-sm text-gray-500">
                  {Array.from(payment.referenceNumbers).join(', ') || '-'}
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot className="bg-gray-50">
          <tr>
            <td colSpan={4} className="py-2 px-3 whitespace-nowrap text-sm font-medium text-gray-900">Total</td>
            <td className="py-2 px-3 whitespace-nowrap text-sm font-medium text-gray-900 text-right">
              ₹{formatCurrency(consolidatedPayments.reduce((sum, p) => sum + p.poAmount, 0))}
            </td>
            <td className="py-2 px-3 whitespace-nowrap text-sm font-medium text-gray-900 text-right">
              ₹{formatCurrency(consolidatedPayments.reduce((sum, p) => sum + p.advance, 0))}
            </td>
            <td className="py-2 px-3 whitespace-nowrap text-sm font-medium text-gray-900 text-right">
              ₹{formatCurrency(consolidatedPayments.reduce((sum, p) => sum + p.partial, 0))}
            </td>
            <td className="py-2 px-3 whitespace-nowrap text-sm font-medium text-gray-900 text-right">
              ₹{formatCurrency(consolidatedPayments.reduce((sum, p) => sum + p.final, 0))}
            </td>
            <td className="py-2 px-3 whitespace-nowrap text-sm font-medium text-gray-900 text-right">
              ₹{formatCurrency(consolidatedPayments.reduce((sum, p) => sum + p.advance + p.partial + p.final, 0))}
            </td>
            <td className="py-2 px-3 whitespace-nowrap text-sm font-medium text-gray-900 text-right">
              ₹{formatCurrency(consolidatedPayments.reduce((sum, p) => sum + Math.max(0, p.poAmount - (p.advance + p.partial + p.final)), 0))}
            </td>
            <td colSpan={2}></td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

function ReceiptDetailsTable({ receipts }: ReceiptDetailsTableProps) {
  return (
    <div className="mt-6 bg-white shadow-sm rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">No</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">GRN No</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">PO No</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Custom PO No | PO Date</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vendor</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Received Date</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Received By</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Materials</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {receipts.map((receipt, index) => (
              <tr key={receipt._id} className="hover:bg-gray-50">
                <td className="py-2 px-3 whitespace-nowrap text-sm text-gray-500">{index + 1}</td>
                <td className="py-2 px-3 whitespace-nowrap text-sm font-medium text-gray-900">{receipt.grnNumber}</td>
                <td className="py-2 px-3 whitespace-nowrap text-sm font-medium text-gray-900">{receipt.poNo}</td>
                <td className="py-2 px-3 whitespace-nowrap text-sm text-gray-500">
                  {receipt.customPoNo ? `${receipt.customPoNo} | ` : ''}
                  {receipt.poDate ? format(new Date(receipt.poDate), 'dd/MM/yyyy') : 'N/A'}
                </td>
                <td className="py-2 px-3 whitespace-nowrap text-sm text-gray-900">{receipt.vendorName}</td>
                <td className="py-2 px-3 whitespace-nowrap text-sm text-gray-500">
                  {format(new Date(receipt.receivedDate), 'dd/MM/yyyy')}
                </td>
                <td className="py-2 px-3 whitespace-nowrap text-sm text-gray-500">{receipt.receivedBy}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    receipt.status === 'completed' ? 'bg-green-100 text-green-800' :
                    receipt.status === 'partial' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {receipt.status.charAt(0).toUpperCase() + receipt.status.slice(1)}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-500">
                  <div className="max-w-xs truncate">
                    {receipt.materials.map(m => `${m.name} (${m.quantity})`).join(', ')}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Page() {
  const { data: session, status } = useSession()
  const [data, setData] = useState<PaymentVsReceiptData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [warning, setWarning] = useState<string | null>(null)
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'))
  const [activeTab, setActiveTab] = useState<'summary' | 'payments' | 'receipts'>('summary')

  const fetchData = async () => {
    setIsLoading(true)
    setError(null)
    setWarning(null)
    console.log('fetchData called. Selected month:', selectedMonth);
    try {
      const apiUrl = `/api/reports/payment-vs-receipt?month=${selectedMonth}`;
      console.log('Fetching data with URL:', apiUrl);
      const response = await fetch(apiUrl)
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to fetch report data')
      }
      const reportData = await response.json()
      if (reportData.warning) {
        setWarning(reportData.warning)
      }
      console.log('Fetched data:', reportData)
      setData(reportData)
    } catch (error) {
      console.error('Error fetching report data:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to load report data'
      setError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    console.log('useEffect triggered. Auth status:', status);
    if (status === 'authenticated') {
      fetchData()
    }
  }, [status, selectedMonth])

  const handlePrint = () => window.print()

  if (status === 'loading' || (isLoading && !data)) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <Link
              href="/reports"
              className="flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-800 mb-2"
            >
              <ChevronLeftIcon className="mr-2 h-5 w-5" />
              Back to Reports
            </Link>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="text-center">
              <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Report</h3>
              <p className="text-sm text-gray-500">{error}</p>
              <button
                onClick={fetchData}
                className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-4">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-4">
          <div className="flex justify-between items-center mb-4">
            <div>
              <Link
                href="/reports"
                className="flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-800 mb-1"
              >
                <ChevronLeftIcon className="mr-1 h-4 w-4" />
                Back to Reports
              </Link>
              <h1 className="text-xl font-semibold text-gray-900">Payment vs Receipt Analysis</h1>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <div>
                  <label htmlFor="month-select" className="block text-sm font-medium text-gray-700">Select Month</label>
                  <input
                    type="month"
                    id="month-select"
                    name="month-select"
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
                  />
                </div>
                <button
                  onClick={fetchData}
                  disabled={isLoading}
                  className="w-full items-center justify-center rounded-md bg-green-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-green-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 disabled:opacity-50"
                >
                  {isLoading ? <LoadingSpinner size="sm" /> : 'Apply Filters'}
                </button>
              </div>
              <button
                onClick={handlePrint}
                className="inline-flex items-center px-3 py-1.5 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                <PrinterIcon className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Warning Message */}
          {warning && (
            <div className="mb-4 rounded-md bg-yellow-50 p-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M8.485 3.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 3.495zM10 6a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 6zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-yellow-800">Note</h3>
                  <div className="mt-2 text-sm text-yellow-700">
                    <p>{warning}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Related Reports */}
          <div className="mt-4 mb-6">
            <Link
              href="/reports/payment-vs-dispatch"
              className="inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-800"
            >
              <span>View Payment vs Dispatch Report</span>
              <ChevronLeftIcon className="ml-1 h-4 w-4 rotate-180" />
            </Link>
          </div>

          {/* Enhanced Tab Navigation */}
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-4" aria-label="Tabs">
              {['summary', 'payments', 'receipts'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab as typeof activeTab)}
                  className={`${
                    activeTab === tab
                      ? 'border-indigo-500 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                  } whitespace-nowrap border-b-2 py-2 px-1 text-sm font-medium capitalize`}
                >
                  {tab}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        <div className="space-y-4">
          {activeTab === 'summary' && data && (
            <div className="space-y-4">
              {/* Payment Summary Stats */}
              <div className="bg-white rounded-lg shadow-sm p-4">
                <h3 className="text-base font-medium text-gray-900 mb-3">Payment Summary</h3>
                <PaymentSummaryStats
                  totalAmount={data.payments.totalAmount}
                  totalPaid={data.payments.paidAmount}
                  pendingAmount={data.payments.pendingAmount}
                />
              </div>

              {/* Status Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Payment Status */}
                <div className="bg-white rounded-lg shadow-sm p-4">
                  <h3 className="text-base font-medium text-gray-900 mb-3">Payment Status</h3>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-green-50 rounded-lg p-3">
                      <p className="text-xs text-green-600">Completed</p>
                      <p className="text-xl font-semibold text-green-700">{data.payments.completedCount}</p>
                    </div>
                    <div className="bg-yellow-50 rounded-lg p-3">
                      <p className="text-xs text-yellow-600">Partial</p>
                      <p className="text-xl font-semibold text-yellow-700">{data.payments.partialCount}</p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-xs text-gray-600">Pending</p>
                      <p className="text-xl font-semibold text-gray-700">{data.payments.pendingCount}</p>
                    </div>
                  </div>
                </div>

                {/* Receipt Status */}
                <div className="bg-white rounded-lg shadow-sm p-4">
                  <h3 className="text-base font-medium text-gray-900 mb-3">Receipt Status</h3>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-green-50 rounded-lg p-3">
                      <p className="text-xs text-green-600">Completed</p>
                      <p className="text-xl font-semibold text-green-700">{data.receipts.completedCount}</p>
                    </div>
                    <div className="bg-yellow-50 rounded-lg p-3">
                      <p className="text-xs text-yellow-600">Partial</p>
                      <p className="text-xl font-semibold text-yellow-700">{data.receipts.partialCount}</p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-xs text-gray-600">Pending</p>
                      <p className="text-xl font-semibold text-gray-700">{data.receipts.pendingCount}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Monthly Comparison Chart */}
              <div className="bg-white rounded-lg shadow-sm p-4">
                <h3 className="text-base font-medium text-gray-900 mb-3">Monthly Comparison</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="month" fontSize={12} tickMargin={8} />
                      <YAxis yAxisId="left" orientation="left" stroke="#8884d8" fontSize={12} />
                      <YAxis yAxisId="right" orientation="right" stroke="#82ca9d" fontSize={12} />
                      <Tooltip />
                      <Legend />
                      <Bar yAxisId="left" dataKey="payments" name="Payments (₹)" fill="#8884d8" radius={[4, 4, 0, 0]} />
                      <Bar yAxisId="right" dataKey="receipts" name="Receipts (Count)" fill="#82ca9d" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'payments' && data && (
            <div className="bg-white rounded-lg shadow-sm p-4">
              <h3 className="text-base font-medium text-gray-900 mb-3">Payment Details</h3>
              <PaymentDetailsTable payments={data.payments.details} />
            </div>
          )}

          {activeTab === 'receipts' && data && (
            <div className="bg-white rounded-lg shadow-sm p-4">
              <h3 className="text-base font-medium text-gray-900 mb-3">Receipt Details</h3>
              <ReceiptDetailsTable receipts={data.receipts.details} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export { Page as default } 