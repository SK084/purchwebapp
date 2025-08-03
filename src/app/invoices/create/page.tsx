'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'react-hot-toast'
import ProformaInvoiceForm from '@/components/invoices/ProformaInvoiceForm'
import type { ProformaInvoiceFormData } from '@/components/invoices/ProformaInvoiceForm'

interface PurchaseOrder {
  _id: string
  poNo: string
  customPoNo: string
  poDate: string
  vendor: {
    _id: string
    name: string
    email: string
    vendorName: string
  }
  status: 'Draft' | 'Pending' | 'Approved' | 'Rejected' | 'Completed'
  deliveryDate: string
  qty: number
  unit: string
  amountWithGst: number
  advanceAmount: number
  advancePercentage: number
  advancePaid: number
  totalPaid: number
  paymentTerm: string
  division: string
  materials: {
    name: string
    description: string
    quantity: number
    unit: string
    baseAmount: number
    gstPercentage: number
    totalAmount: number
  }[]
}

export default function CreateInvoice() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([])

  useEffect(() => {
    const fetchPurchaseOrders = async () => {
      try {
        const response = await fetch('/api/purchase-orders?excludeInvoiced=true', {
          credentials: 'include',
          cache: 'no-store'
        })
        
        if (!response.ok) {
          throw new Error('Failed to fetch purchase orders')
        }

        const data = await response.json()
        setPurchaseOrders(data)
      } catch (error) {
        console.error('Error fetching purchase orders:', error)
        toast.error('Failed to fetch purchase orders')
      } finally {
        setIsLoading(false)
      }
    }

    fetchPurchaseOrders()
  }, [])

  const handleSubmit = async (data: FormData) => {
    console.log('Parent handleSubmit started');
    
    try {
      setIsSubmitting(true);

      // Validate form data before submission
      const purchaseOrderId = data.get('purchaseOrderId');
      const autoGenerateInv = data.get('autoGenerateInv') === 'true';
      const cpiNumber = data.get('cpiNumber');
      const invoiceDate = data.get('invoiceDate');
      const materials = data.get('materials');

      // Validate required fields
      if (!purchaseOrderId || !cpiNumber || !invoiceDate || !materials) {
        const missingFields = [];
        if (!purchaseOrderId) missingFields.push('Purchase Order');
        if (!cpiNumber) missingFields.push('Vendor\'s CPI Number');
        if (!invoiceDate) missingFields.push('Invoice Date');
        if (!materials) missingFields.push('Materials');
        
        throw new Error(`Please fill in all required fields: ${missingFields.join(', ')}`);
      }

      // Validate materials format
      try {
        const parsedMaterials = JSON.parse(materials as string);
        if (!Array.isArray(parsedMaterials) || parsedMaterials.length === 0) {
          throw new Error('Invalid materials data');
        }
      } catch (e) {
        throw new Error('Invalid materials format');
      }

      // Log the form data for debugging
      console.log('Form data being sent:', {
        purchaseOrderId: data.get('purchaseOrderId'),
        autoGenerateInv: autoGenerateInv,
        cpiNumber: data.get('cpiNumber'),
        invoiceDate: data.get('invoiceDate'),
        dueDate: data.get('dueDate'),
        materialsLength: materials ? (materials as string).length : 0,
        hasDocument: data.get('document') instanceof File
      });

      // Make the API request
      const response = await fetch('/api/proforma-invoices', {
        method: 'POST',
        body: data,
        credentials: 'include'
      });

      // Log response status
      console.log('API response status:', response.status);
      
      // Get response as text first to debug any issues
      const responseText = await response.text();
      console.log('Raw response text:', responseText);
      
      // Then parse it as JSON if possible
      let responseData;
      try {
        responseData = responseText ? JSON.parse(responseText) : {};
        console.log('API response data:', responseData);
      } catch (jsonError) {
        console.error('Error parsing response JSON:', jsonError);
        throw new Error(`Invalid response from server: ${responseText.substring(0, 100)}...`);
      }

      // Handle error responses
      if (!response.ok) {
        console.log('Response not OK:', response.status, responseData);
        
        let errorMessage = responseData.message || 'Failed to create proforma invoice';
        
        // Handle MongoDB duplicate key errors (common with invoice numbers)
        if (responseData.error === 'Duplicate key error' || 
            responseData.error === 'Duplicate invoice number for vendor' ||
            (errorMessage && (
              errorMessage.includes('duplicate key') || 
              errorMessage.includes('Duplicate invoice') ||
              errorMessage.includes('invoice number already exists')
            ))) {
          toast.error(errorMessage);
          return;
        }
        
        // Handle specific error types
        switch (response.status) {
          case 400:
            if (responseData.error === 'Duplicate proforma invoice') {
              toast.error(errorMessage);
              return;
            }
            if (responseData.error === 'Missing required fields') {
              toast.error(errorMessage);
              return;
            }
            break;
          case 401:
            errorMessage = 'You are not authorized. Please log in again.';
            break;
          case 500:
            errorMessage = responseData.message || 'Server error. Please try again later.';
            break;
        }
        
        toast.error(errorMessage);
        return;
      }

      // Handle success
      toast.success(responseData.message || 'Proforma invoice created successfully');
      
      // Navigate to invoices list after a short delay
      setTimeout(() => {
        router.push('/invoices');
      }, 1000);
      
    } catch (error) {
      // Handle any unexpected errors
      console.error('Error in handleSubmit:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create proforma invoice');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="md:flex md:items-center md:justify-between">
          <div className="flex-1 min-w-0">
            <h2 className="text-2xl font-bold leading-7 text-gray-900 sm:text-3xl sm:truncate">
              Create Proforma Invoice
            </h2>
          </div>
        </div>

        <div className="mt-8">
          <ProformaInvoiceForm
            purchaseOrders={purchaseOrders}
            onSubmit={handleSubmit}
            isSubmitting={isSubmitting}
          />
        </div>
      </div>
    </div>
  )
} 