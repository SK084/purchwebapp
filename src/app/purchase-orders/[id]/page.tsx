'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'react-hot-toast'
import Link from 'next/link'
import PurchaseOrderView from '@/components/purchase-orders/PurchaseOrderView'
import LoadingSpinner from '@/components/common/LoadingSpinner'
import { formatCurrency } from '@/lib/utils'
import { IPurchaseOrder, PurchaseOrderStatus } from '@/types/purchase-order'
import { format } from 'date-fns'

interface Material {
  name: string
  description: string
  quantity: number
  unit: 'pcs' | 'kg' | 'm' | 'l' | 'mt' | 'box' | 'lot'
  baseAmount: number
  gstPercentage: number
  totalAmount: number
}

interface StatusHistoryEntry {
  status: string
  changedBy: {
    _id: string
    name: string
    email: string
  }
  changedAt: string
  comment?: string
}

interface PurchaseOrder {
  _id: string
  poNo: string
  customPoNo: string
  poDate: Date
  vendor: {
    _id: string
    vendorName: string
    vendorType: string
    address: string
    city: string
    state: string
    country: string
    contactPersons: Array<{
      name: string
      contactNo: string
      email: string
      remarks?: string
    }>
    typeOfMaterialSupply: string[]
    authorizedBrands: string[]
    gstin: string
    pincode: string
    bankDetails: {
      bankName: string
      accountNumber: string
      ifscCode: string
      branch: string
    }
    createdAt?: Date
    updatedAt?: Date
  }
  status: 'Draft' | 'Pending' | 'Approved' | 'Rejected' | 'Completed'
  deliveryDate: Date
  division: 'sugar' | 'sugar_beet' | 'power'
  qty: number
  unit: 'pcs' | 'kg' | 'm' | 'l' | 'mt' | 'box' | 'lot'
  materials: Material[]
  amountWithGst: number
  advanceAmount: number
  advancePercentage: number
  paymentTerm: '100_against_pi' | '100_against_delivery' | '100_against_pi_15_days_pdc' | '100_against_pi_30_days_pdc' | '100_against_pi_45_days_pdc' | '100_against_pi_60_days_pdc' | 'balance_against_pi' | 'balance_against_pi_10_pbg' | 'balance_against_pi_10_pdc'
  priority: 'high' | 'medium' | 'low'
  incoterms: string
  createdBy: string
  createdAt: Date
  updatedAt: Date
  deliveryPeriod: {
    value: number
    unit: 'days' | 'weeks'
  }
  calculationType: 'basic' | 'total'
  notificationSettings?: {
    emailNotifications: boolean
    notifyVendor: boolean
    additionalEmails?: string[]
  }
  statusHistory?: StatusHistoryEntry[]
}

function formatDate(date: Date | string) {
  if (!date) return 'N/A'
  const d = new Date(date)
  if (isNaN(d.getTime())) return 'Invalid Date'
  return format(d, 'dd-MM-yyyy')
}

function calculateTotalBaseAmount(materials: Material[]) {
  if (!Array.isArray(materials)) return 0
  return materials.reduce((sum, material) => {
    const baseAmount = Number(material.baseAmount) || 0
    const quantity = Number(material.quantity) || 0
    return sum + (baseAmount * quantity)
  }, 0)
}

