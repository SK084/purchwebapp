'use client'

import React, { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import { toast } from 'react-hot-toast'
import { format, isDate } from 'date-fns'
import { Input } from '@/components/ui/input'

interface Vendor {
  _id: string
  vendorName: string
}

interface TimelineEvent {
  type: 'PO_CREATION' | 'PO_STATUS_CHANGE' | 'PI_CREATION' | 'PAYMENT' | 'DISPATCH' | 'RECEIPT'
  date: Date | string
  description: string
  details?: any
}

interface PurchaseOrder {
  _id: string
  poNo: string
  poDate: string
  vendor: Vendor
  status: 'Draft' | 'Pending' | 'Approved' | 'Rejected' | 'Completed'
  amountWithGst: number
  deliveryDate: string
  timelineEvents: TimelineEvent[]
}

const statusColors = {
  Draft: 'bg-gray-100 text-gray-800',
  Pending: 'bg-yellow-100 text-yellow-800',
  Approved: 'bg-blue-100 text-blue-800',
  Rejected: 'bg-red-100 text-red-800',
  Completed: 'bg-green-100 text-green-800',
}

// Map event types to icon and color for display
const eventStyles = {
  PO_CREATION: { icon: '📝', color: 'bg-purple-100 text-purple-800' },
  PO_STATUS_CHANGE: { icon: '🔄', color: 'bg-blue-100 text-blue-800' },
  PI_CREATION: { icon: '📄', color: 'bg-green-100 text-green-800' },
  PAYMENT: { icon: '💰', color: 'bg-yellow-100 text-yellow-800' },
  DISPATCH: { icon: '🚚', color: 'bg-orange-100 text-orange-800' },
  RECEIPT: { icon: '📦', color: 'bg-teal-100 text-teal-800' },
}

export default function PurchaseOrderTimelineReport() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([])
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    // Redirect if not authenticated or not an admin
    if (status === 'unauthenticated') {
      router.push('/login')
      return
    }

    if (status === 'authenticated' && (session?.user as any)?.role !== 'admin') {
      router.push('/dashboard')
      return
    }

    // Fetch purchase orders data
    const fetchPurchaseOrders = async () => {
      try {
        const response = await fetch('/api/reports/purchase-orders/timeline')
        if (!response.ok) {
          throw new Error('Failed to fetch purchase orders timeline data')
        }
        const data = await response.json()
        console.log('Fetched purchase orders for timeline:', data)
        setPurchaseOrders(data)
      } catch (error) {
        console.error('Error fetching purchase orders for timeline:', error)
        toast.error('Failed to load purchase order timeline')
      } finally {
        setLoading(false)
      }
    }

    if (status === 'authenticated') {
      fetchPurchaseOrders()
    }
  }, [status, session, router])

  // Don't render anything if not authenticated or not admin
  if (status === 'unauthenticated' || (session?.user as any)?.role !== 'admin') {
    return null
  }

  const filteredPurchaseOrders = purchaseOrders.filter(po => {
    const matchesSearchTerm = searchTerm === '' ||
      po.poNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      po.vendor?.vendorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      po.timelineEvents.some(event =>
        event.description.toLowerCase().includes(searchTerm.toLowerCase())
      )
    return matchesSearchTerm
  })

  return (
    <div className='p-6'>
      <div className='mb-6'>
        <Link
          href='/admin/reports'
          className='inline-flex items-center text-sm text-gray-600 hover:text-gray-900'
        >
          <ArrowLeftIcon className='mr-2 h-5 w-5' /> Back to Reports
        </Link>
        <h1 className='text-2xl font-semibold text-gray-900 mt-2'>Purchase Order Timeline Report</h1>
        <p className='mt-2 text-sm text-gray-600'>
          Track the delivery timeline and progress of all purchase orders in the system, including all related activities.
        </p>

        <div className='mt-4'>
          <Input
            type='text'
            placeholder='Search by PO number, vendor, or activity...'
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className='max-w-md'
          />
        </div>
      </div>

      {loading ? (
        <div className='flex justify-center items-center h-64'>
          <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900'></div>
        </div>
      ) : (
        <div className='bg-white shadow rounded-lg overflow-hidden'>
          <div className='overflow-x-auto'>
            <table className='min-w-full divide-y divide-gray-200'>
              <thead className='bg-gray-50'>
                <tr>
                  <th scope='col' className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                    PO Number
                  </th>
                  <th scope='col' className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                    Supplier
                  </th>
                  <th scope='col' className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                    Current Status
                  </th>
                  <th scope='col' className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                    Timeline Activities
                  </th>
                </tr>
              </thead>
              <tbody className='bg-white divide-y divide-gray-200'>
                {filteredPurchaseOrders.length === 0 ? (
                  <tr>
                    <td colSpan={4} className='px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-center'>
                      No purchase orders found matching your search.
                    </td>
                  </tr>
                ) : (
                  filteredPurchaseOrders.map((po) => (
                    <tr key={po._id}>
                      <td className='px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900'>
                        <Link
                          href={`/purchase-orders/${po._id}`}
                          className='text-indigo-600 hover:text-indigo-900'
                        >
                          {po.poNo}
                        </Link>
                      </td>
                      <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-500'>
                        {po.vendor?.vendorName}
                      </td>
                      <td className='px-6 py-4 whitespace-nowrap'>
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${statusColors[po.status]}`}>
                          {po.status}
                        </span>
                      </td>
                      <td className='px-6 py-4'>
                        <div className='flow-root'>
                          <ul role='list' className='-mb-8'>
                            {po.timelineEvents && po.timelineEvents.length > 0 ? (
                              po.timelineEvents.map((event, eventIdx) => {
                                const eventDate = new Date(event.date);
                                const style = eventStyles[event.type] || eventStyles.PO_STATUS_CHANGE; // Fallback
                                return (
                                  <li key={`${po._id}-${event.type}-${eventIdx}`}>
                                    <div className='relative pb-8'>
                                      {eventIdx !== po.timelineEvents.length - 1 ? (
                                        <span className='absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200' aria-hidden='true' />
                                      ) : null}
                                      <div className='relative flex space-x-3'>
                                        <div>
                                          <span className={`h-8 w-8 rounded-full flex items-center justify-center ring-8 ring-white ${style.color}`}>
                                            <span className='text-white text-sm font-medium'>{style.icon}</span>
                                          </span>
                                        </div>
                                        <div className='min-w-0 flex-1 flex justify-between space-x-4 py-1'>
                                          <div>
                                            <p className='text-sm text-gray-800 font-medium'>
                                              {event.description}
                                            </p>
                                          </div>
                                          <div className='whitespace-nowrap text-right text-xs text-gray-500'>
                                            <time dateTime={eventDate.toISOString()}>
                                              {format(eventDate, 'MMM d, yyyy h:mm a')}
                                            </time>
                                          </div>
                                        </div>
                                        <div className='flex-shrink-0 self-center'>
                                          {event.type === 'PI_CREATION' && event.details?.invoiceId && (
                                            <Link href={`/invoices/${event.details.invoiceId}`} className='text-sm font-medium text-indigo-600 hover:text-indigo-900 ml-2'>
                                              View PI
                                            </Link>
                                          )}
                                          {event.type === 'PAYMENT' && event.details?.paymentId && (
                                            <Link href={`/payments/${event.details.paymentId}`} className='text-sm font-medium text-indigo-600 hover:text-indigo-900 ml-2'>
                                              View Payment
                                            </Link>
                                          )}
                                          {event.type === 'DISPATCH' && event.details?.dispatchId && (
                                            <Link href={`/dispatch/${event.details.dispatchId}`} className='text-sm font-medium text-indigo-600 hover:text-indigo-900 ml-2'>
                                              View Dispatch
                                            </Link>
                                          )}
                                          {event.type === 'RECEIPT' && event.details?.receiptId && (
                                            <Link href={`/receipt/${event.details.receiptId}`} className='text-sm font-medium text-indigo-600 hover:text-indigo-900 ml-2'>
                                              View Receipt
                                            </Link>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </li>
                                );
                              })
                            ) : (
                              <p className='text-sm text-gray-500'>No activities recorded.</p>
                            )}
                          </ul>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
} 