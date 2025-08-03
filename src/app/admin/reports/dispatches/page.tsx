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

interface MaterialDispatch {
  _id: string
  dispatchNo: string
  dispatchDate: string
  vendor: Vendor
  status: 'Pending' | 'In Transit' | 'Delivered' | 'Cancelled'
  totalAmount: number
  materials: {
    name: string
    quantity: number
    unit: string
  }[]
}

const statusColors = {
  Pending: 'bg-yellow-100 text-yellow-800',
  'In Transit': 'bg-blue-100 text-blue-800',
  Delivered: 'bg-green-100 text-green-800',
  Cancelled: 'bg-red-100 text-red-800',
}

export default function DispatchesReport() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [dispatches, setDispatches] = useState<MaterialDispatch[]>([])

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

    // Fetch dispatches data
    const fetchDispatches = async () => {
      try {
        const response = await fetch('/api/dispatches')
        if (!response.ok) {
          throw new Error('Failed to fetch dispatches')
        }
        const data = await response.json()
        setDispatches(data)
      } catch (error) {
        console.error('Error fetching dispatches:', error)
        toast.error('Failed to load dispatches')
      } finally {
        setLoading(false)
      }
    }

    if (status === 'authenticated') {
      fetchDispatches()
    }
  }, [status, session, router])

  // Don't render anything if not authenticated or not admin
  if (status === 'unauthenticated' || session?.user?.role !== 'admin') {
    return null
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <Link
          href="/admin/reports"
          className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900"
        >
          <ArrowLeftIcon className="mr-2 h-5 w-5" /> Back to Reports
        </Link>
        <h1 className="text-2xl font-semibold text-gray-900 mt-2">Material Dispatches Report</h1>
        <p className="mt-2 text-sm text-gray-600">
          Track the status and progress of all material dispatches in the system.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
        </div>
      ) : (
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Dispatch No
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Supplier
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Dispatch Date
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Materials
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {dispatches.map((dispatch) => (
                  <tr key={dispatch._id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {dispatch.dispatchNo}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {dispatch.vendor?.vendorName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${statusColors[dispatch.status]}`}>
                        {dispatch.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(dispatch.dispatchDate).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric'
                      })}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      <ul className="list-disc list-inside">
                        {dispatch.materials.map((material, index) => (
                          <li key={index}>
                            {material.name} ({material.quantity} {material.unit})
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {dispatch.totalAmount.toLocaleString('en-IN', {
                        style: 'currency',
                        currency: 'INR'
                      })}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <Link
                        href={`/dispatch/${dispatch._id}`}
                        className="text-indigo-600 hover:text-indigo-900"
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
} 