'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import { toast } from 'react-hot-toast'

interface Vendor {
  _id: string
  vendorName: string
}

interface MaterialReceipt {
  _id: string
  receiptNo: string
  receiptDate: string
  vendor: Vendor
  status: 'Pending' | 'Partial' | 'Completed'
  totalAmount: number
  materials: {
    name: string
    quantity: number
    unit: string
  }[]
  qualityCheck?: {
    passed: boolean
    comments?: string
    checkedBy?: string
    checkedAt?: string
  }
  notes?: string
}

const statusColors = {
  Pending: 'bg-yellow-100 text-yellow-800',
  Partial: 'bg-blue-100 text-blue-800',
  Completed: 'bg-green-100 text-green-800',
}

export default function ReceiptDetails({ params }: { params: { id: string } }) {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [receipt, setReceipt] = useState<MaterialReceipt | null>(null)

  useEffect(() => {
    // Redirect if not authenticated or not an admin
    if (status === 'unauthenticated') {
      router.push('/login')
      return
    }

    if (status === 'authenticated' && session?.user?.role !== 'admin') {
      router.push('/dashboard')
      return
    }

    // Fetch receipt data
    const fetchReceipt = async () => {
      try {
        const response = await fetch(`/api/receipts/${params.id}`)
        if (!response.ok) {
          throw new Error('Failed to fetch receipt')
        }
        const data = await response.json()
        setReceipt(data)
      } catch (error) {
        console.error('Error fetching receipt:', error)
        toast.error('Failed to load receipt details')
      } finally {
        setLoading(false)
      }
    }

    if (status === 'authenticated') {
      fetchReceipt()
    }
  }, [status, session, router, params.id])

  // Don't render anything if not authenticated or not admin
  if (status === 'unauthenticated' || session?.user?.role !== 'admin') {
    return null
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
    )
  }

  if (!receipt) {
    return (
      <div className="p-6">
        <div className="text-center">
          <h1 className="text-2xl font-semibold text-gray-900">Receipt Not Found</h1>
          <p className="mt-2 text-gray-600">The receipt you're looking for doesn't exist or you don't have permission to view it.</p>
          <Link
            href="/admin/reports/receipts"
            className="mt-4 inline-flex items-center text-indigo-600 hover:text-indigo-900"
          >
            <ArrowLeftIcon className="mr-2 h-5 w-5" /> Back to Receipts
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <Link
          href="/admin/reports/receipts"
          className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900"
        >
          <ArrowLeftIcon className="mr-2 h-5 w-5" /> Back to Receipts
        </Link>
        <div className="mt-4 flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Receipt Details</h1>
            <p className="mt-2 text-sm text-gray-600">
              Receipt No: {receipt.receiptNo}
            </p>
          </div>
          <span className={`px-3 py-1 inline-flex text-sm leading-5 font-semibold rounded-full ${statusColors[receipt.status]}`}>
            {receipt.status}
          </span>
        </div>
      </div>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h2 className="text-lg font-medium text-gray-900 mb-4">Receipt Information</h2>
              <dl className="space-y-4">
                <div>
                  <dt className="text-sm font-medium text-gray-500">Receipt Date</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {new Date(receipt.receiptDate).toLocaleDateString('en-GB', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric'
                    })}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Vendor</dt>
                  <dd className="mt-1 text-sm text-gray-900">{receipt.vendor.vendorName}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Total Amount</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {receipt.totalAmount.toLocaleString('en-IN', {
                      style: 'currency',
                      currency: 'INR'
                    })}
                  </dd>
                </div>
              </dl>
            </div>

            {receipt.qualityCheck && (
              <div>
                <h2 className="text-lg font-medium text-gray-900 mb-4">Quality Check</h2>
                <dl className="space-y-4">
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Status</dt>
                    <dd className="mt-1">
                      <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        receipt.qualityCheck.passed ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {receipt.qualityCheck.passed ? 'Passed' : 'Failed'}
                      </span>
                    </dd>
                  </div>
                  {receipt.qualityCheck.comments && (
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Comments</dt>
                      <dd className="mt-1 text-sm text-gray-900">{receipt.qualityCheck.comments}</dd>
                    </div>
                  )}
                  {receipt.qualityCheck.checkedAt && (
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Checked At</dt>
                      <dd className="mt-1 text-sm text-gray-900">
                        {new Date(receipt.qualityCheck.checkedAt).toLocaleString('en-GB')}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
            )}
          </div>

          <div className="mt-8">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Materials</h2>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Material Name
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Quantity
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Unit
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {receipt.materials.map((material, index) => (
                    <tr key={index}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {material.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {material.quantity}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {material.unit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {receipt.notes && (
            <div className="mt-8">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Notes</h2>
              <p className="text-sm text-gray-600">{receipt.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
} 