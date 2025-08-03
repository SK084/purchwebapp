'use client'

import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { indianStates, citiesByState, IndianState } from '@/data/indianStatesAndCities'
import { useEffect } from 'react'
import { PlusIcon, MinusIcon, TrashIcon } from '@heroicons/react/24/outline'
import clsx from 'clsx'
import TypeOfMaterialSupplySelect from '../common/TypeOfMaterialSupplySelect'
import BrandSelect from '../common/BrandSelect'
import MaterialGroupSelect from '../common/MaterialGroupSelect'

// Define vendor type enum
const VendorTypes = ['Manufacturer', 'Distributor', 'Wholesaler', 'Retailer', 'Service Provider'] as const
type VendorType = typeof VendorTypes[number]

const contactPersonSchema = z.object({
  name: z.string().min(1, 'Contact person name is required'),
  email: z.string().min(1, 'Email is required').email('Invalid email address'),
  phone: z.string().min(1, 'Phone number is required'),
  designation: z.string().min(1, 'Designation is required'),
})

const bankDetailsSchema = z.object({
  accountName: z.string().optional(),
  accountNumber: z.string().optional(),
  bankName: z.string().optional(),
  branchName: z.string().optional(),
  ifscCode: z.string().optional(),
})

const supplierSchema = z.object({
  name: z.string().optional(),
  address: z.string().optional().default(''),
  city: z.string().optional().default(''),
  state: z.string().optional().default(''),
  country: z.string().optional().default(''),
  vendorName: z.string().min(1, 'Vendor name is required'),
  vendorType: z.enum(VendorTypes).optional().default('Manufacturer'),
  typeOfMaterialSupply: z.array(z.string()).optional().default([]),
  authorizedBrands: z.array(z.string()).optional().default([]),
  contactPersons: z.array(contactPersonSchema).min(1, 'At least one contact person is required'),
  status: z.enum(['active', 'inactive']).optional().default('active'),
  bankDetails: bankDetailsSchema.optional(),
})

type SupplierFormData = z.infer<typeof supplierSchema>

interface SupplierFormProps {
  initialData?: Partial<SupplierFormData>
  onSubmit: (data: SupplierFormData) => Promise<void>
  isSubmitting?: boolean
}

