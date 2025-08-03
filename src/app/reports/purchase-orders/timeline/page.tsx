'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import { toast } from 'react-hot-toast'
import { format, isDate } from 'date-fns'
import { Input } from '@/components/ui/input'
import { CheckCircleIcon } from '@/components/icons/CheckCircleIcon'
import { TruckIcon } from '@/components/icons/TruckIcon'
import { DollarSignIcon } from '@/components/icons/DollarSignIcon'
import { FileTextIcon } from '@/components/icons/FileTextIcon'
import { RefreshCwIcon } from '@/components/icons/RefreshCwIcon'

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
  materials?: { name: string }[]
  customPoNo?: string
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
  PO_CREATION: { color: 'bg-blue-500' },
  PO_STATUS_CHANGE: { color: 'bg-yellow-500' },
  PI_CREATION: { color: 'bg-purple-500' },
  PAYMENT: { color: 'bg-green-500' },
  DISPATCH: { color: 'bg-red-500' },
  RECEIPT: { color: 'bg-indigo-500' },
}

export default function PurchaseOrderTimelineReport() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [expandedTimelines, setExpandedTimelines] = useState<Record<string, boolean>>({});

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
        console.log('Frontend: purchaseOrders state after setting:', data);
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
  if (status === 'unauthenticated' || session?.user?.role !== 'admin') {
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

  const toggleTimeline = (poId: string) => {
    setExpandedTimelines(prev => ({
      ...prev,
      [poId]: !prev[poId]
    }))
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
        <h1 className="text-2xl font-semibold text-gray-900 mt-2">Purchase Order Timeline Report</h1>
        <p className="mt-2 text-sm text-gray-600">
          Track the delivery timeline and progress of all purchase orders in the system, including all related activities.
        </p>

        <div className="mt-4">
          <Input
            type="text"
            placeholder="Search by PO number, vendor, or activity..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-md"
          />
        </div>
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
                    S.Nos
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    PO Number
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Custom PO No | PO Date
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Supplier
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Material
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Current Status
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    PO Value
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Timeline Activities
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredPurchaseOrders.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-center">
                      No purchase orders found matching your search.
                    </td>
                  </tr>
                ) : (
                  filteredPurchaseOrders.map((po, index) => (
                    <tr key={po._id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {index + 1}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        <Link
                          href={`/purchase-orders/${po._id}`}
                          className="text-indigo-600 hover:text-indigo-900"
                        >
                          {po.poNo}
                        </Link>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {po.customPoNo ? `${po.customPoNo} | ` : ''}{format(new Date(po.poDate), 'dd/MM/yyyy')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {po.vendor?.vendorName}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {po.materials && po.materials.length > 0 ? po.materials[0].name : 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${statusColors[po.status]}`}>
                          {po.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        ₹{(po.amountWithGst || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flow-root">
                          <button
                            onClick={() => toggleTimeline(po._id)}
                            className="text-indigo-600 hover:text-indigo-900 text-sm font-medium focus:outline-none"
                          >
                            {expandedTimelines[po._id] ? 'Collapse' : 'Expand'} Activities
                          </button>
                          {expandedTimelines[po._id] && (
                            <ul role="list" className="-mb-8 mt-4">
                              {po.timelineEvents && po.timelineEvents.length > 0 ? (
                                po.timelineEvents.map((event, eventIdx) => {
                                  const eventDate = new Date(event.date);
                                  let IconComponent;
                                  switch (event.type) {
                                    case 'PO_CREATION':
                                    case 'PI_CREATION':
                                      IconComponent = FileTextIcon;
                                      break;
                                    case 'PAYMENT':
                                      IconComponent = DollarSignIcon;
                                      break;
                                    case 'DISPATCH':
                                      IconComponent = TruckIcon;
                                      break;
                                    case 'RECEIPT':
                                      IconComponent = CheckCircleIcon;
                                      break;
                                    case 'PO_STATUS_CHANGE':
                                      IconComponent = RefreshCwIcon;
                                      break;
                                    default:
                                      IconComponent = FileTextIcon; // Fallback
                                  }

                                  return (
                                    <li key={`${po._id}-${event.type}-${eventIdx}`}>
                                      <div className="relative pb-8">
                                        {eventIdx !== po.timelineEvents.length - 1 ? (
                                          <span className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200" aria-hidden="true" />
                                        ) : null}
                                        <div className="relative flex space-x-3">
                                          <div>
                                            <span className={`h-8 w-8 rounded-full flex items-center justify-center ring-8 ring-white ${eventStyles[event.type].color}`}>
                                              <IconComponent className="h-5 w-5 text-white" />
                                            </span>
                                          </div>
                                          <div className="min-w-0 flex-1 py-1">
                                            <div className="flex justify-between items-center">
                                              <p className="text-sm text-gray-800 font-medium">
                                                {event.description}
                                              </p>
                                              <time dateTime={eventDate.toISOString()} className="flex-shrink-0 text-xs text-gray-500 ml-2">
                                                {format(eventDate, 'MMM d, yyyy h:mm a')}
                                              </time>
                                            </div>
                                            <div className="flex flex-wrap gap-2 text-xs text-gray-500 mt-1">
                                                {event.type === 'PI_CREATION' && event.details?.invoiceId && (
                                                  <Link href={`/invoices/${event.details.invoiceId}`} className="font-medium text-indigo-600 hover:text-indigo-900">
                                                    View PI
                                                  </Link>
                                                )}
                                                {event.type === 'PAYMENT' && event.details?.paymentId && (
                                                  <Link href={`/payments/${event.details.paymentId}`} className="font-medium text-indigo-600 hover:text-indigo-900">
                                                    View Payment
                                                  </Link>
                                                )}
                                                {event.type === 'DISPATCH' && event.details?.dispatchId && (
                                                  <Link href={`/dispatch/${event.details.dispatchId}`} className="font-medium text-indigo-600 hover:text-indigo-900">
                                                    View Dispatch
                                                  </Link>
                                                )}
                                                {event.type === 'RECEIPT' && event.details?.receiptId && (
                                                  <Link href={`/receipt/${event.details.receiptId}?returnTo=/reports/purchase-orders/timeline`} className="font-medium text-indigo-600 hover:text-indigo-900">
                                                    View Receipt
                                                  </Link>
                                                )}
                                              </div>
                                          </div>
                                        </div>
                                      </div>
                                    </li>
                                  );
                                })
                              ) : (
                                <p className="text-sm text-gray-500">No activities recorded.</p>
                              )}
                            </ul>
                          )}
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