'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { PlusIcon } from '@heroicons/react/24/outline'
import SupplierList from '@/components/suppliers/SupplierList'
import { ISupplier } from '@/models/Supplier'

export default function SuppliersPage() {
  const router = useRouter()
  const [suppliers, setSuppliers] = useState<ISupplier[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchSuppliers()
  }, [])

  const fetchSuppliers = async () => {
    try {
      const response = await fetch('/api/suppliers')
      if (!response.ok) {
        throw new Error('Failed to fetch suppliers')
      }
      const data = await response.json()
      setSuppliers(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDelete = async (supplier: ISupplier) => {
    try {
      const response = await fetch(`/api/suppliers/${supplier._id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to delete supplier')
      }

      setSuppliers(suppliers.filter(s => s._id?.toString() !== supplier._id?.toString()))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete supplier')
    }
  }

  const handleEdit = (supplier: ISupplier) => {
    if (supplier._id) {
      router.push(`/suppliers/${supplier._id.toString()}/edit`)
    }
  }

  const handleExport = (suppliersToExport: ISupplier[]) => {    // Define CSV headers with updated fields
    const headers = [
      'Supplier Code',
      'Vendor Name',
      'Email',
      'Phone',
      'Address',
      'City',
      'State',
      'Country',
      'Status',
      'Material Types',
      'Authorized Brands'
    ].join(',')

    // Convert suppliers to CSV rows with updated fields
    const csvRows = suppliersToExport.map(supplier => {
      const contactPerson = Array.isArray(supplier.contactPersons) && supplier.contactPersons.length > 0
        ? supplier.contactPersons[0]
        : null

      const values = [
        supplier.name || '',  // Original name becomes supplier code
        supplier.vendorName || '', // Use vendorName as the primary display name
        contactPerson?.email || '',
        contactPerson?.phone || '',
        supplier.address || '',
        supplier.city || '',
        supplier.state || '',
        supplier.country || '',
        supplier.status || '',
        Array.isArray(supplier.typeOfMaterialSupply) ? supplier.typeOfMaterialSupply.join(';') : '',
        Array.isArray(supplier.authorizedBrands) ? supplier.authorizedBrands.join(';') : ''
      ].map(value => `"${value.replace(/"/g, '""')}"`)  // Escape quotes and wrap in quotes

      return values.join(',')
    })

    // Combine headers and rows
    const csvContent = [headers, ...csvRows].join('\n')

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `suppliers_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 px-4 py-6">
        <div className="rounded-md bg-red-50 p-4 mb-4">
          <div className="flex">
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Error</h3>
              <div className="mt-2 text-sm text-red-700">{error}</div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-6">
      <div className="sm:flex sm:items-center">
        <div className="sm:flex-auto">
          <h1 className="text-xl font-semibold text-gray-900">Suppliers</h1>
          <p className="mt-2 text-sm text-gray-700">
            A list of all suppliers including their name, contact details, and status.
          </p>
        </div>
        <div className="mt-4 sm:ml-16 sm:mt-0 sm:flex-none">
          <button
            type="button"
            onClick={() => router.push('/suppliers/create')}
            className="inline-flex items-center justify-center rounded-md border border-transparent bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 sm:w-auto"
          >
            <PlusIcon className="-ml-1 mr-2 h-4 w-4" />
            Add Supplier
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="mt-6 flex justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <SupplierList 
          suppliers={suppliers} 
          onDelete={handleDelete}
          onEdit={handleEdit}
          onExport={handleExport}
        />
      )}
    </div>
  )
}