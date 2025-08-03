'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import PaymentForm from '@/components/payments/PaymentForm'

interface PurchaseOrder {
  _id: string
  poNo: string
  customPoNo?: string
}

interface Vendor {
  _id: string
  name: string
}

export default function NewPayment() {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([])
  const [vendors, setVendors] = useState<Vendor[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [posResponse, vendorsResponse] = await Promise.all([
          fetch('/api/purchase-orders'),
          fetch('/api/vendors')
        ])

        if (!posResponse.ok || !vendorsResponse.ok) {
          throw new Error('Failed to fetch required data')
        }

        const [posData, vendorsData] = await Promise.all([
          posResponse.json(),
          vendorsResponse.json()
        ])

        setPurchaseOrders(posData)
        setVendors(vendorsData)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load required data')
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [])

  const handleSubmit = async (data: any) => {
    try {
      setIsSubmitting(true)
      setError(null)

      const response = await fetch('/api/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to create payment')
      }

      router.push('/payments')
      router.refresh()
    } catch (err: any) {
      setError(err.message || 'An error occurred while creating the payment')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancel = () => {
    router.push('/payments')
  }

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
            <p className="mt-4 text-sm text-gray-500">Loading...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <div className="bg-white shadow sm:rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h1 className="text-2xl font-semibold text-gray-900 mb-6">Create New Payment</h1>
            
            {error && (
              <div className="mb-4 p-4 text-sm text-red-700 bg-red-100 rounded-lg" role="alert">
                {error}
              </div>
            )}

            <PaymentForm
              onSubmit={handleSubmit}
              onCancel={handleCancel}
              purchaseOrders={purchaseOrders}
              vendors={vendors}
            />
          </div>
        </div>
      </div>
    </div>
  )
} 