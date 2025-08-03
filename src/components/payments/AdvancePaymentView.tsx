import { format } from 'date-fns'
import { IAdvancePayment } from '@/models/AdvancePayment'
import { IPurchaseOrder } from '@/types/purchase-order'
import { ISupplier } from '@/models/Supplier'

// Extend IPurchaseOrder to ensure vendor is populated
interface PopulatedPurchaseOrder extends Omit<IPurchaseOrder, 'vendor'> {
  vendor: ISupplier
}

// Extend IAdvancePayment to ensure purchaseOrder is populated
interface PopulatedAdvancePayment extends Omit<IAdvancePayment, 'purchaseOrder'> {
  purchaseOrder: PopulatedPurchaseOrder
}

interface AdvancePaymentViewProps {
  payment: PopulatedAdvancePayment
}

export default function AdvancePaymentView({ payment }: AdvancePaymentViewProps) {
  // Calculate GST amount
  const gstAmount = payment.purchaseOrder.amountWithGst - payment.purchaseOrder.materials.reduce((sum, material) => sum + material.baseAmount, 0)
  const baseAmount = payment.purchaseOrder.materials.reduce((sum, material) => sum + material.baseAmount, 0)

  return (
    <div className="bg-white shadow sm:rounded-lg">
      <div className="px-4 py-5 sm:px-6">
        <h3 className="text-lg font-medium leading-6 text-gray-900">
          Advance Payment Details
        </h3>
      </div>
      <div className="border-t border-gray-200 px-4 py-5 sm:px-6">
        <dl className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
          <div>
            <dt className="text-sm font-medium text-gray-500">PO Number</dt>
            <dd className="mt-1 text-sm text-gray-900">
              {payment.purchaseOrder.poNo}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">Vendor</dt>
            <dd className="mt-1 text-sm text-gray-900">
              {payment.purchaseOrder.vendor.vendorName}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">Amount Paid</dt>
            <dd className="mt-1 text-sm text-gray-900">
              ₹{payment.advancePaidAmount.toFixed(2)}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">Payment Date</dt>
            <dd className="mt-1 text-sm text-gray-900">
              {format(new Date(payment.paymentDate), 'dd/MM/yyyy')}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-sm font-medium text-gray-500">PO Details</dt>
            <dd className="mt-1 text-sm text-gray-900">
              <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
                <div>
                  <span className="block text-xs text-gray-500">PO Date</span>
                  {format(new Date(payment.purchaseOrder.poDate), 'dd/MM/yyyy')}
                </div>
                <div>
                  <span className="block text-xs text-gray-500">Total Base Amount</span>
                  ₹{baseAmount.toFixed(2)}
                </div>
                <div>
                  <span className="block text-xs text-gray-500">GST Amount</span>
                  ₹{gstAmount.toFixed(2)}
                </div>
                <div>
                  <span className="block text-xs text-gray-500">Total Amount</span>
                  ₹{payment.purchaseOrder.amountWithGst.toFixed(2)}
                </div>
              </div>
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-sm font-medium text-gray-500">Vendor Details</dt>
            <dd className="mt-1 text-sm text-gray-900">
              <div className="grid grid-cols-1 gap-x-4 gap-y-4">
                <div>
                  <span className="block text-xs text-gray-500">Address</span>
                  <span className="block mt-1">
                    {payment.purchaseOrder.vendor.address}
                    {payment.purchaseOrder.vendor.city && `, ${payment.purchaseOrder.vendor.city}`}
                    {payment.purchaseOrder.vendor.state && `, ${payment.purchaseOrder.vendor.state}`}
                    {payment.purchaseOrder.vendor.country && `, ${payment.purchaseOrder.vendor.country}`}
                  </span>
                </div>
              </div>
            </dd>
          </div>
          {payment.remarks && (
            <div className="sm:col-span-2">
              <dt className="text-sm font-medium text-gray-500">Remarks</dt>
              <dd className="mt-1 text-sm text-gray-900">{payment.remarks}</dd>
            </div>
          )}
        </dl>
      </div>
    </div>
  )
} 