export default function SupplierForm({
  initialData,
  onSubmit,
  isSubmitting = false,
}: SupplierFormProps) {
  console.log('SupplierForm component rendered')

  const {
    register,
    handleSubmit,
    formState: { errors },
    control,
    setValue,
    watch,
    trigger,
  } = useForm<SupplierFormData>({
    resolver: zodResolver(supplierSchema),
    defaultValues: {
      name: initialData?.name || '',
      address: initialData?.address || '',
      city: initialData?.city || '',
      state: initialData?.state || '',
      country: initialData?.country || 'India',
      vendorName: initialData?.vendorName || '',
      status: initialData?.status || 'active',
      contactPersons: initialData?.contactPersons || [
        {
          name: '',
          phone: '',
          email: '',
          designation: '',
        },
      ],
      bankDetails: initialData?.bankDetails || {
        accountName: '',
        accountNumber: '',
        bankName: '',
        branchName: '',
        ifscCode: '',
      },
      typeOfMaterialSupply: initialData?.typeOfMaterialSupply || [],
      authorizedBrands: initialData?.authorizedBrands || [],
    },
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: "contactPersons",
  })

  // Watch state changes for supplier
  const supplierState = watch('state')

  // Update city when state changes
  useEffect(() => {
    if (supplierState) {
      // Clear city if state changes
      if (!citiesByState[supplierState as IndianState]?.includes(watch('city'))) {
        setValue('city', '')
      }
    }
  }, [supplierState, setValue, watch])

  const onFormSubmit = async (data: SupplierFormData): Promise<void> => {
    console.log('=== Starting form submission ===')
    console.log('Form data:', JSON.stringify(data, null, 2))

    try {
      // Validate contact persons
      if (!data.contactPersons || data.contactPersons.length === 0) {
        console.error('Contact persons validation failed: no contacts added')
        throw new Error('At least one contact person is required')
      }
      console.log('Contact persons validation passed')

      // Call the onSubmit handler
      console.log('Calling onSubmit handler...')
      await onSubmit(data)
      console.log('Form submission completed successfully')
    } catch (error) {
      console.error('Error in form submission:', error)
      throw error
    }
  }

  return (
    <form onSubmit={handleSubmit(onFormSubmit)} className="max-w-5xl mx-auto py-8 px-4">
      <div className="space-y-8">
        {/* Basic Information Card */}
        <div className="bg-white rounded-lg shadow-md p-6 transition-all duration-200 hover:shadow-lg">
          <h3 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-2 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            Basic Information
          </h3>
          
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {/* Vendor Name field */}
            <div className="col-span-2">
              <label htmlFor="vendorName" className="block text-sm font-medium text-gray-700 mb-1">
              Vendor Name <span className="text-red-500">*</span>
            </label>
              <input
                type="text"
                id="vendorName"
                {...register('vendorName')}
                className={clsx(
                  "block w-full rounded-lg border px-4 py-3 transition-colors duration-200",
                  errors.vendorName
                    ? "border-red-300 bg-red-50 focus:border-red-500 focus:ring-red-500"
                    : "border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 hover:border-indigo-400"
                )}
                placeholder="Enter vendor name"
              />
              {errors.vendorName && (
                <p className="mt-1 text-sm text-red-600 flex items-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  {errors.vendorName.message}
                </p>
              )}
          </div>

            {/* Vendor Type field */}
          <div>
              <label htmlFor="vendorType" className="block text-sm font-medium text-gray-700 mb-1">
                Vendor Type
            </label>
              <select
                id="vendorType"
                {...register('vendorType')}
                className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 hover:border-indigo-400 transition-colors duration-200"
              >
                {VendorTypes.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
          </div>

            {/* Status field */}
          <div>
              <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-1">
                Status
            </label>
              <select
                id="status"
                {...register('status')}
                className={clsx(
                  "block w-full rounded-lg shadow-sm transition-colors duration-200",
                  watch('status') === 'active' ? 'bg-green-50 text-green-800 border-green-300' : 'bg-red-50 text-red-800 border-red-300'
                )}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
          </div>

          {/* Address field */}
            <div className="col-span-2">
              <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-1">
                Address
            </label>
              <textarea
                id="address"
                {...register('address')}
                rows={3}
                className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 hover:border-indigo-400 transition-colors duration-200"
                placeholder="Enter complete address"
              />
          </div>

            {/* State and City fields */}
          <div>
              <label htmlFor="state" className="block text-sm font-medium text-gray-700 mb-1">
                State
            </label>
              <select
                id="state"
                {...register('state')}
                className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 hover:border-indigo-400 transition-colors duration-200"
              >
                <option value="">Select State</option>
                {indianStates.map((state) => (
                  <option key={state} value={state}>{state}</option>
                ))}
              </select>
          </div>

          <div>
              <label htmlFor="city" className="block text-sm font-medium text-gray-700 mb-1">
                City
            </label>
              <select
                id="city"
                {...register('city')}
                className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 hover:border-indigo-400 transition-colors duration-200"
                disabled={!watch('state')}
              >
                <option value="">Select City</option>
                {supplierState &&
                  citiesByState[supplierState as IndianState]?.map((city) => (
                    <option key={city} value={city}>{city}</option>
                  ))}
              </select>
            </div>
          </div>
        </div>

        {/* Material Supply Card */}
        <div className="bg-white rounded-lg shadow-md p-6 transition-all duration-200 hover:shadow-lg">
          <h3 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-2 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
            Material Supply Information
          </h3>

      <div className="space-y-6">
          <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Type of Material Supply
            </label>
              <TypeOfMaterialSupplySelect
                control={control}
                name="typeOfMaterialSupply"
                error={errors.typeOfMaterialSupply?.message}
              />
          </div>

          <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Authorized Brands
            </label>
              <BrandSelect
                control={control}
                name="authorizedBrands"
                error={errors.authorizedBrands?.message}
              />
          </div>
        </div>
      </div>

        {/* Contact Persons Card */}
        <div className="bg-white rounded-lg shadow-md p-6 transition-all duration-200 hover:shadow-lg">
          <h3 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-2 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            Contact Persons
            </h3>

          <div className="space-y-6">
          {fields.map((field, index) => (
              <div key={field.id} className="p-4 border border-gray-200 rounded-lg bg-gray-50">
              <div className="flex justify-between items-center mb-4">
                  <h4 className="text-lg font-medium text-gray-900">Contact Person #{index + 1}</h4>
                  {index > 0 && (
                  <button
                    type="button"
                    onClick={() => remove(index)}
                      className="text-red-600 hover:text-red-800 transition-colors duration-200"
                  >
                      <TrashIcon className="h-5 w-5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                    Name <span className="text-red-500">*</span>
                  </label>
                    <input
                      type="text"
                      {...register(`contactPersons.${index}.name`)}
                      className={clsx(
                        "block w-full rounded-lg border px-4 py-2 transition-colors duration-200",
                        errors.contactPersons?.[index]?.name
                          ? "border-red-300 bg-red-50"
                          : "border-gray-300 hover:border-indigo-400"
                      )}
                    />
                    {errors.contactPersons?.[index]?.name && (
                      <p className="mt-1 text-sm text-red-600">{errors.contactPersons[index]?.name?.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      {...register(`contactPersons.${index}.email`)}
                      className={clsx(
                        "block w-full rounded-lg border px-4 py-2 transition-colors duration-200",
                        errors.contactPersons?.[index]?.email
                          ? "border-red-300 bg-red-50"
                          : "border-gray-300 hover:border-indigo-400"
                      )}
                    />
                    {errors.contactPersons?.[index]?.email && (
                      <p className="mt-1 text-sm text-red-600">{errors.contactPersons[index]?.email?.message}</p>
                    )}
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phone <span className="text-red-500">*</span>
                  </label>
                    <input
                      type="tel"
                      {...register(`contactPersons.${index}.phone`)}
                      className={clsx(
                        "block w-full rounded-lg border px-4 py-2 transition-colors duration-200",
                        errors.contactPersons?.[index]?.phone
                          ? "border-red-300 bg-red-50"
                          : "border-gray-300 hover:border-indigo-400"
                      )}
                    />
                    {errors.contactPersons?.[index]?.phone && (
                      <p className="mt-1 text-sm text-red-600">{errors.contactPersons[index]?.phone?.message}</p>
                    )}
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                    Designation <span className="text-red-500">*</span>
                  </label>
                    <input
                      type="text"
                      {...register(`contactPersons.${index}.designation`)}
                      className={clsx(
                        "block w-full rounded-lg border px-4 py-2 transition-colors duration-200",
                        errors.contactPersons?.[index]?.designation
                          ? "border-red-300 bg-red-50"
                          : "border-gray-300 hover:border-indigo-400"
                      )}
                    />
                    {errors.contactPersons?.[index]?.designation && (
                      <p className="mt-1 text-sm text-red-600">{errors.contactPersons[index]?.designation?.message}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() => append({ name: '', email: '', phone: '', designation: '' })}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors duration-200"
            >
              <PlusIcon className="h-5 w-5 mr-2" />
              Add Contact Person
            </button>
          </div>
        </div>

        {/* Bank Details Card */}
        <div className="bg-white rounded-lg shadow-md p-6 transition-all duration-200 hover:shadow-lg">
          <h3 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-2 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
            </svg>
            Bank Details
          </h3>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Account Name
              </label>
              <input
                type="text"
                {...register('bankDetails.accountName')}
                className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 hover:border-indigo-400 transition-colors duration-200"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Account Number
              </label>
              <input
                type="text"
                {...register('bankDetails.accountNumber')}
                className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 hover:border-indigo-400 transition-colors duration-200"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Bank Name
              </label>
              <input
                type="text"
                {...register('bankDetails.bankName')}
                className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 hover:border-indigo-400 transition-colors duration-200"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Branch Name
              </label>
              <input
                type="text"
                {...register('bankDetails.branchName')}
                className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 hover:border-indigo-400 transition-colors duration-200"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                IFSC Code
              </label>
              <input
                type="text"
                {...register('bankDetails.ifscCode')}
                className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 hover:border-indigo-400 transition-colors duration-200"
              />
            </div>
        </div>
      </div>

      {/* Submit Button */}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSubmitting}
          className={clsx(
              "inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all duration-200",
              isSubmitting && "opacity-50 cursor-not-allowed"
          )}
        >
          {isSubmitting ? (
            <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
                Saving...
            </>
          ) : (
              'Save Supplier'
          )}
        </button>
        </div>
      </div>
    </form>
  )
}
