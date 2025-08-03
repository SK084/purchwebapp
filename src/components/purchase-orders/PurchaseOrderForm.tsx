'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import DatePicker from 'react-datepicker'
import { addDays, addWeeks } from 'date-fns'
import "react-datepicker/dist/react-datepicker.css"
import { IPurchaseOrder } from '@/types/purchase-order'
import { ISupplier } from '@/types/supplier'
import { PlusIcon, XMarkIcon } from '@heroicons/react/24/outline'

const STATUS_OPTIONS = ['Draft', 'Pending', 'Approved', 'Rejected', 'Completed'] as const

const purchaseOrderSchema = z.object({
  poNo: z.string().min(1, 'PO Number is required'),
  poDate: z.date(),
  status: z.enum(STATUS_OPTIONS).default('Draft'),
  vendor: z.string().min(1, 'Vendor is required'),
  division: z.enum(['Sugar', 'Power', 'Sugar Beet']),
  priority: z.enum(['Low', 'Medium', 'High', 'Urgent']).default('Medium'),
  incoterms: z.enum(['EXW', 'FCA', 'CPT', 'CIP', 'DAP', 'DPU', 'DDP', 'FAS', 'FOB', 'CFR', 'CIF']),
  deliveryPeriod: z.object({
    value: z.number().min(1, 'Delivery period must be at least 1'),
    unit: z.enum(['days', 'weeks']),
  }),
  materials: z.string().min(1, 'Materials description is required'),
  qty: z.number().min(0, 'Quantity must be positive'),
  unit: z.enum(['KG', 'MT', 'GM', 'LTR', 'ML', 'MTR', 'CM', 'BOX', 'PCS', 'UNIT', 'LOT', 'SET']),
  baseAmount: z.number().min(0, 'Base amount must be positive'),
  gstPercentage: z.number().min(0, 'GST percentage must be positive'),
  amountWithGst: z.number().min(0, 'Amount with GST must be positive'),
  totalWithGst: z.number().min(0, 'Total with GST must be positive'),
  advancePercentage: z.number().min(0).max(100, 'Advance percentage must be between 0 and 100').nullish().default(0),
  advanceAmount: z.number().min(0, 'Advance amount must be positive').nullish().default(0),
  paymentTerm: z.string().min(1, 'Payment term is required'),
  deliveryDate: z.date(),
  notificationSettings: z.object({
    emailNotifications: z.boolean(),
    notifyVendor: z.boolean(),
    additionalEmails: z.array(z.string().email('Invalid email address')),
  }),
})

export type PurchaseOrderFormData = z.infer<typeof purchaseOrderSchema>

interface PurchaseOrderFormProps {
  initialData?: Partial<PurchaseOrderFormData>
  vendors: ISupplier[]
  onSubmit: (data: PurchaseOrderFormData) => Promise<void>
  isSubmitting?: boolean
}

const PAYMENT_TERMS = [
  { id: 1, value: '100% Against PI', label: '100% Against PI' },
  { id: 2, value: '100% Against Delivery', label: '100% Against Delivery' },
  { id: 3, value: '100% Against PI 15 Days PDC', label: '100% Against PI 15 Days PDC' },
  { id: 4, value: '100% Against PI 30 Days PDC', label: '100% Against PI 30 Days PDC' },
  { id: 5, value: '100% Against PI 45 Days PDC', label: '100% Against PI 45 Days PDC' },
  { id: 6, value: '100% Against PI 60 Days PDC', label: '100% Against PI 60 Days PDC' },
  { id: 7, value: 'Balance Against PI', label: 'Balance Against PI' },
  { 
    id: 8, 
    value: 'Balance Against PI Subject To Submission of cheque 10% PBG of Basic Value',
    label: 'Balance Against PI Subject To Submission of cheque 10% PBG of Basic Value'
  },
  {
    id: 9,
    value: 'Balance Against PI Subject To Submission of cheque 10% PDC of Basic Value',
    label: 'Balance Against PI Subject To Submission of cheque 10% PDC of Basic Value'
  }
] as const;

