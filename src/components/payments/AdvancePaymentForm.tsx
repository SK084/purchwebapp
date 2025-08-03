import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { IAdvancePayment } from '@/models/AdvancePayment'
import { IPurchaseOrder } from '@/types/purchase-order'
import { ISupplier } from '@/models/Supplier'

// Extend IPurchaseOrder to ensure vendor is populated
interface PopulatedPurchaseOrder extends Omit<IPurchaseOrder, 'vendor'> {
  vendor: ISupplier
}

const advancePaymentSchema = z.object({
  purchaseOrder: z.string().min(1, 'Purchase Order is required'),
  advancePaidAmount: z.number().min(0, 'Amount must be greater than 0'),
  paymentDate: z.string().min(1, 'Payment date is required'),
  remarks: z.string().optional(),
})

type AdvancePaymentFormData = z.infer<typeof advancePaymentSchema>

interface AdvancePaymentFormProps {
  initialData?: Partial<IAdvancePayment>
  purchaseOrders: (PopulatedPurchaseOrder & { _id: string })[]
  onSubmit: (data: AdvancePaymentFormData) => Promise<void>
  isSubmitting?: boolean
}

export default function AdvancePaymentForm({
  initialData,
  purchaseOrders,
  onSubmit,
  isSubmitting = false,
}: AdvancePaymentFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<AdvancePaymentFormData>({
    resolver: zodResolver(advancePaymentSchema),
    defaultValues: {
      purchaseOrder: initialData?.purchaseOrder?.toString() || '',
      advancePaidAmount: initialData?.advancePaidAmount || 0,
      paymentDate: initialData?.paymentDate
        ? new Date(initialData.paymentDate).toISOString().split('T')[0]
        : new Date().toISOString().split('T')[0],
      remarks: initialData?.remarks || '',
    },
  })

  const selectedPOId = watch('purchaseOrder')
  const selectedPO = purchaseOrders.find((po) => po._id === selectedPOId)

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Purchase Order
          </label>
          <select
            {...register('purchaseOrder')}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
          >
            <option value="">Select Purchase Order</option>
            {purchaseOrders.map((po) => (
              <option key={po._id} value={po._id}>
                {po.poNo} - {po.vendor.vendorName}
              </option>
            ))}
          </select>
          {errors.purchaseOrder && (
            <p className="mt-1 text-sm text-red-600">{errors.purchaseOrder.message}</p>
          )}
        </div>

        {selectedPO && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Maximum Advance Amount
              </label>
              <p className="mt-1 text-sm text-gray-900">
                ₹{(selectedPO.advanceAmount || 0).toFixed(2)}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                ({selectedPO.advancePercentage || 0}% of ₹{selectedPO.amountWithGst.toFixed(2)})
              </p>
            </div>

            <div className="md:col-span-2">
              <div className="rounded-md bg-gray-50 p-4">
                <h4 className="text-sm font-medium text-gray-900">Purchase Order Details</h4>
                <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <dt className="text-xs text-gray-500">Vendor</dt>
                    <dd className="text-sm text-gray-900">{selectedPO.vendor.vendorName}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-gray-500">PO Date</dt>
                    <dd className="text-sm text-gray-900">
                      {new Date(selectedPO.poDate).toLocaleDateString()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-gray-500">Total Amount</dt>
                    <dd className="text-sm text-gray-900">
                      ₹{selectedPO.amountWithGst.toFixed(2)}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700">
            Advance Paid Amount
          </label>
          <div className="relative mt-1 rounded-md shadow-sm">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <span className="text-gray-500 sm:text-sm">₹</span>
            </div>
            <input
              type="number"
              step="0.01"
              {...register('advancePaidAmount', { valueAsNumber: true })}
              className="block w-full rounded-md border-gray-300 pl-7 pr-12 focus:border-primary-500 focus:ring-primary-500"
              placeholder="0.00"
            />
          </div>
          {errors.advancePaidAmount && (
            <p className="mt-1 text-sm text-red-600">
              {errors.advancePaidAmount.message}
            </p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            Payment Date
          </label>
          <input
            type="date"
            {...register('paymentDate')}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
          />
          {errors.paymentDate && (
            <p className="mt-1 text-sm text-red-600">{errors.paymentDate.message}</p>
          )}
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700">
            Remarks
          </label>
          <textarea
            {...register('remarks')}
            rows={3}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
            placeholder="Add any additional notes or remarks..."
          />
          {errors.remarks && (
            <p className="mt-1 text-sm text-red-600">{errors.remarks.message}</p>
          )}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center rounded-md border border-transparent bg-primary-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50"
        >
          {isSubmitting ? 'Saving...' : 'Save Payment'}
        </button>
      </div>
    </form>
  )
} 