'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'react-hot-toast'
import { PlusIcon } from '@heroicons/react/24/outline'
import ProformaInvoiceList from '@/components/invoices/ProformaInvoiceList'
import { useSession } from 'next-auth/react'
import { ISupplier } from '@/models/Supplier'
import { IPurchaseOrder } from '@/types/purchase-order'

interface PopulatedPurchaseOrder extends Omit<IPurchaseOrder, 'vendor'> {
  vendor: ISupplier;
}

interface ProformaInvoice {
  _id: string;
  invoiceNo: string;
  invoiceDate: string;
  dueDate: string;
  purchaseOrder: PopulatedPurchaseOrder;
  total: number;
  status: string;
  createdBy: string;
  documentPath?: string | null;
  items: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
    amount: number;
    gstRate: number;
    gstAmount: number;
    totalAmount: number;
    unit: string;
    materialCode: string;
  }>;
}

export default function InvoicesPage() {
  const router = useRouter()
  const { data: session } = useSession()
  const [invoices, setInvoices] = useState<ProformaInvoice[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchInvoices = async () => {
      if (!session) {
        return;
      }

      try {
        const response = await fetch('/api/proforma-invoices', {
          credentials: 'include',
          cache: 'no-store',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to fetch invoices');
        }

        const data = await response.json();
        
        if (!Array.isArray(data)) {
          throw new Error('Invalid response format: expected an array');
        }
        
        // Ensure all dates are properly formatted
        const formattedData = data.map((invoice: any) => {
          return {
            ...invoice,
            invoiceDate: invoice.invoiceDate ? new Date(invoice.invoiceDate).toISOString() : null,
            dueDate: invoice.dueDate ? new Date(invoice.dueDate).toISOString() : null,
            purchaseOrder: invoice.purchaseOrder ? {
              ...invoice.purchaseOrder,
              vendor: invoice.purchaseOrder.vendor || null
            } : null
          };
        });
        
        setInvoices(formattedData);
      } catch (error) {
        console.error('Error fetching invoices:', error);
        setError(error instanceof Error ? error.message : 'Failed to fetch invoices');
        toast.error('Failed to load invoices');
      } finally {
        setIsLoading(false);
      }
    };

    fetchInvoices();
  }, [session]);

  const handleView = (id: string) => {
    router.push(`/invoices/${id}`)
  }

  const handleEdit = (id: string) => {
    router.push(`/invoices/${id}/edit`)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this invoice?')) {
      return
    }

    try {
      const response = await fetch(`/api/proforma-invoices/${id}`, {
        method: 'DELETE',
        credentials: 'include',
        cache: 'no-store'
      })

      if (!response.ok) {
        throw new Error('Failed to delete invoice')
      }

      setInvoices(invoices.filter(invoice => invoice._id !== id))
      toast.success('Invoice deleted successfully')
    } catch (error) {
      console.error('Error deleting invoice:', error)
      toast.error('Failed to delete invoice')
    }
  }

  const handlePrint = (id: string) => {
    router.push(`/invoices/${id}/print`)
  }

  const handleAdd = () => {
    router.push('/invoices/create')
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="bg-white rounded-lg shadow p-6">
            <h1 className="text-2xl font-semibold text-red-600">Error</h1>
            <p className="mt-2 text-gray-600">{error}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-semibold text-gray-900">Proforma Invoices</h1>
          <button
            onClick={handleAdd}
            className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            <PlusIcon className="-ml-1 mr-2 h-5 w-5" aria-hidden="true" />
            New Invoice
          </button>
        </div>

        <ProformaInvoiceList
          invoices={invoices}
          isLoading={isLoading}
          onView={handleView}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onPrint={handlePrint}
          onAdd={handleAdd}
        />
      </div>
    </div>
  )
} 