export default function PurchaseOrderDetail({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [purchaseOrder, setPurchaseOrder] = useState<PurchaseOrder | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isUpdating, setIsUpdating] = useState(false)
  const [advancePaymentMade, setAdvancePaymentMade] = useState(false)
  const [paidAdvanceAmount, setPaidAdvanceAmount] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const fetchData = async () => {
    try {
      setIsLoading(true)
      setError(null)
      
      const response = await fetch(`/api/purchase-orders/${params.id}`)
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || errorData.details || 'Failed to fetch purchase order')
      }
      
      const data = await response.json()
      console.log('Fetched PO data:', data) // Debug log
      
      if (!data || !data._id) {
        throw new Error('Invalid purchase order data received')
      }

      setPurchaseOrder(data)
    } catch (error) {
      console.error('Error fetching purchase order:', error)
      setError(error instanceof Error ? error.message : 'Failed to fetch purchase order')
      toast.error('Error loading purchase order data')
    } finally {
      setIsLoading(false)
    }
  }

  const checkAdvancePayment = async () => {
    try {
      const response = await fetch(`/api/payments?poId=${params.id}`)
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || errorData.details || 'Failed to fetch payments')
      }

      const data = await response.json()
      console.log('Fetched payments data:', data) // Debug log
      
      // Ensure we have an array of payments
      const payments = Array.isArray(data) ? data : data.payments || []
      
      // Calculate total paid advance amount
      const totalPaidAdvance = payments
        .filter((payment: any) => 
          payment && 
          payment.paymentType === 'advance' && 
          payment.status === 'paid'
        )
        .reduce((sum: number, payment: any) => {
          const amount = typeof payment.amount === 'number' ? payment.amount : 0
          return sum + amount
        }, 0)
      
      console.log('Calculated advance payment:', totalPaidAdvance) // Debug log
      
      setPaidAdvanceAmount(totalPaidAdvance)
      setAdvancePaymentMade(totalPaidAdvance > 0)
    } catch (error) {
      console.error('Error checking advance payment:', error)
      toast.error('Failed to fetch payment information')
      // Set defaults in case of error
      setPaidAdvanceAmount(0)
      setAdvancePaymentMade(false)
    }
  }

  useEffect(() => {
    const loadData = async () => {
      await fetchData()
      await checkAdvancePayment()
    }
    
    if (params.id) {
      loadData()
    }
  }, [params.id])

  const handleStatusChange = async (newStatus: PurchaseOrderStatus, comment?: string) => {
    try {
      setIsUpdating(true)
      console.log('Sending status update:', {
        status: newStatus,
        comment: comment || ''
      });

      const response = await fetch(`/api/purchase-orders/${params.id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          status: newStatus,
          comment: comment || ''
        }),
      })

      const data = await response.json();

      if (!response.ok) {
        console.error('Status update failed:', data);
        const errorMessage = data.details?.[0]?.message || data.error || 'Failed to update status';
        throw new Error(errorMessage);
      }

      // Update the purchase order state immediately
      if (purchaseOrder) {
        setPurchaseOrder({
          ...purchaseOrder,
          status: newStatus,
          statusHistory: [
            ...(purchaseOrder.statusHistory || []),
            {
              status: newStatus,
              changedBy: data.changedBy,
              changedAt: new Date().toISOString(),
              comment: comment || ''
            }
          ]
        });
      }

      toast.success(`Status updated to ${newStatus}`)
      
      // Refresh data in the background
      fetchData().catch(error => {
        console.error('Error refreshing data:', error);
      });
    } catch (error) {
      console.error('Error updating status:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to update status')
    } finally {
      setIsUpdating(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <LoadingSpinner />
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Error Loading Purchase Order</h2>
          <p className="text-gray-600">{error}</p>
          <button
            onClick={() => fetchData()}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  if (!purchaseOrder) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Purchase Order Not Found</h2>
          <Link
            href="/purchase-orders"
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 inline-block"
          >
            Back to Purchase Orders
          </Link>
        </div>
      </div>
    )
  }

  const totalBaseAmount = calculateTotalBaseAmount(purchaseOrder.materials);
  const advanceAmount = (totalBaseAmount * purchaseOrder.advancePercentage) / 100;
  const balanceAmount = purchaseOrder.amountWithGst - paidAdvanceAmount;

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-[210mm] mx-auto bg-white shadow-lg my-8">
        {/* Print Header */}
        <div className="hidden print:block text-center py-4 border-b">
          <h1 className="text-2xl font-bold">Purchase Order</h1>
        </div>

        {/* Action Buttons */}
        <div className="print:hidden p-4 bg-gray-50 border-b">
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
            <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
              purchaseOrder.status === 'Completed' ? 'bg-green-100 text-green-800' :
              purchaseOrder.status === 'Approved' ? 'bg-blue-100 text-blue-800' :
              purchaseOrder.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' :
              purchaseOrder.status === 'Rejected' ? 'bg-red-100 text-red-800' :
              'bg-gray-100 text-gray-800'
            }`}>
              {purchaseOrder.status}
            </span>
          </div>
        </div>

        {/* Main Content */}
        <div className="p-8">
          {/* Header Section */}
          <div className="grid grid-cols-2 gap-8 mb-6">
            <div>
              <h2 className="text-lg font-semibold mb-1.5">Company Details</h2>
              <div className="text-sm leading-tight space-y-0.5 text-gray-700">
                <p className="font-medium">Company Name</p>
                <p>Address Line 1</p>
                <p>Address Line 2</p>
                <p>City, State, PIN</p>
                <p>GSTIN: XXXXXX</p>
              </div>
            </div>
            <div className="text-right">
              <h2 className="text-lg font-semibold mb-1.5">Purchase Order</h2>
              <div className="text-sm leading-tight space-y-0.5 text-gray-700">
                <p><span className="font-medium">PO No:</span> {purchaseOrder.poNo}</p>
                <p><span className="font-medium">Date:</span> {formatDate(purchaseOrder.poDate)}</p>
                <p><span className="font-medium">Custom PO:</span> {purchaseOrder.customPoNo || '-'}</p>
              </div>
            </div>
          </div>

          {/* Vendor Details */}
          <div className="mb-6">
            <h2 className="text-lg font-semibold mb-1.5">Vendor Details</h2>
            <div className="grid grid-cols-2 gap-8">
              <div className="text-sm leading-tight space-y-0.5 text-gray-700">
                <p className="font-medium">{purchaseOrder.vendor.vendorName}</p>
                <p>{purchaseOrder.vendor.address}</p>
                <p>{purchaseOrder.vendor.city}, {purchaseOrder.vendor.state}, {purchaseOrder.vendor.pincode}</p>
                <p>GSTIN: {purchaseOrder.vendor.gstin}</p>
              </div>
              <div className="text-sm leading-tight space-y-0.5 text-gray-700">
                <p className="font-medium">Contact Person</p>
                {purchaseOrder.vendor.contactPersons && purchaseOrder.vendor.contactPersons.length > 0 ? (
                  <>
                    <p>{purchaseOrder.vendor.contactPersons[0].name || 'N/A'}</p>
                    <p>Phone: {purchaseOrder.vendor.contactPersons[0].contactNo || 'N/A'}</p>
                    <p>Email: {purchaseOrder.vendor.contactPersons[0].email || 'N/A'}</p>
                  </>
                ) : (
                  <p>No contact person details available</p>
                )}
              </div>
            </div>
          </div>

          {/* Materials Table */}
          <div className="mb-6">
            <h2 className="text-lg font-semibold mb-1.5">Materials</h2>
            <div className="overflow-x-auto">
              <table className="min-w-full border text-sm">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="border px-2 py-1 text-left align-top w-1/4">Material</th>
                    <th className="border px-2 py-1 text-center align-top w-1/12">Qty</th>
                    <th className="border px-2 py-1 text-center align-top w-1/12">Unit</th>
                    <th className="border px-2 py-1 text-right align-top w-1/12">Rate</th>
                    <th className="border px-2 py-1 text-right align-top w-1/12">Base Amt</th>
                    <th className="border px-2 py-1 text-center align-middle w-1/12">GST%</th>
                    <th className="border px-2 py-1 text-right align-top w-1/12">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {purchaseOrder.materials.map((material, index) => {
                    const materialBaseAmount = material.quantity * material.baseAmount;
                    return (
                      <tr key={index}>
                        <td className="border px-2 py-1 text-left align-top">
                          <div className="font-medium text-sm">{material.name}</div>
                        </td>
                        <td className="border px-2 py-1 text-center align-top">{material.quantity}</td>
                        <td className="border px-2 py-1 text-center align-top">{material.unit}</td>
                        <td className="border px-2 py-1 text-right align-top whitespace-nowrap">{formatCurrency(material.baseAmount)}</td>
                        <td className="border px-2 py-1 text-right align-top whitespace-nowrap">{formatCurrency(materialBaseAmount)}</td>
                        <td className="border px-2 py-1 text-center align-middle">{material.gstPercentage}%</td>
                        <td className="border px-2 py-1 text-right align-top whitespace-nowrap">{formatCurrency(material.totalAmount)}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-gray-50 font-semibold">
                    <td colSpan={4} className="border px-2 py-1 text-right">Total Base Amount:</td>
                    <td className="border px-2 py-1 text-right whitespace-nowrap">{formatCurrency(totalBaseAmount)}</td>
                    <td className="border px-2 py-1 text-center">Total</td>
                    <td className="border px-2 py-1 text-right whitespace-nowrap">{formatCurrency(purchaseOrder.amountWithGst)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Amount Details and Order Details */}
          <div className="mb-6">
            <div className="grid grid-cols-2 gap-8">
              {/* Order Details */}
              <div>
                <h2 className="text-lg font-semibold mb-1.5">Order Details</h2>
                <div className="text-sm leading-tight space-y-0.5">
                  <div className="flex justify-between items-center py-0.5 border-b">
                    <span className="font-medium">Delivery Date</span>
                    <span>{formatDate(purchaseOrder.deliveryDate)}</span>
                  </div>
                  <div className="flex justify-between items-center py-0.5 border-b">
                    <span className="font-medium">Payment Terms</span>
                    <span>{purchaseOrder.paymentTerm}</span>
                  </div>
                  <div className="flex justify-between items-center py-0.5 border-b">
                    <span className="font-medium">Division</span>
                    <span>{purchaseOrder.division}</span>
                  </div>
                  <div className="flex justify-between items-center py-0.5 border-b">
                    <span className="font-medium">Priority</span>
                    <span>{purchaseOrder.priority}</span>
                  </div>
                </div>
              </div>

              {/* Amount Details */}
              <div>
                <h2 className="text-lg font-semibold mb-1.5">Amount Details</h2>
                <div className="text-sm leading-tight space-y-0.5">
                  <div className="flex justify-between items-center py-0.5 border-b">
                    <span className="font-medium">Total Base Amount</span>
                    <span>{formatCurrency(totalBaseAmount)}</span>
                  </div>
                  <div className="flex justify-between items-center py-0.5 border-b">
                    <span className="font-medium">Advance Percentage</span>
                    <span>{purchaseOrder.advancePercentage}%</span>
                  </div>
                  <div className="flex justify-between items-center py-0.5 border-b">
                    <span className="font-medium">Advance Amount</span>
                    <span>{formatCurrency(advanceAmount)}</span>
                  </div>
                  <div className="flex justify-between items-center py-0.5 border-b">
                    <span className="font-medium">Total Amount with GST</span>
                    <span>{formatCurrency(purchaseOrder.amountWithGst)}</span>
                  </div>
                  <div className="flex justify-between items-center py-0.5 border-b">
                    <span className="font-medium">Paid Advance Amount</span>
                    <span>{formatCurrency(paidAdvanceAmount)}</span>
                  </div>
                  <div className="flex justify-between items-center py-0.5 border-b">
                    <span className="font-medium">Balance Amount</span>
                    <div className="flex flex-col items-end">
                      <span className={balanceAmount < 0 ? 'text-red-600' : ''}>
                        {formatCurrency(balanceAmount)}
                      </span>
                      {paidAdvanceAmount === 0 ? (
                        <span className="text-xs text-yellow-600 mt-0.5">(No advance payment made)</span>
                      ) : paidAdvanceAmount < advanceAmount ? (
                        <span className="text-xs text-yellow-600 mt-0.5">(Partial advance payment made)</span>
                      ) : (
                        <span className="text-xs text-green-600 mt-0.5">(Full advance payment made)</span>
                      )}
                    </div>
                  </div>
                  {balanceAmount < 0 && (
                    <div className="text-xs text-red-600 mt-0.5">
                      Note: Balance amount is negative. Please verify the advance payment details.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Terms and Conditions */}
          <div className="mb-6">
            <h2 className="text-lg font-semibold mb-1.5">Terms and Conditions</h2>
            <div className="text-sm leading-tight space-y-0.5 text-gray-700">
              <p>1. Delivery must be made on or before the specified delivery date.</p>
              <p>2. All materials must meet the specified quality standards.</p>
              <p>3. Payment will be made as per the agreed payment terms.</p>
              <p>4. Any delay in delivery may result in penalties.</p>
            </div>
          </div>

          {/* Status Update Section */}
          <div className="print:hidden">
            <h2 className="text-lg font-semibold mb-1.5">Update Status</h2>
            <div className="bg-white rounded-lg border p-4">
              <form onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const status = formData.get('status') as string;
                const comment = formData.get('comment') as string;
                
                // Validate status before sending
                if (!['Draft', 'Pending', 'Approved', 'Rejected', 'Completed'].includes(status)) {
                  toast.error('Invalid status value');
                  return;
                }
                
                handleStatusChange(status as PurchaseOrderStatus, comment);
                // Clear the comment field after submission
                e.currentTarget.reset();
              }}>
                <div className="space-y-3">
                  <div>
                    <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-1">
                      Status
                    </label>
                    <select
                      id="status"
                      name="status"
                      className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                      defaultValue={purchaseOrder.status}
                      required
                    >
                      <option value="Draft">Draft</option>
                      <option value="Pending">Pending</option>
                      <option value="Approved">Approved</option>
                      <option value="Rejected">Rejected</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="comment" className="block text-sm font-medium text-gray-700 mb-1">
                      Comment
                    </label>
                    <textarea
                      id="comment"
                      name="comment"
                      rows={2}
                      className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                      placeholder="Add a comment (optional)"
                    />
                  </div>

                  <div>
                    <button
                      type="submit"
                      disabled={isUpdating}
                      className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                    >
                      {isUpdating ? (
                        <>
                          <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Updating...
                        </>
                      ) : (
                        'Update Status'
                      )}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
} 