export default function PurchaseOrderForm({
  initialData,
  vendors,
  onSubmit,
  isSubmitting = false,
}: PurchaseOrderFormProps) {
  const [calculationMode, setCalculationMode] = useState<'basic' | 'total'>('basic')
  const [additionalEmail, setAdditionalEmail] = useState('')

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<PurchaseOrderFormData>({
    resolver: zodResolver(purchaseOrderSchema),
    defaultValues: {
      poNo: initialData?.poNo || '',
      poDate: initialData?.poDate ? new Date(initialData.poDate) : new Date(),
      status: initialData?.status || 'Draft',
      vendor: initialData?.vendor || '',
      division: initialData?.division || 'Sugar',
      priority: initialData?.priority || 'Medium',
      incoterms: initialData?.incoterms || 'FOB',
      deliveryPeriod: {
        value: initialData?.deliveryPeriod?.value || 30,
        unit: initialData?.deliveryPeriod?.unit || 'days',
      },
      materials: initialData?.materials || '',
      qty: initialData?.qty || 0,
      unit: initialData?.unit || 'KG',
      baseAmount: initialData?.baseAmount || 0,
      gstPercentage: initialData?.gstPercentage || 18,
      advancePercentage: 0,
      advanceAmount: 0,
      paymentTerm: initialData?.paymentTerm || '',
      deliveryDate: initialData?.deliveryDate ? new Date(initialData.deliveryDate) : addDays(new Date(), 30),
      notificationSettings: {
        emailNotifications: initialData?.notificationSettings?.emailNotifications ?? true,
        notifyVendor: initialData?.notificationSettings?.notifyVendor ?? true,
        additionalEmails: initialData?.notificationSettings?.additionalEmails || [],
      },
      totalWithGst: initialData?.totalWithGst || 0,
      amountWithGst: initialData?.amountWithGst || 0,
    },
  })

  const baseAmount = watch('baseAmount') || 0
  const gstPercentage = watch('gstPercentage') || 0
  const advancePercentage = watch('advancePercentage') || 0
  const totalWithGst = watch('totalWithGst') || 0

  // Calculate amounts based on mode
  useEffect(() => {
    if (calculationMode === 'basic') {
      // Calculate from base amount
      const gstAmt = baseAmount * (gstPercentage / 100)
      const total = baseAmount + gstAmt
      setValue('totalWithGst', total)
      setValue('amountWithGst', total)
      
      // Calculate advance amount only if advancePercentage is set
      if (advancePercentage > 0) {
        const advanceAmt = total * (advancePercentage / 100)
        setValue('advanceAmount', advanceAmt)
      }
    } else {
      // Calculate from total amount
      const baseAmt = totalWithGst / (1 + gstPercentage / 100)
      setValue('baseAmount', baseAmt)
      setValue('amountWithGst', totalWithGst)
      
      // Calculate advance amount only if advancePercentage is set
      if (advancePercentage > 0) {
        const advanceAmt = totalWithGst * (advancePercentage / 100)
        setValue('advanceAmount', advanceAmt)
      }
    }
  }, [calculationMode, baseAmount, gstPercentage, totalWithGst, advancePercentage, setValue])

  // Format amount to 2 decimal places
  const formatAmount = (amount: number) => {
    return amount.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })
  }

  // Watch poDate and deliveryPeriod to auto-calculate deliveryDate
  const poDate = watch('poDate')
  const deliveryPeriodValue = watch('deliveryPeriod.value')
  const deliveryPeriodUnit = watch('deliveryPeriod.unit')

  useEffect(() => {
    if (poDate && deliveryPeriodValue && deliveryPeriodUnit) {
      const newDeliveryDate = deliveryPeriodUnit === 'weeks' 
        ? addWeeks(poDate, deliveryPeriodValue)
        : addDays(poDate, deliveryPeriodValue)
      setValue('deliveryDate', newDeliveryDate)
    }
  }, [poDate, deliveryPeriodValue, deliveryPeriodUnit, setValue])

  const calculateDeliveryPeriod = (newDeliveryDate: Date) => {
    if (poDate && newDeliveryDate) {
      const diffInDays = Math.ceil((newDeliveryDate.getTime() - poDate.getTime()) / (1000 * 60 * 60 * 24))
      
      if (deliveryPeriodUnit === 'weeks') {
        const weeks = Math.ceil(diffInDays / 7)
        setValue('deliveryPeriod.value', weeks)
      } else {
        setValue('deliveryPeriod.value', diffInDays)
      }
    }
  }

  const handleAddEmail = () => {
    if (additionalEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(additionalEmail)) {
      const existingEmails = watch('notificationSettings.additionalEmails') || []
      setValue('notificationSettings.additionalEmails', [...existingEmails, additionalEmail])
      setAdditionalEmail('')
    }
  }

  const handleRemoveEmail = (index: number) => {
    const existingEmails = watch('notificationSettings.additionalEmails') || []
    setValue(
      'notificationSettings.additionalEmails',
      existingEmails.filter((_, i) => i !== index)
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-w-7xl mx-auto">
      {/* Basic Information */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <h2 className="text-lg font-semibold text-gray-900 border-b pb-3 mb-4">Basic Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* PO Details Group */}
          <div className="md:col-span-12">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="poNo" className="block text-sm font-medium text-gray-700">
                  PO Number <span className="text-red-500">*</span>
                </label>
                <div className="mt-1">
                  <input
                    type="text"
                    {...register('poNo')}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                    placeholder="Enter PO number"
                  />
                  {errors.poNo && (
                    <p className="mt-1 text-sm text-red-600">{errors.poNo.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="poDate" className="block text-sm font-medium text-gray-700">
                  PO Date <span className="text-red-500">*</span>
                </label>
                <div className="mt-1">
                  <DatePicker
                    selected={watch('poDate')}
                    onChange={(date) => setValue('poDate', date || new Date())}
                    dateFormat="dd-MM-yyyy"
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                  />
                  {errors.poDate && (
                    <p className="mt-1 text-sm text-red-600">{errors.poDate.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="priority" className="block text-sm font-medium text-gray-700">
                  Priority <span className="text-red-500">*</span>
                </label>
                <div className="mt-1">
                  <select
                    {...register('priority')}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                  {errors.priority && (
                    <p className="mt-1 text-sm text-red-600">{errors.priority.message}</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Vendor and Division Group */}
          <div className="md:col-span-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="vendor" className="block text-sm font-medium text-gray-700">
                  Vendor <span className="text-red-500">*</span>
                </label>
                <div className="mt-1">
                  <select
                    {...register('vendor')}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                  >
                    <option value="">Select a vendor</option>
                    {vendors.map((vendor) => (
                      <option key={vendor._id?.toString()} value={vendor._id?.toString()}>
                        {vendor.vendorName}
                      </option>
                    ))}
                  </select>
                  {errors.vendor && (
                    <p className="mt-1 text-sm text-red-600">{errors.vendor.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="division" className="block text-sm font-medium text-gray-700">
                  Division <span className="text-red-500">*</span>
                </label>
                <div className="mt-1">
                  <select
                    {...register('division')}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                  >
                    <option value="Sugar">Sugar</option>
                    <option value="Power">Power</option>
                    <option value="Sugar Beet">Sugar Beet</option>
                  </select>
                  {errors.division && (
                    <p className="mt-1 text-sm text-red-600">{errors.division.message}</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Incoterms */}
          <div className="md:col-span-4">
            <label htmlFor="incoterms" className="block text-sm font-medium text-gray-700">
              Incoterms <span className="text-red-500">*</span>
            </label>
            <div className="mt-1">
              <select
                {...register('incoterms')}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
              >
                <option value="EXW">EXW - Ex Works</option>
                <option value="FCA">FCA - Free Carrier</option>
                <option value="CPT">CPT - Carriage Paid To</option>
                <option value="CIP">CIP - Carriage & Insurance Paid To</option>
                <option value="DAP">DAP - Delivered At Place</option>
                <option value="DPU">DPU - Delivered At Place Unloaded</option>
                <option value="DDP">DDP - Delivered Duty Paid</option>
                <option value="FAS">FAS - Free Alongside Ship</option>
                <option value="FOB">FOB - Free On Board</option>
                <option value="CFR">CFR - Cost and Freight</option>
                <option value="CIF">CIF - Cost, Insurance & Freight</option>
              </select>
              {errors.incoterms && (
                <p className="mt-1 text-sm text-red-600">{errors.incoterms.message}</p>
              )}
            </div>
          </div>

          {/* Delivery Period and Date */}
          <div className="md:col-span-12">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="deliveryPeriod" className="block text-sm font-medium text-gray-700">
                  Delivery Period <span className="text-red-500">*</span>
                </label>
                <div className="mt-1 flex space-x-2">
                  <div className="flex-1">
                    <input
                      type="number"
                      min="1"
                      {...register('deliveryPeriod.value', { valueAsNumber: true })}
                      className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                      placeholder="Enter period"
                    />
                  </div>
                  <div className="w-32">
                    <select
                      {...register('deliveryPeriod.unit')}
                      className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                    >
                      <option value="days">Days</option>
                      <option value="weeks">Weeks</option>
                    </select>
                  </div>
                </div>
                {errors.deliveryPeriod?.value && (
                  <p className="mt-1 text-sm text-red-600">{errors.deliveryPeriod.value.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="deliveryDate" className="block text-sm font-medium text-gray-700">
                  Delivery Date <span className="text-gray-500">(Auto-calculated)</span>
                </label>
                <div className="mt-1">
                  <DatePicker
                    selected={watch('deliveryDate')}
                    onChange={(date) => {
                      if (date) {
                        setValue('deliveryDate', date)
                        calculateDeliveryPeriod(date)
                      }
                    }}
                    dateFormat="dd-MM-yyyy"
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                    readOnly
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    This date is automatically calculated based on PO Date and Delivery Period
                  </p>
                  {errors.deliveryDate && (
                    <p className="mt-1 text-sm text-red-600">{errors.deliveryDate.message}</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Materials Description */}
          <div className="md:col-span-12">
            <label htmlFor="materials" className="block text-sm font-medium text-gray-700">
              Materials Description <span className="text-red-500">*</span>
            </label>
            <div className="mt-1">
              <input
                type="text"
                {...register('materials')}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                placeholder="Enter materials description"
              />
              {errors.materials && (
                <p className="mt-1 text-sm text-red-600">{errors.materials.message}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Quantity and Amount */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex justify-between items-center border-b pb-3 mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Quantity and Amount</h2>
          <div className="flex items-center space-x-6">
            <label className="inline-flex items-center cursor-pointer">
              <input
                type="radio"
                className="h-4 w-4 text-primary-600 border-gray-300 focus:ring-primary-500"
                checked={calculationMode === 'basic'}
                onChange={() => setCalculationMode('basic')}
              />
              <span className="ml-2.5 text-sm font-medium text-gray-700">Calculate from Base Amount</span>
            </label>
            <label className="inline-flex items-center cursor-pointer">
              <input
                type="radio"
                className="h-4 w-4 text-primary-600 border-gray-300 focus:ring-primary-500"
                checked={calculationMode === 'total'}
                onChange={() => setCalculationMode('total')}
              />
              <span className="ml-2.5 text-sm font-medium text-gray-700">Calculate from Total Amount</span>
            </label>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {/* Quantity */}
          <div>
            <label htmlFor="qty" className="block text-sm font-medium text-gray-700">
              Quantity <span className="text-red-500">*</span>
            </label>
            <div className="mt-1">
              <input
                type="number"
                step="0.01"
                min="0"
                {...register('qty', { valueAsNumber: true })}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm font-mono"
                placeholder="0.00"
              />
              {errors.qty && (
                <p className="mt-1 text-sm text-red-600">{errors.qty.message}</p>
              )}
            </div>
          </div>

          {/* Unit */}
          <div>
            <label htmlFor="unit" className="block text-sm font-medium text-gray-700">
              Unit <span className="text-red-500">*</span>
            </label>
            <div className="mt-1">
              <select
                {...register('unit')}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
              >
                <optgroup label="Weight">
                  <option value="KG">KG - Kilogram</option>
                  <option value="MT">MT - Metric Ton</option>
                  <option value="GM">GM - Gram</option>
                </optgroup>
                <optgroup label="Volume">
                  <option value="LTR">LTR - Liter</option>
                  <option value="ML">ML - Milliliter</option>
                </optgroup>
                <optgroup label="Length">
                  <option value="MTR">MTR - Meter</option>
                  <option value="CM">CM - Centimeter</option>
                </optgroup>
                <optgroup label="Quantity">
                  <option value="BOX">BOX - Box</option>
                  <option value="PCS">PCS - Pieces</option>
                  <option value="UNIT">UNIT - Unit</option>
                  <option value="LOT">LOT - Lot</option>
                  <option value="SET">SET - Set</option>
                </optgroup>
              </select>
              {errors.unit && (
                <p className="mt-1 text-sm text-red-600">{errors.unit.message}</p>
              )}
            </div>
          </div>

          {/* Base Amount */}
          <div>
            <label htmlFor="baseAmount" className="block text-sm font-medium text-gray-700">
              Base Amount <span className="text-red-500">*</span>
            </label>
            <div className="mt-1">
              <input
                type="number"
                step="0.01"
                {...register('baseAmount', { valueAsNumber: true })}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                disabled={calculationMode === 'total'}
              />
              {errors.baseAmount && (
                <p className="mt-1 text-sm text-red-600">{errors.baseAmount.message}</p>
              )}
            </div>
          </div>

          {/* GST % */}
          <div>
            <label htmlFor="gstPercentage" className="block text-sm font-medium text-gray-700">
              GST % <span className="text-red-500">*</span>
            </label>
            <div className="mt-1">
              <input
                type="number"
                step="0.01"
                {...register('gstPercentage', { valueAsNumber: true })}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
              />
              {errors.gstPercentage && (
                <p className="mt-1 text-sm text-red-600">{errors.gstPercentage.message}</p>
              )}
            </div>
          </div>

          {/* Total with GST */}
          <div>
            <label htmlFor="totalWithGst" className="block text-sm font-medium text-gray-700">
              Total with GST <span className="text-red-500">*</span>
            </label>
            <div className="mt-1">
              <input
                type="number"
                step="0.01"
                {...register('totalWithGst', { valueAsNumber: true })}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                disabled={calculationMode === 'basic'}
              />
              {errors.totalWithGst && (
                <p className="mt-1 text-sm text-red-600">{errors.totalWithGst.message}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Payment Details */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <h2 className="text-lg font-semibold text-gray-900 border-b pb-3 mb-4">Payment Details</h2>
        <div className="flex flex-wrap md:flex-nowrap gap-4 items-start">
          {/* Base Amount */}
          <div className="w-full md:w-44">
            <label className="block text-sm font-medium text-gray-700">Base Amount</label>
            <div className="mt-1 relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <span className="text-gray-500 sm:text-sm">₹</span>
              </div>
              <input
                type="text"
                value={formatAmount(baseAmount)}
                disabled
                className="block w-full rounded-md border-gray-300 bg-gray-50 shadow-sm sm:text-sm pl-7 font-mono"
              />
            </div>
          </div>

          {/* GST Amount */}
          <div className="w-full md:w-44">
            <label className="block text-sm font-medium text-gray-700">GST Amount</label>
            <div className="mt-1 relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <span className="text-gray-500 sm:text-sm">₹</span>
              </div>
              <input
                type="text"
                value={formatAmount(baseAmount * (gstPercentage / 100))}
                disabled
                className="block w-full rounded-md border-gray-300 bg-gray-50 shadow-sm sm:text-sm pl-7 font-mono"
              />
            </div>
          </div>

          {/* Total Amount */}
          <div className="w-full md:w-44">
            <label className="block text-sm font-medium text-gray-700">Total with GST</label>
            <div className="mt-1 relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <span className="text-gray-500 sm:text-sm">₹</span>
              </div>
              <input
                type="text"
                value={formatAmount(totalWithGst)}
                disabled
                className="block w-full rounded-md border-gray-300 bg-gray-50 shadow-sm sm:text-sm pl-7 font-mono"
              />
            </div>
          </div>

          {/* Advance Percentage */}
          <div className="w-full md:w-28">
            <label htmlFor="advancePercentage" className="block text-xs font-medium text-gray-700 truncate whitespace-nowrap">
              Advance % <span className="text-red-500">*</span>
            </label>
            <div className="mt-1 relative">
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                {...register('advancePercentage', { valueAsNumber: true })}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-xs pr-6 font-mono"
                placeholder="0.00"
              />
              <span className="absolute inset-y-0 right-2 flex items-center text-gray-500 pointer-events-none text-xs">
                %
              </span>
              {errors.advancePercentage && (
                <p className="mt-1 text-xs text-red-600 absolute whitespace-nowrap">{errors.advancePercentage.message}</p>
              )}
            </div>
          </div>

          {/* Advance Amount */}
          <div className="w-full md:w-44">
            <label className="block text-sm font-medium text-gray-700">
              Advance Amount
            </label>
            <div className="mt-1 relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <span className="text-gray-500 sm:text-sm">₹</span>
              </div>
              <input
                type="number"
                step="0.01"
                {...register('advanceAmount', { valueAsNumber: true })}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm pl-7 font-mono"
                placeholder="0.00"
              />
              {errors.advanceAmount && (
                <p className="mt-1 text-sm text-red-600">{errors.advanceAmount.message}</p>
              )}
            </div>
          </div>

          {/* Payment Terms */}
          <div className="w-full md:w-72">
            <label htmlFor="paymentTerm" className="block text-sm font-medium text-gray-700">
              Payment Terms <span className="text-red-500">*</span>
            </label>
            <div className="mt-1">
              <select
                {...register('paymentTerm')}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                defaultValue=""
              >
                <option value="" disabled>Select payment terms</option>
                {PAYMENT_TERMS.map((term) => (
                  <option key={term.id} value={term.value}>
                    {term.label}
                  </option>
                ))}
              </select>
              {errors.paymentTerm && (
                <p className="mt-1 text-sm text-red-600 absolute whitespace-nowrap">{errors.paymentTerm.message}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Notification Settings */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <h2 className="text-base font-semibold leading-7 text-gray-900">Notification Settings</h2>
        <div className="mt-3 space-y-3">
          <div className="flex items-center space-x-6">
            <div className="flex items-center">
              <input
                type="checkbox"
                {...register('notificationSettings.emailNotifications')}
                className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <label htmlFor="emailNotifications" className="ml-2 text-sm text-gray-700">
                Enable Email Notifications
              </label>
            </div>
            
            <div className="flex items-center">
              <input
                type="checkbox"
                {...register('notificationSettings.notifyVendor')}
                className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <label htmlFor="notifyVendor" className="ml-2 text-sm text-gray-700">
                Notify Vendor
              </label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Additional Recipients</label>
            <div className="mt-1 flex gap-2">
              <input
                type="email"
                value={additionalEmail}
                onChange={(e) => setAdditionalEmail(e.target.value)}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                placeholder="Enter email address"
              />
              <button
                type="button"
                onClick={handleAddEmail}
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                <PlusIcon className="h-4 w-4 mr-1" />
                Add
              </button>
            </div>
            <div className="mt-2 space-y-2">
              {watch('notificationSettings.additionalEmails')?.map((email, index) => (
                <div key={index} className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-md">
                  <span className="text-sm text-gray-700">{email}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveEmail(index)}
                    className="text-gray-400 hover:text-red-600"
                  >
                    <XMarkIcon className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Submit Button */}
      <div className="sticky bottom-0 flex justify-end gap-3 mt-4 bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <button
          type="button"
          onClick={() => window.history.back()}
          className="rounded-md bg-white px-6 py-2.5 text-sm font-semibold text-gray-700 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-md bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <span className="flex items-center">
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Saving...
            </span>
          ) : (
            'Save Purchase Order'
          )}
        </button>
      </div>
    </form>
  )
} 