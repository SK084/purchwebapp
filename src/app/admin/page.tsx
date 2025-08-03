'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import {
  CurrencyDollarIcon,
  DocumentTextIcon,
  TruckIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline'
import { toast } from 'react-hot-toast'
import PendingDeliveriesModal from '@/components/admin/PendingDeliveriesModal'

interface PendingDelivery {
  poNumber: string
  supplier: string
  expectedDate: string
  status: string
  items: Array<{
    name: string
    message: string
  }>
}

interface PendingMaterial {
  name: string
  ordered: number
  received: number
}

interface PendingDeliveryDetails {
  poNo: string
  supplier: string
  status: string
  unreceivedCount?: number
  totalDispatches?: number
  pendingMaterials?: PendingMaterial[]
}

export interface IMaterialReceipt {
  // ... existing code ...
}

interface Stats {
  totalPurchaseOrders: number
  pendingPOs: number
  approvedPOs: number
  completedPOs: number
  totalSuppliers: number
  totalPendingDeliveries: number
  totalPaymentsPending: number
  pendingDeliveriesDetails: {
    noDispatches: PendingDeliveryDetails[]
    unreceivedDispatches: PendingDeliveryDetails[]
    partialReceipts: PendingDeliveryDetails[]
  }
}

const initialStats: Stats = {
  totalPurchaseOrders: 0,
  pendingPOs: 0,
  approvedPOs: 0,
  completedPOs: 0,
  totalSuppliers: 0,
  totalPendingDeliveries: 0,
  totalPaymentsPending: 0,
  pendingDeliveriesDetails: {
    noDispatches: [],
    unreceivedDispatches: [],
    partialReceipts: []
  }
}

