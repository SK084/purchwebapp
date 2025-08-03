'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { IMaterialDispatch } from '@/types/material-dispatch'
import { toast } from 'react-hot-toast'
import LoadingSpinner from '@/components/common/LoadingSpinner'
import { format } from 'date-fns'
import Link from 'next/link'
import { ArrowLeftIcon, PrinterIcon, PencilIcon, DocumentPlusIcon } from '@heroicons/react/24/outline'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

export default function DispatchDetails({ params }: { params: { id: string } }) {
  const router = useRouter()
  const { data: session } = useSession()
  const [dispatch, setDispatch] = useState<IMaterialDispatch | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isActionLoading, setIsActionLoading] = useState(false)

  useEffect(() => {
    const fetchDispatch = async () => {
      try {
        const response = await fetch(`/api/material-dispatches/${params.id}`)
        if (!response.ok) {
          const error = await response.json()
          throw new Error(error.error || 'Failed to fetch dispatch')
        }
        const data = await response.json()
        setDispatch(data)
      } catch (error) {
        console.error('Error fetching dispatch:', error)
        toast.error(error instanceof Error ? error.message : 'Failed to fetch dispatch')
        router.push('/dispatch')
      } finally {
        setIsLoading(false)
      }
    }

    if (session?.user) {
      fetchDispatch()
    }
  }, [params.id, session, router])

  const handlePrint = () => {
    router.push(`/dispatch/${params.id}/print`)
  }

  const handleEdit = () => {
    router.push(`/dispatch/${params.id}/edit`)
  }

  const handleCreateReceipt = () => {
    router.push(`/receipt/create?dispatchId=${params.id}`)
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex justify-center items-center min-h-[400px]">
        <LoadingSpinner size="lg" />
          </div>
        </div>
      </div>
    )
  }

  if (!dispatch) {
    return null
  }

  const poDetails = dispatch.purchaseOrder && typeof dispatch.purchaseOrder === 'object' && 'poNo' in dispatch.purchaseOrder
    ? dispatch.purchaseOrder
    : null

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/dispatch"
              className="rounded-full bg-white p-2 text-gray-500 hover:text-gray-600"
            >
              <ArrowLeftIcon className="h-5 w-5" />
            </Link>
            <h1 className="text-2xl font-semibold text-gray-900">Dispatch Details</h1>
          </div>
          <div className="flex items-center gap-3">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={handleEdit}
                    disabled={isActionLoading}
                    className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <PencilIcon className="h-5 w-5" />
                    Edit
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Edit Dispatch</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={handleCreateReceipt}
                    disabled={isActionLoading || dispatch.receiptStatus?.toLowerCase() === 'received'}
                    className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <DocumentPlusIcon className="h-5 w-5" />
                    Create Receipt
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Create Receipt</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
          <button
            onClick={handlePrint}
                    disabled={isActionLoading}
                    className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <PrinterIcon className="h-5 w-5" />
            Print
          </button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Print Dispatch</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>

        <div className="space-y-6">
          {/* Basic Information */}
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="px-4 py-5 sm:p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Basic Information</h2>
            <dl className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <dt className="text-sm font-medium text-gray-500">PO Number</dt>
                <dd className="mt-1 text-sm text-gray-900">
                    {poDetails?.customPoNo
                      ? `${poDetails.poNo} / ${poDetails.customPoNo}`
                      : poDetails?.poNo || 'N/A'}
                </dd>
              </div>

              <div>
                <dt className="text-sm font-medium text-gray-500">PO Date</dt>
                <dd className="mt-1 text-sm text-gray-900">
                    {poDetails?.poDate ? format(new Date(poDetails.poDate), 'dd/MM/yyyy') : 'N/A'}
                </dd>
              </div>

              <div>
                <dt className="text-sm font-medium text-gray-500">Vendor</dt>
                <dd className="mt-1 text-sm text-gray-900">
                    {poDetails?.vendor?.vendorName || 'N/A'}
                </dd>
              </div>

              <div>
                <dt className="text-sm font-medium text-gray-500">Transporter</dt>
                  <dd className="mt-1 text-sm text-gray-900">{dispatch.transporterName || 'N/A'}</dd>
              </div>

              <div>
                <dt className="text-sm font-medium text-gray-500">Docket No</dt>
                  <dd className="mt-1 text-sm text-gray-900">{dispatch.docketNo || 'N/A'}</dd>
              </div>

              <div>
                <dt className="text-sm font-medium text-gray-500">Dispatch Date</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {dispatch.dispatchDate ? format(new Date(dispatch.dispatchDate), 'dd/MM/yyyy') : 'N/A'}
                </dd>
              </div>

              <div>
                <dt className="text-sm font-medium text-gray-500">Vehicle No</dt>
                  <dd className="mt-1 text-sm text-gray-900">{dispatch.vehicleNo || 'N/A'}</dd>
              </div>

              <div>
                <dt className="text-sm font-medium text-gray-500">Driver Name</dt>
                  <dd className="mt-1 text-sm text-gray-900">{dispatch.driverName || 'N/A'}</dd>
              </div>

              <div>
                <dt className="text-sm font-medium text-gray-500">Driver Contact</dt>
                  <dd className="mt-1 text-sm text-gray-900">{dispatch.driverContact || 'N/A'}</dd>
              </div>

              <div>
                <dt className="text-sm font-medium text-gray-500">Receipt Status</dt>
                <dd className="mt-1">
                  <span className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${
                    (dispatch.receiptStatus && dispatch.receiptStatus.toLowerCase() === 'received') ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {(dispatch.receiptStatus && dispatch.receiptStatus.toLowerCase() === 'received') ? 'Received' : 'Pending'}
                  </span>
                </dd>
              </div>

              {dispatch.remarks && (
                <div className="sm:col-span-2 lg:col-span-3">
                  <dt className="text-sm font-medium text-gray-500">Remarks</dt>
                  <dd className="mt-1 text-sm text-gray-900">{dispatch.remarks}</dd>
          </div>
              )}

              {dispatch.docketDocumentUrl && (
                <div>
                  <dt className="text-sm font-medium text-gray-500">Documents</dt>
                  <dd className="mt-1">
                    <a
                      href={dispatch.docketDocumentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-indigo-600 hover:text-indigo-900 text-sm font-medium"
                    >
                      View Document
                    </a>
                  </dd>
            </div>
              )}
            </dl>
          </div>
          </div>

          {/* Materials Section */}
          {poDetails?.materials && poDetails.materials.length > 0 && (
            <div className="bg-white shadow rounded-lg overflow-hidden">
              <div className="px-4 py-5 sm:p-6">
                <h2 className="text-lg font-medium text-gray-900 mb-4">Materials</h2>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Name
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Description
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
                      {poDetails.materials.map((material, index) => (
                        <tr key={index} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {material.name || 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {material.description || 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {material.quantity || 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {material.unit || 'N/A'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
} 