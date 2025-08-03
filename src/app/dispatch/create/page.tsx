'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { MaterialDispatchForm } from '@/components/dispatch/MaterialDispatchForm'
import { IMaterialDispatchInput } from '@/types/material-dispatch';
import { IPurchaseOrder } from '@/types/purchase-order'
import { toast } from 'react-hot-toast'
import Link from 'next/link'
import { ChevronLeftIcon } from '@heroicons/react/24/outline'
import { useSession } from 'next-auth/react'
import LoadingSpinner from '@/components/common/LoadingSpinner';

export default function CreateMaterialDispatchPage() {
  console.log('CreateMaterialDispatchPage mounted');
  
  const router = useRouter()
  const { data: session, status: authStatus } = useSession()
  const [purchaseOrders, setPurchaseOrders] = useState<IPurchaseOrder[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isPageLoading, setIsPageLoading] = useState(true);

  useEffect(() => {
    console.log('CreateMaterialDispatchPage useEffect', { authStatus });

    if (authStatus === 'loading') {
      console.log('Auth status is loading, returning');
      return;
    }

    if (authStatus === 'unauthenticated') {
      console.log('User is unauthenticated, redirecting to login');
      toast.error('Please log in to create a dispatch.')
      router.push('/auth/signin')
      return;
    }

    if (authStatus === 'authenticated') {
      console.log('User is authenticated, fetching purchase orders');
      const fetchPurchaseOrders = async () => {
        setIsLoading(true);
        setIsPageLoading(true);
        try {
          console.log('Making API call to fetch purchase orders...');
          // Fetch purchase orders with Completed or Approved status
          const response = await fetch('/api/purchase-orders?status=Approved,Completed&excludeDispatched=true', {
            headers: { 
              'Cache-Control': 'no-cache',
              'Accept': 'application/json'
            }
          });
          
          console.log('API Response status:', response.status);
          console.log('API Response headers:', Object.fromEntries(response.headers.entries()));
          
          if (!response.ok) {
            if (response.status === 401) {
              console.log('Session expired, redirecting to login');
              toast.error('Session expired. Please log in again.');
              router.push('/auth/signin');
              return;
            }
            const errorData = await response.json();
            console.error('API Error:', errorData);
            throw new Error(errorData.message || 'Failed to fetch purchase orders');
          }
          
          const purchaseOrders = await response.json();
          console.log('Raw API Response:', {
            totalOrders: purchaseOrders.length,
            orders: purchaseOrders.map((po: any) => ({
              poNo: po.poNo,
              status: po.status,
              paymentStatus: po.paymentStatus,
              totalPaid: po.totalPaid,
              amountWithGst: po.amountWithGst,
              vendor: po.vendor?.vendorName || 'Unknown'
            }))
          });
          
          // No need to filter on client side since we're filtering on server
          setPurchaseOrders(purchaseOrders);
        } catch (err) {
          console.error('Error in fetchPurchaseOrders:', err);
          toast.error(err instanceof Error ? err.message : 'Failed to fetch purchase orders');
        } finally {
          setIsLoading(false);
          setIsPageLoading(false);
        }
      };
      fetchPurchaseOrders();
    }
  }, [router, authStatus]);

  const handleSubmit = async (data: IMaterialDispatchInput) => {
    if (authStatus !== 'authenticated') {
      toast.error('Authentication error. Please log in again.')
      router.push('/auth/signin')
      return
    }

    setIsLoading(true)
    try {
      const formData = new FormData();
      
      // Required fields
      if (!data.purchaseOrder) {
        throw new Error('Purchase Order is required');
      }
      formData.append('purchaseOrder', data.purchaseOrder);
      
      // Handle dispatch date
      const dispatchDate = data.dispatchDate ? new Date(data.dispatchDate) : new Date();
      if (isNaN(dispatchDate.getTime())) {
        throw new Error('Invalid dispatch date');
      }
      formData.append('dispatchDate', dispatchDate.toISOString());
      
      // Optional fields - only append if they have non-empty values
      const optionalFields = [
        'transporterName',
        'docketNo',
        'vehicleNo',
        'driverName',
        'driverContact',
        'remarks'
      ] as const;
      
      optionalFields.forEach(field => {
        const value = data[field]?.trim();
        if (value) {
          formData.append(field, value);
        }
      });
      
      // Handle file upload
      if (data.docketDocument instanceof File) {
        formData.append('document', data.docketDocument);
      }

      const response = await fetch('/api/material-dispatches', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ 
          error: `Failed to create dispatch. Server responded with ${response.status} ${response.statusText || ''}`.trim() 
        }));
        console.error('Server error response:', errorData);
        
        // Handle specific validation errors
        if (errorData.error === 'Validation error' && errorData.details) {
          const errorMessages = Object.values(errorData.details)
            .map((err: any) => err.message || err.toString())
            .join(', ');
          throw new Error(`Validation failed: ${errorMessages}`);
        }
        
        throw new Error(errorData.error || errorData.message || 'Failed to create dispatch');
      }

      toast.success('Dispatch created successfully')
      router.push('/dispatch')
    } catch (error) {
      console.error('Error creating dispatch:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to create dispatch')
    } finally {
      setIsLoading(false)
    }
  }

  if (authStatus === 'loading' || isPageLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-50">
        <LoadingSpinner size="lg" />
      </div>
    )
  }
  
  if (authStatus === 'unauthenticated') {
    return (
      <div className="flex flex-col justify-center items-center min-h-screen bg-gray-50 p-4">
        <p className="text-gray-700 mb-4">Redirecting to login...</p>
        <LoadingSpinner size="md" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            href="/dispatch"
            className="flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-800"
          >
            <ChevronLeftIcon className="mr-2 h-5 w-5" />
            Back to Dispatch List
          </Link>
        </div>
        <div className="bg-white shadow sm:rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h1 className="text-xl font-semibold text-gray-900 mb-6">Create Material Dispatch</h1>
            <MaterialDispatchForm
              purchaseOrders={purchaseOrders}
              onSubmit={handleSubmit}
              isLoading={isLoading}
            />
          </div>
        </div>
      </div>
    </div>
  )
}