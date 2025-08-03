"use client";

import { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import Link from 'next/link'
import { format } from 'date-fns'
import { useRouter } from 'next/navigation'
import { PlusIcon, FunnelIcon, ArrowPathIcon } from '@heroicons/react/24/outline'
import PaymentDetailsCard from '@/components/payments/PaymentDetailsCard'
import PaymentFilters from '@/components/payments/PaymentFilters'
import PaymentAnalytics from '@/components/payments/PaymentAnalytics'
import PaymentList from '@/components/payments/PaymentList'
import PaymentForm from '@/components/payments/PaymentForm'
import PaymentExport from '@/components/payments/PaymentExport'
import { Payment, PurchaseOrder, ProformaInvoice } from '@/types/payment'
import PaymentLists from '@/components/payments/PaymentLists'

interface APIResponse<T> {
  data: T[];
  success: boolean;
  message?: string;
}

export default function Payments() {
  const router = useRouter()
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([])
  const [proformaInvoices, setProformaInvoices] = useState<ProformaInvoice[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showPaymentForm, setShowPaymentForm] = useState(false)
  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null)
  const [selectedInvoice, setSelectedInvoice] = useState<ProformaInvoice | null>(null)
  const [paymentType, setPaymentType] = useState<'advance' | 'balance' | 'partial'>('advance')
  const [searchTerm, setSearchTerm] = useState('')
  const [searchType, setSearchType] = useState<'vendor' | 'po' | 'amount'>('vendor')
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'partial' | 'paid'>('all')
  const [paymentTypeFilter, setPaymentTypeFilter] = useState<'all' | 'advance' | 'partial' | 'final'>('all')
  const [showFilters, setShowFilters] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      setError(null)

      // Add retry logic for API calls
      const fetchWithRetry = async (url: string, retries = 3): Promise<any> => {
        let lastError;
        for (let i = 0; i < retries; i++) {
          try {
            console.log(`Fetching ${url}, attempt ${i + 1}`)
            const response = await fetch(url)
            
            if (!response.ok) {
              const errText = await response.text()
              console.error(`HTTP error! status: ${response.status}, body:`, errText)
              throw new Error(`HTTP error! status: ${response.status}`)
            }
            
            const data = await response.json()
            console.log(`Raw response from ${url}:`, data)
            
            // Standardize the response format
            if (data && typeof data === 'object') {
              // Check if the API indicates an error
              if (data.success === false) {
                throw new Error(data.message || 'API returned error')
              }
              
              // Handle different response formats
              if (Array.isArray(data)) {
                return data // Direct array response
              }
              if ('data' in data && Array.isArray(data.data)) {
                return data.data // Standard API response with data field
              }
              return data // Other object response
            }
            
            throw new Error('Invalid API response format')
          } catch (error) {
            console.error(`Attempt ${i + 1} failed for ${url}:`, error)
            lastError = error
            if (i === retries - 1) throw error
            await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1))) // Exponential backoff
          }
        }
        throw lastError
      }

      // Execute API calls in parallel with proper error handling
      const [posData, invoicesData, paymentsData] = await Promise.all([
        fetchWithRetry('/api/purchase-orders').catch(err => {
          console.error('Purchase orders fetch failed:', err)
          throw new Error('Failed to fetch purchase orders: ' + err.message)
        }),
        fetchWithRetry('/api/proforma-invoices').catch(err => {
          console.error('Proforma invoices fetch failed:', err)
          throw new Error('Failed to fetch invoices: ' + err.message)
        }),
        fetchWithRetry('/api/payments').catch(err => {
          console.error('Payments fetch failed:', err)
          throw new Error('Failed to fetch payments: ' + err.message)
        })
      ]);

      // Validate data arrays
      if (!Array.isArray(posData) || !Array.isArray(invoicesData) || !Array.isArray(paymentsData)) {
        console.error('Invalid data structure:', { posData, invoicesData, paymentsData })
        throw new Error('Invalid data structure received from API')
      }

      // Enhance payments with full PO data
      const enhancedPayments = paymentsData.map((payment) => {
        const matchingPO = posData.find((po) => {
          const paymentPoId = typeof payment.purchaseOrderId === 'string' 
            ? payment.purchaseOrderId 
            : payment.purchaseOrderId?._id;
          
          return po._id === paymentPoId;
        });
        
        const matchingInvoices = invoicesData.filter((inv) => {
          const poId = typeof inv.purchaseOrderId === 'string' 
            ? inv.purchaseOrderId 
            : inv.purchaseOrderId?._id;
          
          const paymentPoId = typeof payment.purchaseOrderId === 'string' 
            ? payment.purchaseOrderId 
            : payment.purchaseOrderId?._id;
          
          return poId === paymentPoId;
        });
        
        return {
          ...payment,
          purchaseOrderId: matchingPO ? {
            _id: matchingPO._id,
            poNo: matchingPO.poNo,
            customPoNo: matchingPO.customPoNo
          } : payment.purchaseOrderId,
          proformaInvoices: matchingInvoices
        }
      })

      setPurchaseOrders(posData)
      setProformaInvoices(invoicesData)
      setPayments(enhancedPayments)
    } catch (err) {
      console.error('Error fetching data:', err)
      const errorMessage = err instanceof Error ? err.message : 'An error occurred while fetching data'
      setError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setLoading(false)
      setIsRefreshing(false)
    }
  }

  const handlePayAdvance = (po: PurchaseOrder) => {
    setSelectedPO(po)
    setSelectedInvoice(null)
    setPaymentType('advance')
    setShowPaymentForm(true)
  }

  const handlePayBalance = (po: PurchaseOrder, invoice?: ProformaInvoice) => {
    setSelectedPO(po)
    setSelectedInvoice(invoice || null)
    setPaymentType('balance')
    setShowPaymentForm(true)
  }

  const handlePayPartial = (po: PurchaseOrder, invoice?: ProformaInvoice) => {
    setSelectedPO(po)
    setSelectedInvoice(invoice || null)
    setPaymentType('partial')
    setShowPaymentForm(true)
  }

  const handlePaymentSubmit = async (data: any) => {
    try {
      const response = await fetch('/api/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        throw new Error('Failed to create payment')
      }

      await fetchData()
      setShowPaymentForm(false)
      toast.success('Payment created successfully')
    } catch (err) {
      console.error('Error creating payment:', err)
      toast.error(err instanceof Error ? err.message : 'Failed to create payment')
    }
  }

  const handleEdit = (po: PurchaseOrder) => {
    router.push(`/payments/${po._id}/edit`)
  }

  const handleDelete = async (po: PurchaseOrder) => {
    if (!confirm('Are you sure you want to delete this payment?')) {
      return
    }

    try {
      const response = await fetch(`/api/payments/${po._id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to delete payment')
      }

      await fetchData()
      toast.success('Payment deleted successfully')
    } catch (err) {
      console.error('Error deleting payment:', err)
      toast.error(err instanceof Error ? err.message : 'Failed to delete payment')
    }
  }

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await fetchData()
    setIsRefreshing(false)
    toast.success('Payments refreshed')
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="py-10">
        <header>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h1 className="text-3xl font-bold leading-tight text-gray-900">
              Payments Management
            </h1>
          </div>
        </header>
        <main>
          <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
            <PaymentLists />
          </div>
        </main>
      </div>
    </div>
  )
} 