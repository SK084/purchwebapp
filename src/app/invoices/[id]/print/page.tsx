'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import InvoicePrintView from '@/components/InvoicePrintView'
import { toast } from 'react-hot-toast'

interface InvoiceItem {
  description: string
  quantity: number
  unitPrice: number
}

interface Invoice {
  _id: string
  invoiceNumber: string
  date: string
  dueDate: string
  customerName: string
  customerEmail: string
  status: 'pending' | 'paid' | 'overdue'
  total: number
  items: InvoiceItem[]
  notes?: string
}

export default function PrintInvoice({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchInvoice()
  }, [params.id])

  useEffect(() => {
    // Automatically trigger print dialog when invoice is loaded
    if (invoice) {
      window.print()
    }
  }, [invoice])

  const fetchInvoice = async () => {
    try {
      const response = await fetch(`/api/invoices/${params.id}`)
      if (!response.ok) throw new Error('Failed to fetch invoice')
      const data = await response.json()
      setInvoice(data)
    } catch (error) {
      toast.error('Error loading invoice')
      console.error(error)
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    )
  }

  if (!invoice) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900">Invoice not found</h1>
          <button
            onClick={() => router.back()}
            className="mt-4 text-indigo-600 hover:text-indigo-800"
          >
            Go Back
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Print Controls - Only visible on screen */}
      <div className="print:hidden fixed top-4 right-4 flex space-x-4">
        <button
          onClick={() => window.print()}
          className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
        >
          Print
        </button>
        <button
          onClick={() => router.back()}
          className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
        >
          Back
        </button>
      </div>

      {/* Invoice Print View */}
      <InvoicePrintView
        invoice={invoice}
        companyName="Your Company Name" // Replace with your company details
        companyAddress="123 Business Street, City, Country"
        companyEmail="contact@yourcompany.com"
        companyPhone="+1 234 567 890"
      />
    </>
  )
} 