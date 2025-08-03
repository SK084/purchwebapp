'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'react-hot-toast'
import { useSession } from 'next-auth/react'
import { ISupplier } from '@/models/Supplier'
import { IPurchaseOrder } from '@/types/purchase-order'

interface PopulatedPurchaseOrder {
  _id: string;
  vendor: ISupplier;
  poNo: string;
  customPoNo?: string;
  status: string;
  amountWithGst: number;
  advancePercentage: number;
  advanceAmount: number;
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

export default function InvoicePage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const { data: session } = useSession()
  const [invoice, setInvoice] = useState<ProformaInvoice | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchInvoice = async () => {
      if (!session) {
        console.log('No session, waiting for authentication...');
        return;
      }

      try {
        console.log('Fetching invoice...'); // Debug log
        const response = await fetch(`/api/proforma-invoices/${params.id}`, {
          credentials: 'include',
          cache: 'no-store',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        console.log('Response status:', response.status); // Debug log

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to fetch invoice');
        }

        const data = await response.json();
        console.log('Fetched invoice:', data); // Debug log
        
        // Ensure dates are properly formatted
        const formattedData = {
          ...data,
          invoiceDate: data.invoiceDate ? new Date(data.invoiceDate).toISOString() : null,
          dueDate: data.dueDate ? new Date(data.dueDate).toISOString() : null,
          purchaseOrder: data.purchaseOrder ? {
            ...data.purchaseOrder,
            vendor: data.purchaseOrder.vendor || null
          } : null
        };
        
        console.log('Formatted data:', formattedData); // Debug log
        setInvoice(formattedData);
      } catch (error) {
        console.error('Error fetching invoice:', error);
        setError(error instanceof Error ? error.message : 'Failed to fetch invoice');
        toast.error('Failed to load invoice');
      } finally {
        setIsLoading(false);
      }
    };

    fetchInvoice();
  }, [session, params.id]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
          </div>
        </div>
      </div>
    )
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

  if (!invoice) {
    return (
      <div className="min-h-screen bg-gray-100 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="bg-white rounded-lg shadow p-6">
            <h1 className="text-2xl font-semibold text-gray-900">Invoice Not Found</h1>
            <p className="mt-2 text-gray-600">The requested invoice could not be found.</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-lg shadow">
          {/* Header */}
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <h1 className="text-2xl font-semibold text-gray-900">
                Proforma Invoice #{invoice.invoiceNo}
              </h1>
              <div className="flex space-x-3">
                <button
                  onClick={() => router.push(`/invoices/${invoice._id}/edit`)}
                  className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700"
                >
                  Edit
                </button>
                <button
                  onClick={() => router.push(`/invoices/${invoice._id}/print`)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  Print
                </button>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="px-6 py-4">
            {/* Invoice Details */}
            <div className="grid grid-cols-2 gap-6 mb-6">
              <div>
                <h2 className="text-lg font-medium text-gray-900 mb-4">Invoice Details</h2>
                <dl className="space-y-2">
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Invoice Number</dt>
                    <dd className="text-sm text-gray-900">{invoice.invoiceNo}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Invoice Date</dt>
                    <dd className="text-sm text-gray-900">
                      {invoice.invoiceDate ? new Date(invoice.invoiceDate).toLocaleDateString() : 'N/A'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Due Date</dt>
                    <dd className="text-sm text-gray-900">
                      {invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString() : 'N/A'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Status</dt>
                    <dd className="text-sm text-gray-900">{invoice.status}</dd>
                  </div>
                </dl>
              </div>
              <div>
                <h2 className="text-lg font-medium text-gray-900 mb-4">Purchase Order Details</h2>
                <dl className="space-y-2">
                  <div>
                    <dt className="text-sm font-medium text-gray-500">PO Number</dt>
                    <dd className="text-sm text-gray-900">
                      {invoice.purchaseOrder?.poNo || 'N/A'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Vendor</dt>
                    <dd className="text-sm text-gray-900">
                      {invoice.purchaseOrder?.vendor?.vendorName || 'N/A'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Total Amount</dt>
                    <dd className="text-sm text-gray-900">
                      ₹{(invoice.purchaseOrder?.amountWithGst || 0).toFixed(2)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Advance Percentage</dt>
                    <dd className="text-sm text-gray-900">
                      {(invoice.purchaseOrder?.advancePercentage || 0).toFixed(2)}%
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Advance Amount</dt>
                    <dd className="text-sm text-gray-900">
                      ₹{(invoice.purchaseOrder?.advanceAmount || 0).toFixed(2)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Status</dt>
                    <dd className="text-sm text-gray-900">
                      {invoice.purchaseOrder?.status || 'N/A'}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Items Table */}
            <div className="mt-8">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Items</h2>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Description
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Quantity
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Unit Price
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Amount
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        GST Rate
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        GST Amount
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {invoice.items && invoice.items.length > 0 ? (
                      invoice.items.map((item, index) => (
                        <tr key={index}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {item.description}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {item.quantity} {item.unit}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            ₹{(item.unitPrice || 0).toFixed(2)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            ₹{(item.amount || 0).toFixed(2)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {item.gstRate || 0}%
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            ₹{(item.gstAmount || 0).toFixed(2)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            ₹{(item.totalAmount || 0).toFixed(2)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="px-6 py-4 text-center text-sm text-gray-500">
                          No items found for this invoice
                        </td>
                      </tr>
                    )}
                  </tbody>
                  <tfoot className="bg-gray-50">
                    <tr>
                      <td colSpan={6} className="px-6 py-4 text-right text-sm font-medium text-gray-900">
                        Total
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        ₹{((invoice.total) || 0).toFixed(2)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
} 