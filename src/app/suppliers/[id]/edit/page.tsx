'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeftIcon } from '@heroicons/react/24/outline'
import Link from 'next/link'
import { ISupplier } from '@/models/Supplier'
import SupplierForm from '@/components/suppliers/SupplierForm'
import { z } from 'zod'

const vendorTypes = ['Manufacturer', 'Distributor', 'Wholesaler', 'Retailer', 'Service Provider'] as const
type VendorType = typeof vendorTypes[number]

interface PageProps {
  params: {
    id: string
  }
}

export default function EditSupplier({ params }: PageProps) {
  const router = useRouter()
  const [supplier, setSupplier] = useState<Partial<{
    vendorName: string
    vendorType: VendorType
    email: string
    phone: string
    address: string
    city: string
    state: string
    country: string
    gstNumber: string
    panNumber: string
    contactPersons: Array<{
      name: string
      phone: string
      email: string
      designation: string
    }>
    typeOfMaterialSupply: string[]
    authorizedBrands: string[]
    status: 'active' | 'inactive'
    bankDetails: {
      accountName: string
      accountNumber: string
      bankName: string
      branchName: string
      ifscCode: string
    }
  }> | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    const fetchSupplier = async () => {
      try {
        setIsLoading(true)
        setError(null)
        const response = await fetch(`/api/suppliers/${params.id}`, {
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
        })
        
        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.details || errorData.error || 'Failed to fetch supplier')
        }
        
        const data = await response.json()
        // Convert the data to match the form's expected types
        const formData = {
          ...data,
          vendorType: vendorTypes.includes(data.vendorType) ? data.vendorType as VendorType : 'Manufacturer',
          contactPersons: data.contactPersons || [],
          typeOfMaterialSupply: data.typeOfMaterialSupply || [],
          authorizedBrands: data.authorizedBrands || [],
          status: data.status || 'active',
          bankDetails: data.bankDetails || {
            accountName: '',
            accountNumber: '',
            bankName: '',
            branchName: '',
            ifscCode: ''
          }
        }
        setSupplier(formData)
      } catch (error) {
        console.error('Error fetching supplier:', error)
        setError(error instanceof Error ? error.message : 'Failed to fetch supplier')
      } finally {
        setIsLoading(false)
      }
    }

    fetchSupplier()
  }, [params.id])

  const handleSubmit = async (formData: any) => {
    try {
      setIsSaving(true)
      setError(null)

      const response = await fetch(`/api/suppliers/${params.id}`, {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.details || errorData.error || 'Failed to update supplier')
      }

      router.push('/suppliers')
      router.refresh()
    } catch (error) {
      console.error('Error updating supplier:', error)
      setError(error instanceof Error ? error.message : 'Failed to update supplier')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white shadow sm:rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <div className="text-center">
                <h3 className="text-lg font-medium text-gray-900">Error</h3>
                <div className="mt-2 text-sm text-gray-500">
                  <p>{error}</p>
                </div>
                <div className="mt-5">
                  <Link
                    href="/suppliers"
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700"
                  >
                    <ChevronLeftIcon className="-ml-1 mr-2 h-5 w-5" aria-hidden="true" />
                    Back to Suppliers
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!supplier) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="md:flex md:items-center md:justify-between mb-8">
          <div className="flex-1 min-w-0">
            <h2 className="text-2xl font-bold leading-7 text-gray-900 sm:text-3xl sm:truncate">
              Edit Supplier
            </h2>
          </div>
          <div className="mt-4 flex md:mt-0 md:ml-4">
            <Link
              href="/suppliers"
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              <ChevronLeftIcon className="-ml-1 mr-2 h-5 w-5" aria-hidden="true" />
              Back to Suppliers
            </Link>
          </div>
        </div>

        <div className="bg-white shadow sm:rounded-lg">
          <SupplierForm
            initialData={supplier}
            onSubmit={handleSubmit}
            isSubmitting={isSaving}
          />
        </div>
      </div>
    </div>
  )
} 