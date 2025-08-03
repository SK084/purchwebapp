'use client'

import { format } from 'date-fns'
import PaymentStatusBadge from './PaymentStatusBadge'
import PaymentTypeBadge from './PaymentTypeBadge'
import PaymentMethodBadge from './PaymentMethodBadge'

interface PaymentReceiptProps {
  payment: {
    _id: string
    purchaseOrderId: {
      poNo: string
      customPoNo?: string
    }
    vendorId: {
      name: string
      address?: string
      gstin?: string
    }
    paymentType: 'advance' | 'partial' | 'final'
    amount: number
    balanceAmount?: number
    paymentDate: string
    status: 'pending' | 'partial' | 'paid'
    paymentMethod?: string
    referenceNumber?: string
    remarks?: string
  }
  companyInfo?: {
    name: string
    address: string
    gstin?: string
    phone?: string
    email?: string
  }
  onPrint?: () => void
}

export default function PaymentReceipt({
  payment,
  companyInfo,
  onPrint,
}: PaymentReceiptProps) {
  return (
    <div className="bg-white shadow-lg rounded-lg p-8 max-w-2xl mx-auto">
      {/* Header */}
      <div className="border-b pb-6">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Payment Receipt</h2>
            <p className="text-sm text-gray-500">Receipt #{payment._id}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">Date</p>
            <p className="font-medium">
              {format(new Date(payment.paymentDate), 'MMM d, yyyy')}
            </p>
          </div>
        </div>
      </div>

      {/* Company Information */}
      {companyInfo && (
        <div className="mt-6 border-b pb-6">
          <h3 className="text-lg font-medium text-gray-900">From</h3>
          <div className="mt-2">
            <p className="font-medium">{companyInfo.name}</p>
            <p className="text-gray-600">{companyInfo.address}</p>
            {companyInfo.gstin && <p className="text-gray-600">GSTIN: {companyInfo.gstin}</p>}
            {companyInfo.phone && <p className="text-gray-600">Phone: {companyInfo.phone}</p>}
            {companyInfo.email && <p className="text-gray-600">Email: {companyInfo.email}</p>}
          </div>
        </div>
      )}

      {/* Payment Details */}
      <div className="mt-6 border-b pb-6">
        <h3 className="text-lg font-medium text-gray-900">Payment Details</h3>
        <div className="mt-4 grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-500">Purchase Order</p>
            <p className="font-medium">
              {payment.purchaseOrderId.customPoNo || payment.purchaseOrderId.poNo}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Vendor</p>
            <p className="font-medium">{payment.vendorId.name}</p>
            {payment.vendorId.address && (
              <p className="text-sm text-gray-600">{payment.vendorId.address}</p>
            )}
            {payment.vendorId.gstin && (
              <p className="text-sm text-gray-600">GSTIN: {payment.vendorId.gstin}</p>
            )}
          </div>
          <div>
            <p className="text-sm text-gray-500">Payment Type</p>
            <PaymentTypeBadge type={payment.paymentType} />
          </div>
          <div>
            <p className="text-sm text-gray-500">Status</p>
            <PaymentStatusBadge status={payment.status} />
          </div>
          {payment.paymentMethod && (
            <div>
              <p className="text-sm text-gray-500">Payment Method</p>
              <PaymentMethodBadge method={payment.paymentMethod} />
            </div>
          )}
          {payment.referenceNumber && (
            <div>
              <p className="text-sm text-gray-500">Reference Number</p>
              <p className="font-medium">{payment.referenceNumber}</p>
            </div>
          )}
        </div>
      </div>

      {/* Amount Details */}
      <div className="mt-6 border-b pb-6">
        <h3 className="text-lg font-medium text-gray-900">Amount Details</h3>
        <div className="mt-4">
          <div className="flex justify-between py-2">
            <span className="text-gray-600">Amount Paid</span>
            <span className="font-medium">₹{payment.amount.toLocaleString()}</span>
          </div>
          {payment.balanceAmount !== undefined && (
            <div className="flex justify-between py-2">
              <span className="text-gray-600">Balance Amount</span>
              <span className="font-medium">₹{payment.balanceAmount.toLocaleString()}</span>
            </div>
          )}
        </div>
      </div>

      {/* Remarks */}
      {payment.remarks && (
        <div className="mt-6 border-b pb-6">
          <h3 className="text-lg font-medium text-gray-900">Remarks</h3>
          <p className="mt-2 text-gray-600">{payment.remarks}</p>
        </div>
      )}

      {/* Print Button */}
      {onPrint && (
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onPrint}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            <svg
              className="-ml-1 mr-2 h-5 w-5"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
              />
            </svg>
            Print Receipt
          </button>
        </div>
      )}
    </div>
  )
} 