'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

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
    vendorName: string
    email: string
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
  priority: string
  materials: Material[]
  incoterms: string
}

export default function PrintPurchaseOrder({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [purchaseOrder, setPurchaseOrder] = useState<PurchaseOrder | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchPurchaseOrder()
  }, [params.id])

  const fetchPurchaseOrder = async () => {
    try {
      setIsLoading(true)
      setError(null)
      
      const response = await fetch(`/api/purchase-orders/${params.id}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        cache: 'no-store'
      })
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || `Failed to fetch purchase order: ${response.status}`)
      }

      const data = await response.json()
      
      if (!data || typeof data !== 'object') {
        throw new Error('Invalid purchase order data received')
      }

      // Ensure materials is an array and has the correct structure
      if (!Array.isArray(data.materials)) {
        data.materials = []
      }

      setPurchaseOrder(data)
    } catch (error: unknown) {
      console.error('Error loading purchase order:', error)
      if (error instanceof Error) {
        setError(error.message)
      } else {
        setError('Failed to load purchase order')
      }
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (!isLoading && !error && purchaseOrder) {
      window.print()
    }
  }, [isLoading, error, purchaseOrder])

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
              <h3 className="text-sm font-medium text-red-800">Error loading purchase order</h3>
              <p className="mt-2 text-sm text-red-700">{error}</p>
              <div className="mt-4 flex space-x-3">
                <button
                  onClick={() => {
                    setError(null)
                    fetchPurchaseOrder()
                  }}
                  className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-red-700 bg-red-100 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                >
                  Try again
                </button>
                <Link
                  href="/purchase-orders"
                  className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-gray-700 bg-gray-100 hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
                >
                  Back to List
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

  if (!purchaseOrder) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-yellow-800">Purchase Order Not Found</h3>
              <p className="mt-2 text-sm text-yellow-700">The requested purchase order could not be found.</p>
              <div className="mt-4">
                <Link
                  href="/purchase-orders"
                  className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-yellow-700 bg-yellow-100 hover:bg-yellow-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500"
                >
                  Back to List
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Calculate totals
  const totalBaseAmount = purchaseOrder.materials.reduce((sum, material) => sum + material.baseAmount, 0);
  const totalGSTAmount = purchaseOrder.materials.reduce((sum, material) => {
    const gst = material.totalAmount - material.baseAmount;
    return sum + gst;
  }, 0);
  const totalFinalAmount = purchaseOrder.amountWithGst; // This should be the same as the sum of material.totalAmount

  return (
    <div className="print-container">
      {/* Non-printable content */}
      <div className="no-print p-4 bg-gray-50 border-b">
        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              Print
            </button>
            <Link
              href="/purchase-orders"
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              Back
            </Link>
          </div>
          <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusBadgeClass(purchaseOrder.status)}`}>
            {purchaseOrder.status}
          </span>
        </div>
      </div>

      {/* Printable content */}
      <div className="print-content">
        <div className="p-4">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-lg font-bold">{purchaseOrder.poNo}</h2>
              <p className="text-sm text-gray-600">Custom PO: {purchaseOrder.customPoNo || '-'}</p>
            </div>
            <div className="text-right">
              <p className="text-sm">Date: {formatDate(purchaseOrder.poDate)}</p>
              <p className="text-sm">Delivery: {formatDate(purchaseOrder.deliveryDate)}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <h3 className="font-medium mb-2">Vendor Details</h3>
              <p className="text-sm">{purchaseOrder.vendor?.vendorName || '-'}</p>
              <p className="text-sm">Division: {purchaseOrder.division}</p>
              <p className="text-sm">Priority: {getPriorityLabel(purchaseOrder.priority)}</p>
            </div>
            <div>
              <h3 className="font-medium mb-2">Order Details</h3>
              <p className="text-sm">Total Amount: ₹{purchaseOrder.amountWithGst.toLocaleString()}</p>
              <p className="text-sm">Advance: {purchaseOrder.advancePercentage}% (₹{purchaseOrder.advanceAmount.toLocaleString()})</p>
              <p className="text-sm">Payment Terms: {getPaymentTermLabel(purchaseOrder.paymentTerm)}</p>
              <p className="text-sm">Incoterms: {purchaseOrder.incoterms}</p>
            </div>
          </div>

          <div className="mb-4">
            <h3 className="font-medium mb-2">Materials</h3>
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-50">
                  <th className="border p-2 text-left">Material</th>
                  <th className="border p-2 text-right">Qty</th>
                  <th className="border p-2 text-right">Unit</th>
                  <th className="border p-2 text-right">Base Amt</th>
                  <th className="border p-2 text-right">GST %</th>
                  <th className="border p-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {purchaseOrder.materials.map((material, index) => (
                  <tr key={index}>
                    <td className="border p-2">{material.name}</td>
                    <td className="border p-2 text-right">{material.quantity}</td>
                    <td className="border p-2 text-right">{material.unit}</td>
                    <td className="border p-2 text-right">₹{material.baseAmount.toLocaleString()}</td>
                    <td className="border p-2 text-right">{material.gstPercentage}%</td>
                    <td className="border p-2 text-right">₹{material.totalAmount.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={4} className="border p-2 text-right font-medium">Total Base Amount:</td>
                  <td colSpan={2} className="border p-2 text-right font-medium">₹{totalBaseAmount.toLocaleString()}</td>
                </tr>
                <tr>
                  <td colSpan={4} className="border p-2 text-right font-medium">Total GST Amount:</td>
                  <td colSpan={2} className="border p-2 text-right font-medium">₹{totalGSTAmount.toLocaleString()}</td>
                </tr>
                <tr>
                  <td colSpan={4} className="border p-2 text-right font-bold">Grand Total:</td>
                  <td colSpan={2} className="border p-2 text-right font-bold">₹{totalFinalAmount.toLocaleString()}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="mt-8 flex justify-between">
            <div className="text-center">
              <div className="border-t border-gray-400 pt-2">
                <p>Authorized Signatory</p>
              </div>
            </div>
            <div className="text-center">
              <div className="border-t border-gray-400 pt-2">
                <p>Vendor's Acceptance</p>
                <p className="text-sm">{purchaseOrder.vendor?.vendorName}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 1cm;
          }
          body {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
            background: white;
          }
          /* Hide all non-printable elements */
          body > *:not(.print-container),
          header,
          nav,
          .header,
          .navbar,
          .navigation,
          #header,
          #navbar,
          #navigation,
          .app-header,
          .main-header,
          .site-header {
            display: none !important;
          }
          .no-print {
            display: none !important;
          }
          /* Ensure print container takes full page */
          .print-container {
            position: absolute;
            left: 0;
            top: 0;
            width: 210mm;
            min-height: 297mm;
            margin: 0;
            padding: 0;
            background: white;
          }
          .print-content {
            width: 210mm;
            min-height: 297mm;
            position: relative;
            padding: 0 !important;
          }
          /* Table styles */
          table {
            width: 100% !important;
            font-size: 9pt !important;
            border-collapse: collapse !important;
            margin: 20px 0;
          }
          th {
            background-color: #000080 !important;
            color: white !important;
            font-weight: bold !important;
            padding: 8px !important;
            border: 1px solid #000080 !important;
          }
          td {
            padding: 6px !important;
            border: 1px solid #ddd !important;
            word-break: break-word;
          }
          /* Amount styling */
          .text-right {
            color: #000080;
            font-weight: 500;
          }
          /* Signature section */
          .signature-section {
            border-top: 2px solid #000080;
            margin-top: 40px;
            padding-top: 20px;
          }
          .signature-section p {
            color: #000080;
            font-weight: 500;
          }
          /* Ensure background colors print */
          .bg-gray-50 {
            background-color: #f8f9fa !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          /* Reset any layout styles that might affect printing */
          .container,
          .main-container,
          .app-container,
          .page-container {
            width: 100% !important;
            max-width: none !important;
            margin: 0 !important;
            padding: 0 !important;
          }
        }
      `}</style>
    </div>
  )
}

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

const formatDate = (dateString: string) => {
  const date = new Date(dateString)
  const day = date.getDate().toString().padStart(2, '0')
  const month = (date.getMonth() + 1).toString().padStart(2, '0')
  const year = date.getFullYear()
  return `${day}-${month}-${year}`
}

const getPriorityLabel = (priority: string) => {
  switch (priority) {
    case 'high':
      return 'High'
    case 'medium':
      return 'Medium'
    case 'low':
      return 'Low'
    default:
      return priority
  }
}

const getPaymentTermLabel = (paymentTerm: string) => {
  switch (paymentTerm) {
    case '100_against_pi':
      return '100% Against PI'
    case '100_against_delivery':
      return '100% Against Delivery'
    case '100_against_pi_15_days_pdc':
      return '100% Against PI 15 Days PDC'
    case '100_against_pi_30_days_pdc':
      return '100% Against PI 30 Days PDC'
    case '100_against_pi_45_days_pdc':
      return '100% Against PI 45 Days PDC'
    case '100_against_pi_60_days_pdc':
      return '100% Against PI 60 Days PDC'
    case 'balance_against_pi':
      return 'Balance Against PI'
    case 'balance_against_pi_10_pbg':
      return 'Balance Against PI Subject To Submission of cheque 10% PBG of Basic Value'
    case 'balance_against_pi_10_pdc':
      return 'Balance Against PI Subject To Submission of cheque 10% PDC of Basic Value'
    default:
      return paymentTerm
  }
} 