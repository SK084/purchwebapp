'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { MaterialDispatchForm } from '@/components/dispatch/MaterialDispatchForm'
import { IMaterialDispatch, IMaterialDispatchInput } from '@/types/material-dispatch'
import { IPurchaseOrder } from '@/types/purchase-order'
import { toast } from 'react-hot-toast'
import LoadingSpinner from '@/components/common/LoadingSpinner' // Assuming you have this

export default function EditMaterialDispatchPage() {
  const router = useRouter()
  const params = useParams()
  const dispatchId = params.id as string

  const [dispatch, setDispatch] = useState<IMaterialDispatch | null>(null)
  const [purchaseOrders, setPurchaseOrders] = useState<IPurchaseOrder[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!dispatchId) return;

    const fetchData = async () => {
      setIsLoading(true)
      try {
        // Fetch existing dispatch data
        const dispatchRes = await fetch(`/api/material-dispatches/${dispatchId}`)
        if (!dispatchRes.ok) {
          const errorData = await dispatchRes.json()
          throw new Error(errorData.error || 'Failed to fetch dispatch details')
        }
        const dispatchData: IMaterialDispatch = await dispatchRes.json()
        setDispatch(dispatchData)

        // Fetch purchase orders for the dropdown
        // Only show POs that have not had a full receipt created yet
        const poRes = await fetch('/api/purchase-orders?status=Approved&status=Partially Dispatched&excludeReceived=true') 
        if (!poRes.ok) {
          const errorData = await poRes.json()
          throw new Error(errorData.error || 'Failed to fetch purchase orders')
        }
        const poData: IPurchaseOrder[] = await poRes.json()
        setPurchaseOrders(poData)

      } catch (error) {
        console.error('Error fetching data for edit page:', error)
        toast.error(error instanceof Error ? error.message : 'Failed to load data for editing')
        router.push('/dispatch') // Redirect if data loading fails
      } finally {
        setIsLoading(false)
      }
    }
    fetchData()
  }, [dispatchId, router])

  const handleSubmit = async (formDataValues: IMaterialDispatchInput & { docketDocument?: File | null, removeDocketDocument?: boolean }) => {
    setIsSubmitting(true)
    
    const formData = new FormData();

    // Append all fields from formDataValues to formData
    // For dates or other specific types, ensure they are in the correct string format if needed by the API for FormData
    Object.entries(formDataValues).forEach(([key, value]) => {
      if (key === 'docketDocument' && value instanceof File) {
        formData.append('document', value);
      } else if (key === 'removeDocketDocument' && typeof value === 'boolean') {
        formData.append(key, String(value)); // Send boolean as string 'true' or 'false'
      } else if (key === 'dispatchDate' && value instanceof Date) {
        formData.append(key, value.toISOString());
      } else if (value !== null && value !== undefined) { // Avoid appending null/undefined unless API handles it
        formData.append(key, String(value));
      }
    });

    // Ensure purchaseOrderId is always sent if present, even if not changed (API expects it for certain checks maybe)
    // This is usually handled by the form itself including all relevant fields.
    // If initialData.purchaseOrderId was part of the form values, it's already included.

    try {
      const response = await fetch(`/api/material-dispatches/${dispatchId}`, {
        method: 'PUT',
        // headers: { 'Content-Type': 'application/json' }, // Remove for FormData
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to update dispatch')
      }

      toast.success('Material dispatch updated successfully!')
      router.push('/dispatch')
    } catch (error) {
      console.error('Error updating dispatch:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to update dispatch')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!dispatch) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <p>Dispatch not found or could not be loaded.</p>
      </div>
    )
  }
  
  // Prepare initialData for the form
  const initialFormData: Partial<IMaterialDispatch> & {
      docketDocumentUrl?: string;
      docketDocumentFilename?: string;
  } = {
    ...dispatch,
    purchaseOrder: typeof dispatch.purchaseOrder === 'string' 
      ? dispatch.purchaseOrder 
      : (dispatch.purchaseOrder as IPurchaseOrder)?._id?.toString(),
    dispatchDate: dispatch.dispatchDate ? new Date(dispatch.dispatchDate) : undefined,
    docketDocumentUrl: dispatch.docketDocumentUrl,
    docketDocumentFilename: dispatch.docketDocumentFilename
  };
  
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="bg-white shadow sm:rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h1 className="text-xl font-semibold text-gray-900 mb-6">Edit Material Dispatch</h1>
            <MaterialDispatchForm
              initialData={initialFormData}
              purchaseOrders={purchaseOrders}
              onSubmit={handleSubmit}
              isLoading={isSubmitting}
            />
          </div>
        </div>
      </div>
    </div>
  )
} 