export default function AdminDashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [stats, setStats] = useState<Stats>(initialStats)
  const [loading, setLoading] = useState(true)
  const [isDeliveriesModalOpen, setIsDeliveriesModalOpen] = useState(false)
  const [pendingDeliveries, setPendingDeliveries] = useState<PendingDelivery[]>([])
  const [loadingDeliveries, setLoadingDeliveries] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [modalTitle, setModalTitle] = useState('')
  const [modalType, setModalType] = useState('')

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

    // Only fetch stats if authenticated and admin
    if (status === 'authenticated' && session?.user?.role === 'admin') {
      fetchStats()
    }
  }, [status, session, router])

  async function fetchStats() {
    try {
      const response = await fetch('/api/admin/stats')
      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to fetch stats')
      }
      const data = await response.json()
      setStats(data)
    } catch (error) {
      console.error('Error fetching stats:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to fetch stats')
    } finally {
      setLoading(false)
    }
  }

  const fetchPendingDeliveries = async () => {
    try {
      console.log('=== FETCHING PENDING DELIVERIES ===')
      console.log('Making API request to /api/admin/pending-deliveries')
      
      const response = await fetch('/api/admin/pending-deliveries')
      console.log('Response received:', {
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries())
      })
      
      if (!response.ok) {
        const errorData = await response.json()
        console.error('Error response:', errorData)
        throw new Error(errorData.message || 'Failed to fetch pending deliveries')
      }

      const data = await response.json()
      console.log('Raw data received:', data)
      
      if (!Array.isArray(data)) {
        console.error('Invalid data format:', data)
        throw new Error('Invalid data format received from server')
      }

      interface DeliveryItem {
        itemName: string;
        quantity: number;
        receivedQuantity: number;
        pendingQuantity: number;
        unit?: string;
      }

      console.log('Filtering valid deliveries...')
      const validDeliveries = data.filter(delivery => {
        const isValid = delivery && 
          delivery.purchaseOrder && 
          delivery.purchaseOrder.poNumber && 
          delivery.purchaseOrder.supplier?.name &&
          Array.isArray(delivery.items) &&
          delivery.items.some((item: DeliveryItem) => item.pendingQuantity > 0)

        if (!isValid) {
          console.warn('Invalid delivery data:', delivery)
        }
        return isValid
      })

      console.log('=== DELIVERY FETCH RESULTS ===')
      console.log('Total deliveries received:', data.length)
      console.log('Valid deliveries:', validDeliveries.length)
      console.log('Invalid deliveries:', data.length - validDeliveries.length)
      
      setPendingDeliveries(validDeliveries)
    } catch (error) {
      console.error('Error fetching pending deliveries:', error)
      setError('Failed to fetch pending deliveries')
    }
  }

  const handleCardClick = async (cardName: string) => {
    console.log(`=== HANDLING ${cardName} CLICK ===`)
    setLoadingDeliveries(true)
    setIsDeliveriesModalOpen(true)
    setModalTitle(cardName)
    
    try {
      let status = ''
      switch (cardName) {
        case 'Purchase Orders Overview':
          status = 'all'
          setModalType('purchase_orders')
          break
        case 'Pending Purchase Orders':
          status = 'pending'
          setModalType('purchase_orders')
          break
        case 'Approved Purchase Orders':
          status = 'approved'
          setModalType('purchase_orders')
          break
        case 'Completed Purchase Orders':
          status = 'completed'
          setModalType('purchase_orders')
          break
        case 'Active Suppliers':
          status = 'suppliers'
          setModalType('suppliers')
          const suppliersResponse = await fetch('/api/suppliers')
          if (!suppliersResponse.ok) {
            throw new Error('Failed to fetch suppliers')
          }
          const suppliersData = await suppliersResponse.json()
          console.log('Suppliers data:', suppliersData)
          
          setPendingDeliveries(suppliersData.map((supplier: any) => {
            const contactInfo = supplier.contactPersons?.[0] 
              ? `${supplier.contactPersons[0].phone || 'No phone'}, ${supplier.contactPersons[0].email || 'No email'}`
              : 'No contact information'
            
            const location = [
              supplier.address?.street,
              supplier.address?.city,
              supplier.address?.state,
              supplier.address?.country
            ].filter(Boolean).join(', ') || 'No location specified'
            
            const materialTypes = supplier.materialTypes?.join(', ') || 'No material types specified'
            
            return {
              poNumber: supplier._id,
              supplier: supplier.vendorName || supplier.name || 'Unknown Supplier',
              status: supplier.status || 'Active',
              expectedDate: supplier.createdAt || new Date().toISOString(),
              items: [
                {
                  name: 'Contact Information',
                  message: contactInfo
                },
                {
                  name: 'Location',
                  message: location
                },
                {
                  name: 'Material Types',
                  message: materialTypes
                }
              ]
            }
          }))
          setLoadingDeliveries(false)
          return
        case 'Pending Material Deliveries':
          status = 'pending_delivery'
          setModalType('deliveries')
          // Show breakdown of pending deliveries
          const details = stats.pendingDeliveriesDetails
          const pendingDeliveries: PendingDelivery[] = [
            ...details.noDispatches.map(po => ({
              poNumber: po.poNo,
              supplier: po.supplier || 'Unknown Supplier',
              status: 'No Dispatches',
              expectedDate: new Date().toISOString(),
              items: [{
                name: 'Status',
                message: 'No dispatches have been created for this PO'
              }]
            })),
            ...details.unreceivedDispatches.map(po => ({
              poNumber: po.poNo,
              supplier: po.supplier || 'Unknown Supplier',
              status: 'Unreceived Dispatches',
              expectedDate: new Date().toISOString(),
              items: [{
                name: 'Pending Dispatches',
                message: `${po.unreceivedCount || 0} out of ${po.totalDispatches || 0} dispatches are pending receipt`
              }]
            })),
            ...details.partialReceipts.map(po => ({
              poNumber: po.poNo,
              supplier: po.supplier || 'Unknown Supplier',
              status: 'Partial Receipts',
              expectedDate: new Date().toISOString(),
              items: (po.pendingMaterials || []).map((m: PendingMaterial) => ({
                name: m.name,
                message: `${m.ordered - m.received} units pending out of ${m.ordered} ordered`
              }))
            }))
          ].sort((a, b) => {
            // Extract numbers from PO numbers for proper sorting
            const getPoNumber = (po: string) => {
              const match = po.match(/\d+/);
              return match ? parseInt(match[0]) : 0;
            };
            return getPoNumber(a.poNumber) - getPoNumber(b.poNumber);
          });
          setPendingDeliveries(pendingDeliveries)
          setLoadingDeliveries(false)
          return
        case 'Pending Payments':
          status = 'payment_pending'
          setModalType('payments')
          const paymentsResponse = await fetch(`/api/admin/pending-deliveries?status=${status}`)
          if (!paymentsResponse.ok) {
            throw new Error('Failed to fetch pending payments')
          }
          const paymentsData = await paymentsResponse.json()
          setPendingDeliveries(paymentsData.map((payment: any) => ({
            poNumber: payment.purchaseOrder?.poNumber || 'N/A',
            supplier: payment.purchaseOrder?.supplier?.name || 'Unknown Supplier',
            status: payment.status,
            expectedDate: payment.expectedDate || new Date().toISOString(),
            items: [{
              name: 'Payment Status',
              message: `Last payment: ${payment.lastPaymentAmount || 0} on ${payment.lastPaymentDate ? new Date(payment.lastPaymentDate).toLocaleDateString() : 'N/A'}`
            }]
          })))
          setLoadingDeliveries(false)
          return
        default:
          status = 'all'
          setModalType('purchase_orders')
          const response = await fetch(`/api/admin/pending-deliveries?status=${status}`)
          if (!response.ok) {
            throw new Error(`Failed to fetch ${cardName}`)
          }
          const data = await response.json()
          setPendingDeliveries(data)
          setLoadingDeliveries(false)
          return
      }

      console.log(`Fetching data for status: ${status}`)
      const response = await fetch(`/api/admin/pending-deliveries?status=${status}`)
      if (!response.ok) {
        throw new Error(`Failed to fetch ${cardName}`)
      }
      const data = await response.json()
      setPendingDeliveries(data)
    } catch (error) {
      console.error('Error in handleCardClick:', error)
      toast.error(`Failed to load ${cardName}`)
    } finally {
      setLoadingDeliveries(false)
    }
  }

  const statCards = [
    {
      name: 'Purchase Orders Overview',
      value: stats.totalPurchaseOrders,
      icon: DocumentTextIcon,
      color: 'bg-blue-500',
      clickable: true,
    },
    {
      name: 'Pending Purchase Orders',
      value: stats.pendingPOs,
      icon: DocumentTextIcon,
      color: 'bg-yellow-500',
      clickable: true,
    },
    {
      name: 'Approved Purchase Orders',
      value: stats.approvedPOs,
      icon: DocumentTextIcon,
      color: 'bg-green-500',
      clickable: true,
    },
    {
      name: 'Completed Purchase Orders',
      value: stats.completedPOs,
      icon: DocumentTextIcon,
      color: 'bg-purple-500',
      clickable: true,
    },
    {
      name: 'Active Suppliers',
      value: stats.totalSuppliers,
      icon: UserGroupIcon,
      color: 'bg-indigo-500',
      clickable: true,
    },
    {
      name: 'Pending Material Deliveries',
      value: stats.totalPendingDeliveries,
      icon: TruckIcon,
      color: 'bg-orange-500',
      clickable: true,
    },
    {
      name: 'Pending Payments',
      value: stats.totalPaymentsPending,
      icon: CurrencyDollarIcon,
      color: 'bg-red-500',
      clickable: true,
    }
  ]

  // Show loading state while checking authentication
  if (status === 'loading' || loading) {
    return (
      <div className="animate-pulse">
        <h1 className="text-2xl font-semibold text-gray-900 mb-6">Dashboard</h1>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="bg-gray-200 h-4 w-1/3 mb-2 rounded"></div>
                <div className="bg-gray-200 h-8 w-1/2 rounded"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // Don't render anything if not authenticated or not admin
  if (status === 'unauthenticated' || session?.user?.role !== 'admin') {
    return null
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold text-gray-900 mb-6">Administrative Dashboard</h1>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => (
          <div
            key={card.name}
            onClick={() => card.clickable && handleCardClick(card.name)}
            className={`bg-white overflow-hidden shadow rounded-lg cursor-pointer transition-transform hover:scale-105 ${
              card.clickable ? 'hover:shadow-lg' : ''
            }`}
          >
            <div className="p-5">
              <div className="flex items-center">
                <div className={`flex-shrink-0 rounded-md p-3 ${card.color}`}>
                  <card.icon className="h-6 w-6 text-white" aria-hidden="true" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">{card.name}</dt>
                    <dd className="text-lg font-semibold text-gray-900">{card.value}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <PendingDeliveriesModal
        isOpen={isDeliveriesModalOpen}
        onClose={() => setIsDeliveriesModalOpen(false)}
        title={modalTitle}
        deliveries={pendingDeliveries}
        isLoading={loadingDeliveries}
      />
    </div>
  )
}