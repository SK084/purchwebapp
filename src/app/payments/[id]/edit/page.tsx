'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import PaymentForm from '@/components/payments/PaymentForm'
import { IPayment } from '@/models/Payment'
import { PurchaseOrder, FormData } from '@/types/payment'

export default function EditPayment({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [payment, setPayment] = useState<IPayment | null>(null)
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([])
  const [vendors, setVendors] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchPaymentAndPurchaseOrders()
  }, [params.id])

  const fetchPaymentAndPurchaseOrders = async () => {
    try {
      setIsLoading(true)
      setError(null)
      
      // Fetch existing payment data
      const paymentResponse = await fetch(`/api/payments/${params.id}`, {
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!paymentResponse.ok) {
        throw new Error('Failed to fetch payment')
      }

      const paymentData: IPayment = await paymentResponse.json()
      console.log('Fetched payment data:', paymentData)
      setPayment(paymentData)

      // Helper to get ID, whether populated object or ObjectId
      const getObjectIdString = (obj: any) => {
        if (!obj) return null;
        return typeof obj === 'object' && '_id' in obj ? obj._id.toString() : obj.toString();
      };

      // Fetch all payments for this purchase order to calculate totalPaid
      const purchaseOrderIdString = getObjectIdString(paymentData.purchaseOrderId);
      if (purchaseOrderIdString) {
        const allPaymentsRes = await fetch(`/api/payments?poId=${purchaseOrderIdString}`)
        if (!allPaymentsRes.ok) {
          throw new Error('Failed to fetch all payments for PO')
        }
        let allPaymentsData = await allPaymentsRes.json()
        console.log('API: All payments for PO:', allPaymentsData);
        
        // Ensure allPaymentsData is an array
        if (!Array.isArray(allPaymentsData)) {
          allPaymentsData = [];
        }
        
        // Calculate totalPaid excluding the current payment being edited
        const calculatedTotalPaid = allPaymentsData.reduce((sum: number, p: any) => {
          return sum + (p._id !== paymentData._id.toString() ? p.amount : 0)
        }, 0)
        console.log('Calculated totalPaid (excluding current payment):', calculatedTotalPaid);

        // Fetch the full purchase order details to match the PurchaseOrder type for PaymentForm
        const poResponse = await fetch(`/api/purchase-orders/${purchaseOrderIdString}`);
        if (!poResponse.ok) {
          throw new Error('Failed to fetch full purchase order details');
        }
        const poData: PurchaseOrder = await poResponse.json();

        setPurchaseOrders([{ ...poData, totalPaid: calculatedTotalPaid }]);
      }

    } catch (err: any) {
      setError(err.message || 'An error occurred while fetching the payment')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (data: FormData) => {
    try {
      setIsSubmitting(true)
      setError(null)

      console.log('Submitting payment update:', data)

      const response = await fetch(`/api/payments/${params.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to update payment')
      }

      router.push('/payments')
      router.refresh()
    } catch (err: any) {
      setError(err.message || 'An error occurred while updating the payment')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="bg-white shadow sm:rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
                <div className="space-y-4">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="bg-white shadow sm:rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <div className="p-4 text-sm text-red-700 bg-red-100 rounded-lg" role="alert">
                {error}
              </div>
              <div className="mt-4">
                <button
                  onClick={() => router.push('/payments')}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  Return to Payments
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!payment || purchaseOrders.length === 0) {
    return (
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="bg-white shadow sm:rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <div className="p-4 text-sm text-yellow-700 bg-yellow-100 rounded-lg" role="alert">
                Payment or associated Purchase Order data not found.
              </div>
              <div className="mt-4">
                <button
                  onClick={() => router.push('/payments')}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  Return to Payments
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Convert payment to the format expected by PaymentForm
  const initialFormData: FormData = {
    amount: payment.amount,
    paymentDate: new Date(payment.paymentDate).toISOString().split('T')[0], // Format to YYYY-MM-DD
    paymentMethod: payment.paymentMethod,
    referenceNumber: payment.referenceNumber,
    remarks: payment.remarks,
  };

  // Find the specific purchase order from the fetched list to pass to the form
  const currentPurchaseOrder = purchaseOrders[0]; // Assuming only one PO is relevant for this payment
  console.log('Passing to PaymentForm - purchaseOrder:', currentPurchaseOrder);
  console.log('Passing to PaymentForm - initialFormData:', initialFormData);

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <div className="bg-white shadow sm:rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h1 className="text-2xl font-semibold text-gray-900 mb-6">Edit Payment</h1>
            
            {error && (
              <div className="mb-4 p-4 text-sm text-red-700 bg-red-100 rounded-lg" role="alert">
                {error}
              </div>
            )}

            <PaymentForm
              purchaseOrder={currentPurchaseOrder}
              paymentType={payment.paymentType}
              initialFormData={initialFormData}
              onSubmit={handleSubmit}
              onCancel={() => router.push('/payments')}
            />
          </div>
        </div>
      </div>
    </div>
  )
} 