'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'react-hot-toast'
import { PurchaseOrder, FormData } from '@/types/payment'

interface PaymentFormProps {
  purchaseOrder: PurchaseOrder
  paymentType: 'advance' | 'partial' | 'final'
  onSubmit: (data: FormData) => void
  onCancel: () => void
  initialFormData?: FormData
}

const paymentSchema = z.object({
  amount: z.number().min(0.01, 'Amount must be greater than 0'),
  paymentDate: z.string().min(1, 'Payment date is required'),
  paymentMethod: z.enum(['bank_transfer', 'cheque', 'cash', 'upi'], {
    required_error: 'Payment method is required'
  }),
  referenceNumber: z.string().optional(),
  remarks: z.string().optional(),
})

export default function PaymentForm({
  purchaseOrder,
  paymentType,
  onSubmit,
  onCancel,
  initialFormData
}: PaymentFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Calculate default values based on payment type and remaining balance
  const defaultAmount = initialFormData ? 
    initialFormData.amount : 
    paymentType === 'advance' 
      ? purchaseOrder.advanceAmount || 0
      : paymentType === 'final'
        ? (purchaseOrder.amountWithGst - (purchaseOrder.totalPaid || 0))
        : 0;

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch
  } = useForm<FormData>({
    resolver: zodResolver(paymentSchema),
    defaultValues: initialFormData || {
      paymentMethod: 'bank_transfer',
      paymentDate: new Date().toISOString().split('T')[0],
      amount: defaultAmount
    },
  })

  // Calculate maximum amount based on payment type
  const maxAmount = paymentType === 'advance'
    ? purchaseOrder.advanceAmount || 0
    : (purchaseOrder.amountWithGst - (purchaseOrder.totalPaid || 0))

  // Watch the amount field for validation
  const amount = watch('amount')

  // Log values for debugging
  console.log('PaymentForm: initialFormData prop', initialFormData);
  console.log('PaymentForm: defaultAmount', defaultAmount);
  console.log('PaymentForm: maxAmount', maxAmount);
  console.log('PaymentForm: watched amount', amount);

  // Validate amount against maximum
  useEffect(() => {
    if (amount > maxAmount) {
      setValue('amount', maxAmount)
    }
  }, [amount, maxAmount, setValue])

  const onFormSubmit = async (data: FormData) => {
    try {
      setIsSubmitting(true)
      
      // Validate amount against maximum
      if (data.amount > maxAmount) {
        throw new Error(`Amount cannot exceed ₹${maxAmount.toLocaleString()}`)
      }
      
      // Calculate balance amount
      const totalAmount = purchaseOrder.amountWithGst || 0;
      const totalPaid = purchaseOrder.totalPaid || 0;
      const balanceAmount = totalAmount - (totalPaid + data.amount);

      // Create payment data with all required fields
      const paymentData = {
        ...data,
        purchaseOrderId: purchaseOrder._id,
        vendorId: purchaseOrder.vendor._id,
        paymentType,
        status: 'paid',
        balanceAmount: Math.max(0, balanceAmount)
      }
      
      console.log('Submitting payment data:', JSON.stringify(paymentData, null, 2))

      // Submit payment
      await onSubmit(paymentData)
    } catch (error: any) {
      console.error('Payment submission error:', error)
      toast.error(error.message || 'Failed to create payment')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-6">
      {/* Amount */}
      <div>
        <label className="block text-sm font-medium text-gray-700">
          Amount (₹)
        </label>
        <input
          type="number"
          step="0.01"
          {...register('amount', { 
            valueAsNumber: true,
            max: {
              value: maxAmount,
              message: `Amount cannot exceed ₹${maxAmount.toLocaleString()}`
            }
          })}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
          disabled={isSubmitting}
          max={maxAmount}
          placeholder={`₹${maxAmount.toLocaleString()}`}
        />
        {errors.amount && (
          <p className="mt-1 text-sm text-red-600">{errors.amount.message}</p>
        )}
        <p className="mt-1 text-sm text-gray-500">
          {paymentType === 'advance' ? 'Advance amount' : 'Remaining balance'}: ₹{maxAmount.toLocaleString()}
        </p>
      </div>

      {/* Payment Date */}
      <div>
        <label className="block text-sm font-medium text-gray-700">
          Payment Date
        </label>
        <input
          type="date"
          {...register('paymentDate')}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
          disabled={isSubmitting}
        />
        {errors.paymentDate && (
          <p className="mt-1 text-sm text-red-600">{errors.paymentDate.message}</p>
        )}
      </div>

      {/* Payment Method */}
      <div>
        <label className="block text-sm font-medium text-gray-700">
          Payment Method
        </label>
        <select
          {...register('paymentMethod')}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
          disabled={isSubmitting}
        >
          <option value="bank_transfer">Bank Transfer</option>
          <option value="cheque">Cheque</option>
          <option value="cash">Cash</option>
          <option value="upi">UPI</option>
        </select>
        {errors.paymentMethod && (
          <p className="mt-1 text-sm text-red-600">{errors.paymentMethod.message}</p>
        )}
      </div>

      {/* Reference Number */}
      <div>
        <label className="block text-sm font-medium text-gray-700">
          Reference Number
        </label>
        <input
          type="text"
          {...register('referenceNumber')}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
          disabled={isSubmitting}
        />
        {errors.referenceNumber && (
          <p className="mt-1 text-sm text-red-600">{errors.referenceNumber.message}</p>
        )}
      </div>

      {/* Remarks */}
      <div>
        <label className="block text-sm font-medium text-gray-700">
          Remarks
        </label>
        <textarea
          {...register('remarks')}
          rows={3}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
          disabled={isSubmitting}
        />
        {errors.remarks && (
          <p className="mt-1 text-sm text-red-600">{errors.remarks.message}</p>
        )}
      </div>

      {/* Form Actions */}
      <div className="flex justify-end space-x-4">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50"
          disabled={isSubmitting}
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-md shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Saving...' : 'Save Payment'}
        </button>
      </div>
    </form>
  )
} 