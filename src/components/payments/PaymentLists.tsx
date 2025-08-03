'use client'

import { useState, useEffect } from 'react'
import { format, differenceInDays, startOfMonth, endOfMonth, parseISO } from 'date-fns'
import { toast } from 'react-hot-toast'
import PaymentForm from './PaymentForm'
import PaymentSummary from './PaymentSummary'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from "@/lib/dbConnect"
import type { 
  Payment, 
  PurchaseOrder, 
  ProformaInvoice, 
  ISupplier,
  PaymentStatus,
  PaymentType,
  MaterialDispatchStatus 
} from '@/types/payment'
import { Types } from 'mongoose'
import { EyeIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline'

// Extended types for API responses
interface ExtendedProformaInvoice extends ProformaInvoice {
  createdAt: string
}

interface Material {
  name: string
  description: string
  quantity: number
  unit: string
  baseAmount: number
  gstPercentage: number
  totalAmount: number
}

interface ExtendedPurchaseOrder extends Omit<PurchaseOrder, 'vendor' | 'materials'> {
  vendor: ISupplier
  materials: Material[]
  remainingBalance?: number
  proformaInvoices?: ExtendedProformaInvoice[]
  baseAmount: number
  advancePercentage: number
}

// Create a type that matches the Payment interface exactly
type BasePayment = Omit<Payment, 'purchaseOrderId'> & {
  purchaseOrderId: ExtendedPurchaseOrder
}

interface ExtendedPayment extends BasePayment {}

// Simple types for PaymentSummary component
interface SimplePurchaseOrder {
  _id: string
  amountWithGst: number
  advanceAmount: number
}

interface SimplePayment {
  _id: string
  amount: number
  paymentType: PaymentType
  status: PaymentStatus
}

type DueDays = number | '-'

export default function PaymentLists() {
  const [advancePendingList, setAdvancePendingList] = useState<ExtendedPurchaseOrder[]>([])
  const [balancePendingList, setBalancePendingList] = useState<ExtendedPurchaseOrder[]>([])
  const [paidAdvanceList, setPaidAdvanceList] = useState<ExtendedPayment[]>([])
  const [paidFullList, setPaidFullList] = useState<ExtendedPayment[]>([])
  const [loading, setLoading] = useState(true)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [selectedPO, setSelectedPO] = useState<ExtendedPurchaseOrder | null>(null)
  const [paymentType, setPaymentType] = useState<PaymentType>('advance')
  const [activeTab, setActiveTab] = useState('summary')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    try {
      fetchData();
    } catch (error) {
      console.error("Error in initial data fetch:", error);
      setError(error instanceof Error ? error.message : "Failed to initialize data");
      setLoading(false);
    }
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      const fetchWithRetry = async (url: string, retries = 3): Promise<any> => {
        let lastError;
        for (let i = 0; i < retries; i++) {
          try {
            const response = await fetch(url);
            if (!response.ok) {
              throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            // Handle response data safely
            let data;
            try {
              data = await response.json();
            } catch (jsonError) {
              console.error(`Failed to parse JSON from ${url}:`, jsonError);
              throw new Error(`Invalid JSON response from ${url}`);
            }
            
            if (data && typeof data === 'object') {
              if (data.success === false) {
                throw new Error(data.message || 'API returned error');
              }
              if (Array.isArray(data)) return data;
              if ('data' in data && Array.isArray(data.data)) return data.data;
              return data;
            }
            throw new Error('Invalid API response format');
          } catch (error) {
            console.error(`Attempt ${i + 1} failed:`, error);
            lastError = error;
            if (i === retries - 1) throw error;
            await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
          }
        }
        throw lastError;
      };

      // Create a safe fetching function to handle errors for each endpoint
      const safeFetch = async (url: string, errorMessage: string): Promise<any[]> => {
        try {
          const data = await fetchWithRetry(url);
          if (!Array.isArray(data)) {
            console.warn(`Expected array from ${url}, but got:`, data);
            return [];
          }
          return data;
        } catch (error) {
          console.error(errorMessage, error);
          toast.error(errorMessage);
          return [];
        }
      };

      // Fetch all data with proper error handling
      const [paymentsData, poData, invoicesData, receiptsData] = await Promise.all([
        safeFetch('/api/payments', 'Failed to fetch payments'),
        safeFetch('/api/purchase-orders?excludeInvoiced=false', 'Failed to fetch purchase orders'),
        safeFetch('/api/proforma-invoices', 'Failed to fetch proforma invoices'),
        safeFetch('/api/receipts', 'Failed to fetch receipts'),
      ]);

      console.log('Invoices Data:', invoicesData);

      // Map invoices to purchase order IDs for quick lookup
      const poHasInvoice = new Map<string, ProformaInvoice[]>();
      invoicesData.forEach((invoice: any) => {
        if (invoice) {
          const poId = invoice.purchaseOrder?._id || invoice.purchaseOrder;
          if (poId && typeof poId === 'string') {
            if (!poHasInvoice.has(poId)) {
              poHasInvoice.set(poId, []);
            }
            const invoiceData = {
              _id: invoice._id,
              invoiceNumber: invoice.invoiceNumber || invoice.invoiceNo || '',
              purchaseOrderId: invoice.purchaseOrder?._id || '',
              amount: invoice.amount || invoice.total || 0,
              status: invoice.status || 'pending',
              createdAt: typeof invoice.createdAt === 'string' 
                ? invoice.createdAt 
                : new Date(invoice.createdAt || Date.now()).toISOString()
            } as ProformaInvoice;
            poHasInvoice.get(poId)?.push(invoiceData);
          }
        }
      });

      console.log('PO Invoice Map:', Array.from(poHasInvoice.entries()).map(([poId, invoices]) => ({
        poId,
        invoiceCount: invoices.length,
        invoices: invoices.map((inv: ProformaInvoice) => ({ id: inv._id, number: inv.invoiceNumber }))
      })));

      // Map receipts to PO IDs and PO numbers
      const poHasReceipt = new Set();
      receiptsData.forEach((receipt) => {
        // Add poNo for matching
        const poNo = receipt.purchaseOrder?.poNo;
        if (poNo) poHasReceipt.add(poNo);
        // Also try to add _id if present (for future-proofing)
        const poId = receipt.purchaseOrder?._id?.toString?.() || receipt.purchaseOrder?._id || receipt.purchaseOrder;
        if (poId) poHasReceipt.add(poId.toString());
      });

      // Create a map of purchase order IDs to track which POs have been processed
      // This helps avoid duplicates in the lists
      const processedPOs = new Map<string, { isAdvancePending: boolean, isBalancePending: boolean }>();

      // First, preprocess payments to calculate paid amounts per purchase order
      const poPayments = new Map<string, { advancePaid: number, totalPaid: number }>();
      
      paymentsData.forEach((payment: any) => {
        const poId = typeof payment.purchaseOrderId === 'string' 
          ? payment.purchaseOrderId 
          : payment.purchaseOrderId?._id;
        
        if (!poId) return;
        
        if (!poPayments.has(poId)) {
          poPayments.set(poId, { advancePaid: 0, totalPaid: 0 });
        }
        
        const poPaymentData = poPayments.get(poId)!;
        const paymentAmount = typeof payment.amount === 'number' ? payment.amount : 0;
        
        if (payment.paymentType === 'advance') {
          poPaymentData.advancePaid += paymentAmount;
        }
        poPaymentData.totalPaid += paymentAmount;
      });

      // Process purchase orders to determine which lists they belong to
      const advancePending: ExtendedPurchaseOrder[] = [];
      const balancePending: ExtendedPurchaseOrder[] = [];
      
      // Add debug logging for PO data
      console.log('Processing purchase orders:', {
        totalPOs: poData.length,
        samplePO: poData[0] ? {
          id: poData[0]._id,
          poNo: poData[0].poNo,
          amountWithGst: poData[0].amountWithGst,
          advanceAmount: poData[0].advanceAmount,
          poDate: poData[0].poDate,
          vendor: poData[0].vendor,
          materialDispatchStatus: poData[0].materialDispatchStatus,
          status: poData[0].status
        } : 'No POs'
      });

      // Log payment data
      console.log('Payment data:', {
        totalPayments: paymentsData.length,
        samplePayment: paymentsData[0] ? {
          id: paymentsData[0]._id,
          poId: paymentsData[0].purchaseOrderId,
          amount: paymentsData[0].amount,
          paymentType: paymentsData[0].paymentType,
          status: paymentsData[0].status
        } : 'No Payments'
      });
      
      poData.forEach((po: any) => {
        // Add validation logging
        if (!po || typeof po !== 'object') {
          console.warn('Invalid PO data:', po);
          return;
        }
        
        if (!po._id) {
          console.warn('PO missing ID:', po);
          return;
        }
        
        // Calculate base amount from materials with proper rounding
        const baseAmount = Number(po.materials?.reduce((sum: number, material: Material) => {
          // Calculate material total (quantity × baseAmount)
          const materialTotal = Number(material.quantity || 0) * Number(material.baseAmount || 0);
          // Add to sum and maintain fixed precision
          return Number((sum + materialTotal).toFixed(2));
        }, 0).toFixed(2)) || 0;

        // Use the actual advance percentage from the PO
        const advancePercentage = Number(po.advancePercentage || 0);

        // Add calculated fields to PO object
        po.baseAmount = baseAmount;
        po.advancePercentage = advancePercentage;
        
        // Log any POs with invalid amounts
        if (typeof po.amountWithGst !== 'number' || typeof po.advanceAmount !== 'number') {
          console.warn('PO with invalid amounts:', {
            poNo: po.poNo,
            amountWithGst: po.amountWithGst,
            advanceAmount: po.advanceAmount,
            baseAmount,
            advancePercentage
          });
        }
        
        // Always convert PO ID to string for comparison
        const poId = po._id?.toString?.() || po._id;
        const paymentInfo = poPayments.get(poId) || { advancePaid: 0, totalPaid: 0 };
        const advanceAmount = typeof po.advanceAmount === 'number' ? po.advanceAmount : 0;
        const amountWithGst = typeof po.amountWithGst === 'number' ? po.amountWithGst : 0;
        
        // Attach proforma invoices to the PO object if they exist
        if (poHasInvoice.has(poId)) {
          po.proformaInvoices = poHasInvoice.get(poId);
        }
        
        // Check for receipt by poNo or _id
        const hasReceipt = poHasReceipt.has(poId.toString()) || poHasReceipt.has(po.poNo);
        
        // Check if advance is pending (advanceAmount > 0 and not fully paid)
        const hasAdvancePending = advanceAmount > 0 && paymentInfo.advancePaid < advanceAmount;
        // Check if advance is fully paid (advanceAmount > 0 and fully paid)
        const isAdvancePaid = advanceAmount > 0 && paymentInfo.advancePaid >= advanceAmount;
        // Check if payment is unpaid (totalPaid < amountWithGst)
        const isUnpaid = paymentInfo.totalPaid < amountWithGst;
        // 1. Advance paid & proforma invoice created
        const cond1 = isAdvancePaid && poHasInvoice.has(poId) && poHasInvoice.get(poId)!.length > 0 && isUnpaid;
        // 2. No advance payment (advanceAmount === 0) but proforma invoice is created
        const cond2 = advanceAmount === 0 && poHasInvoice.has(poId) && poHasInvoice.get(poId)!.length > 0 && isUnpaid;
        // 3. Receipt created but payment status is unpaid (from receipts API)
        const cond3 = hasReceipt && isUnpaid;
        
        const hasBalancePending = cond1 || cond2 || cond3;
        
        // Enhanced logging for PO classification
        console.log(`PO ${po.poNo || poId} classification details:`, {
          hasProformaInvoice: poHasInvoice.has(poId) && poHasInvoice.get(poId)!.length > 0,
          materialDispatchStatus: po.materialDispatchStatus,
          status: po.status,
          advanceAmount,
          advancePaid: paymentInfo.advancePaid,
          totalPaid: paymentInfo.totalPaid,
          amountWithGst,
          hasReceipt,
          hasAdvancePending,
          hasBalancePending,
          conditions: {
            hasAdvanceAmount: advanceAmount > 0,
            hasPendingAdvance: paymentInfo.advancePaid < advanceAmount,
            noProformaInvoice: !poHasInvoice.has(poId) || poHasInvoice.get(poId)!.length === 0,
            hasReceipt: hasReceipt,
            hasPendingPayment: paymentInfo.totalPaid < amountWithGst
          }
        });
        
        // Track processed state
        processedPOs.set(poId, { isAdvancePending: hasBalancePending, isBalancePending: hasBalancePending });
        
        // Debug output for receipt created & unpaid
        if (cond3) {
          console.log('[DEBUG] PO classified as receipt created & unpaid:', {
            poNo: po.poNo,
            poId,
            materialDispatchStatus: po.materialDispatchStatus,
            totalPaid: paymentInfo.totalPaid,
            amountWithGst,
            hasReceipt,
            isUnpaid
          });
        }
        // Debug output for PO-0003
        if (po.poNo === 'PO-0003') {
          console.log('[DEBUG] PO-0003 details:', {
            poNo: po.poNo,
            poId,
            materialDispatchStatus: po.materialDispatchStatus,
            totalPaid: paymentInfo.totalPaid,
            amountWithGst,
            advanceAmount,
            advancePaid: paymentInfo.advancePaid,
            hasProformaInvoice: poHasInvoice.has(poId) && poHasInvoice.get(poId)!.length > 0,
            hasReceipt,
            isUnpaid,
            cond1,
            cond2,
            cond3
          });
        }
        // Add to appropriate lists
        if (hasAdvancePending) {
          advancePending.push(po);
        }
        if (hasBalancePending) {
          // Avoid duplicates in balancePending
          if (!balancePending.find((bpo) => bpo._id === po._id)) {
            balancePending.push(po);
          }
        }
      });

      // Process payments to determine which are advance payments and which are final/partial
      const paidAdvance = paymentsData.filter((p: any) => p?.paymentType === 'advance' && p?.status === 'paid');
      const paidFull = paymentsData.filter((p: any) => 
        (p?.paymentType === 'final' || p?.paymentType === 'partial') && 
        p?.status === 'paid'
      );

      // Log summary of what we're sending to state
      console.log('Lists Summary:', {
        advancePendingCount: advancePending.length,
        balancePendingCount: balancePending.length,
        paidAdvanceCount: paidAdvance.length,
        paidFullCount: paidFull.length,
        advancePendingPOs: advancePending.map(po => ({
          poNo: po.poNo,
          advanceAmount: po.advanceAmount,
          advancePaid: poPayments.get(po._id)?.advancePaid || 0
        }))
      });

      setAdvancePendingList(advancePending);
      setBalancePendingList(balancePending);
      setPaidAdvanceList(paidAdvance);
      setPaidFullList(paidFull);
    } catch (error: any) {
      console.error('Error fetching data:', error);
      const errorMessage = error?.message || 'Failed to fetch data';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentSubmit = async (data: any) => {
    try {
      setLoading(true)
      
      // Log the incoming data
      console.log('Payment form data:', data)
      console.log('Selected PO:', selectedPO)
      console.log('Payment type:', paymentType)

      // Early return if selectedPO is null
      if (!selectedPO) {
        throw new Error('No purchase order selected')
      }

      // Calculate total base amount and advance amount
      const totalBaseAmount = selectedPO.materials?.reduce((sum: number, m: Material) => {
        const quantity = Number(m.quantity) || 0;
        const baseAmount = Number(m.baseAmount) || 0;
        return sum + (quantity * baseAmount);
      }, 0) || 0;
      const advancePercentage = Number(selectedPO.advancePercentage) || 0;
      const advanceAmount = Math.round((totalBaseAmount * advancePercentage) / 100);

      // Calculate the payment amount
      const paymentAmount = paymentType === 'advance' ? advanceAmount : Number(data.amount);
      
      // Calculate the balance amount
      const totalAmount = selectedPO.amountWithGst || 0;
      const totalPaid = selectedPO.totalPaid || 0;
      const balanceAmount = totalAmount - (totalPaid + paymentAmount);

      // Log the calculated amounts
      console.log('Payment calculation details:', {
        totalBaseAmount,
        advancePercentage,
        advanceAmount,
        paymentAmount,
        totalAmount,
        totalPaid,
        balanceAmount,
        materials: selectedPO.materials?.map(m => ({
          quantity: m.quantity,
          baseAmount: m.baseAmount,
          total: m.quantity * m.baseAmount
        }))
      });

      // Validate required fields with detailed error messages
      const missingFields = [];
      if (!selectedPO._id) missingFields.push('Purchase order ID');
      if (!selectedPO.vendor?._id) missingFields.push('Vendor ID');
      if (!paymentType) missingFields.push('Payment type');
      if (!data.paymentMethod) missingFields.push('Payment method');
      if (!data.paymentDate) missingFields.push('Payment date');
      if (!data.amount) missingFields.push('Amount');

      if (missingFields.length > 0) {
        throw new Error(`Missing required fields: ${missingFields.join(', ')}`);
      }

      // Create payment data with all required fields
      const paymentData = {
        purchaseOrderId: selectedPO._id,
        vendorId: selectedPO.vendor._id,
        paymentType,
        status: 'paid',
        amount: Number(paymentAmount),
        balanceAmount: Number(Math.max(0, balanceAmount)), // Ensure balance amount is not negative
        paymentMethod: data.paymentMethod,
        paymentDate: data.paymentDate,
        referenceNumber: data.referenceNumber || '',
        remarks: data.remarks || '',
        // Add additional required fields
        purchaseOrder: selectedPO._id, // Add this for reference
        vendor: selectedPO.vendor._id, // Add this for reference
        totalAmount: Number(totalAmount),
        totalPaid: Number(totalPaid),
        advanceAmount: Number(advanceAmount),
        advancePercentage: Number(advancePercentage)
      }

      console.log('Submitting payment data:', JSON.stringify(paymentData, null, 2))

      // Make API call to create payment
      const response = await fetch('/api/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(paymentData),
      })

      const responseData = await response.json()

      if (!response.ok) {
        const errorMessage = responseData.error || responseData.details || 'Failed to create payment'
        console.error('Payment creation failed:', errorMessage)
        throw new Error(errorMessage)
      }

      // Close modal and refresh data
      setShowPaymentModal(false)
      setSelectedPO(null)
      await fetchData()
      toast.success('Payment created successfully')
    } catch (error: any) {
      console.error('Error creating payment:', error)
      toast.error(error.message || 'Failed to create payment')
    } finally {
      setLoading(false)
    }
  }

  const handlePayAdvance = (po: ExtendedPurchaseOrder) => {
    // Calculate total base amount from materials
    const totalBaseAmount = po.materials?.reduce((sum: number, m: Material) => {
      const quantity = Number(m.quantity) || 0;
      const baseAmount = Number(m.baseAmount) || 0;
      return sum + (quantity * baseAmount);
    }, 0) || 0;

    // Calculate advance amount based on total base amount and advance percentage
    const advancePercentage = Number(po.advancePercentage) || 0;
    const advanceAmount = Math.round((totalBaseAmount * advancePercentage) / 100);

    // Create a copy of the PO with the calculated advance amount
    const poWithAdvance = {
      ...po,
      advanceAmount: advanceAmount
    };

    setSelectedPO(poWithAdvance)
    setPaymentType('advance')
    setShowPaymentModal(true)
  }

  const handlePayBalance = (po: ExtendedPurchaseOrder) => {
    // Calculate total paid amount (advance + partial payments)
    const advancePaid = paidAdvanceList
      .filter((p) => {
        const paymentPoId = typeof p.purchaseOrderId === 'string' 
          ? p.purchaseOrderId 
          : p.purchaseOrderId?._id;
        return paymentPoId === po._id;
      })
      .reduce((sum: number, p) => sum + (p.amount || 0), 0);

    const partialPaid = paidFullList
      .filter((p) => {
        const paymentPoId = typeof p.purchaseOrderId === 'string' 
          ? p.purchaseOrderId 
          : p.purchaseOrderId?._id;
        return paymentPoId === po._id && p.paymentType === 'partial';
      })
      .reduce((sum: number, p) => sum + (p.amount || 0), 0);

    const totalPaid = advancePaid + partialPaid;

    // Calculate balance as total amount minus paid amount, considering advance
    const totalAmount = po.amountWithGst || 0;
    const advanceAmount = po.advanceAmount || 0;
    const remainingAfterAdvance = totalAmount - advanceAmount;
    
    // Calculate actual balance considering both advance and partial payments
    let balance = totalAmount;
    if (advancePaid > 0) {
      balance -= Math.min(advancePaid, advanceAmount);
    }
    if (partialPaid > 0) {
      balance -= partialPaid;
    }

    // Create a copy of the PO with the calculated remaining balance
    const poWithBalance = {
      ...po,
      remainingBalance: balance
    };

    setSelectedPO(poWithBalance)
    setPaymentType('final')
    setShowPaymentModal(true)
  }

  const handlePayPartial = (po: ExtendedPurchaseOrder) => {
    // Calculate total paid amount (advance + partial payments)
    const totalPaid = paidAdvanceList
      .filter((p) => {
        const paymentPoId = typeof p.purchaseOrderId === 'string' 
          ? p.purchaseOrderId 
          : p.purchaseOrderId?._id;
        return paymentPoId === po._id;
      })
      .reduce((sum: number, p) => sum + (p.amount || 0), 0) +
      paidFullList
      .filter((p) => {
        const paymentPoId = typeof p.purchaseOrderId === 'string' 
          ? p.purchaseOrderId 
          : p.purchaseOrderId?._id;
        return paymentPoId === po._id && p.paymentType === 'partial';
      })
      .reduce((sum: number, p) => sum + (p.amount || 0), 0);

    // Calculate remaining balance
    const remainingBalance = (po.amountWithGst || 0) - totalPaid;

    // Create a copy of the PO with the calculated remaining balance
    const poWithBalance = {
      ...po,
      remainingBalance: remainingBalance
    };

    setSelectedPO(poWithBalance)
    setPaymentType('partial')
    setShowPaymentModal(true)
  }

  const handleDeletePayment = async (paymentId: string) => {
    if (!confirm('Are you sure you want to delete this payment?')) {
      return
    }

    try {
      setLoading(true)
      const response = await fetch(`/api/payments/${paymentId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || data.details || 'Failed to delete payment')
      }

      // Refresh data to update all payment calculations
      await fetchData()
      toast.success('Payment deleted successfully')
    } catch (error: any) {
      console.error('Error deleting payment:', error)
      toast.error(error.message || 'Failed to delete payment')
    } finally {
      setLoading(false)
    }
  }

  const getMaterialsDisplay = (materials: Material[]) => {
    if (!materials || !Array.isArray(materials)) return ''
    return materials.map(m => `${m.name} (${m.quantity} ${m.unit})`).join(', ')
  }

  const getDueDays = (date: string): DueDays => {
    if (!date) return '-'
    const today = new Date()
    const dueDate = new Date(date)
    return differenceInDays(dueDate, today)
  }

  const getPaidDays = (poDate: string, paymentDate: string) => {
    if (!poDate || !paymentDate) return '-'
    const poDateObj = new Date(poDate)
    const paymentDateObj = new Date(paymentDate)
    return differenceInDays(paymentDateObj, poDateObj)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-3 py-4">
      <div className="mb-4">
        <nav className="flex space-x-2 border-b border-gray-200">
          <button
            onClick={() => setActiveTab('summary')}
            className={`py-2 px-3 text-xs font-medium rounded-t-md ${
              activeTab === 'summary'
                ? 'border-b-2 border-indigo-500 text-indigo-600 bg-white'
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            Payment Summary
          </button>
          <button
            onClick={() => setActiveTab('pending')}
            className={`py-2 px-3 text-xs font-medium rounded-t-md ${
              activeTab === 'pending'
                ? 'border-b-2 border-indigo-500 text-indigo-600 bg-white'
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            Pending Payments
          </button>
          <button
            onClick={() => setActiveTab('paid')}
            className={`py-2 px-3 text-xs font-medium rounded-t-md ${
              activeTab === 'paid'
                ? 'border-b-2 border-indigo-500 text-indigo-600 bg-white'
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            Paid Payments
          </button>
        </nav>
      </div>

      <div className="bg-white rounded-lg shadow-sm">
        {activeTab === 'summary' && (
          <div className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
              <div className="bg-white rounded-lg border border-indigo-100 p-3">
                <h3 className="text-xs font-medium text-indigo-600 mb-1">Advance Pending</h3>
                <div className="text-lg font-bold text-indigo-700">
                  ₹{Number(advancePendingList.reduce((sum, po) => Number((sum + (Number(po.advanceAmount || 0))).toFixed(2)), 0)).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="text-xs text-indigo-500 mt-0.5">{advancePendingList.length} POs</div>
              </div>

              <div className="bg-white rounded-lg border border-indigo-100 p-3">
                <h3 className="text-xs font-medium text-indigo-600 mb-1">Balance Pending</h3>
                <div className="text-lg font-bold text-indigo-700">
                  ₹{Number(balancePendingList.reduce((sum, po) => Number((sum + (Number(po.amountWithGst || 0) - Number(po.advanceAmount || 0))).toFixed(2)), 0)).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="text-xs text-indigo-500 mt-0.5">{balancePendingList.length} POs</div>
              </div>

              <div className="bg-white rounded-lg border border-green-100 p-3">
                <h3 className="text-xs font-medium text-green-600 mb-1">Paid Advance</h3>
                <div className="text-lg font-bold text-green-700">
                  ₹{Number(paidAdvanceList.reduce((sum, p) => Number((sum + Number(p.amount || 0)).toFixed(2)), 0)).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="text-xs text-green-500 mt-0.5">{paidAdvanceList.length} payments</div>
              </div>

              <div className="bg-white rounded-lg border border-green-100 p-3">
                <h3 className="text-xs font-medium text-green-600 mb-1">Paid Full</h3>
                <div className="text-lg font-bold text-green-700">
                  ₹{Number(paidFullList.reduce((sum, p) => Number((sum + Number(p.amount || 0)).toFixed(2)), 0)).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="text-xs text-green-500 mt-0.5">{paidFullList.length} payments</div>
              </div>
            </div>

            <PaymentSummary
              payments={[...paidAdvanceList, ...paidFullList].map(p => ({
                _id: p._id,
                amount: p.amount,
                paymentType: p.paymentType,
                status: p.status
              }))}
              purchaseOrders={[...advancePendingList, ...balancePendingList].map(po => ({
                _id: po._id,
                amountWithGst: po.amountWithGst,
                advanceAmount: po.advanceAmount
              }))}
              advancePendingList={advancePendingList.map(po => ({
                _id: po._id,
                amountWithGst: po.amountWithGst,
                advanceAmount: po.advanceAmount
              }))}
              balancePendingList={balancePendingList.map(po => ({
                _id: po._id,
                amountWithGst: po.amountWithGst,
                advanceAmount: po.advanceAmount
              }))}
              paidAdvanceList={paidAdvanceList.map(p => ({
                _id: p._id,
                amount: p.amount,
                paymentType: p.paymentType,
                status: p.status
              }))}
              paidFullList={paidFullList.map(p => ({
                _id: p._id,
                amount: p.amount,
                paymentType: p.paymentType,
                status: p.status
              }))}
            />
          </div>
        )}

        {activeTab === 'pending' && (
          <div className="p-4">
            <div className="mb-4">
              <h2 className="text-sm font-semibold text-gray-900 mb-2">Advance Payment List</h2>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-2 py-2 text-center align-top text-xs font-medium text-gray-500 uppercase whitespace-normal">S.No.</th>
                      <th className="px-2 py-2 text-center align-top text-xs font-medium text-gray-500 uppercase whitespace-normal">PO No.</th>
                      <th className="px-2 py-2 text-center align-top text-xs font-medium text-gray-500 uppercase whitespace-normal">CPO</th>
                      <th className="px-2 py-2 text-center align-top text-xs font-medium text-gray-500 uppercase whitespace-normal">PO Date</th>
                      <th className="px-2 py-2 text-center align-top text-xs font-medium text-gray-500 uppercase whitespace-normal">Vendor</th>
                      <th className="px-2 py-2 text-center align-top text-xs font-medium text-gray-500 uppercase whitespace-normal">Total</th>
                      <th className="px-2 py-2 text-right align-top text-xs font-medium text-gray-500 uppercase whitespace-normal">Total Base Amount</th>
                      <th className="px-2 py-2 text-right align-top text-xs font-medium text-gray-500 uppercase whitespace-normal">Adv. %</th>
                      <th className="px-2 py-2 text-right align-top text-xs font-medium text-gray-500 uppercase whitespace-normal">Adv. Amt.</th>
                      <th className="px-2 py-2 text-right align-top text-xs font-medium text-gray-500 uppercase whitespace-normal">Due Days</th>
                      <th className="px-2 py-2 text-center align-top text-xs font-medium text-gray-500 uppercase whitespace-normal">Action</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {advancePendingList.map((po, index) => {
                      // Calculate total base amount from materials
                      const totalBaseAmount = po.materials?.reduce((sum: number, m: Material) => {
                        const quantity = Number(m.quantity) || 0;
                        const baseAmount = Number(m.baseAmount) || 0;
                        return sum + (quantity * baseAmount);
                      }, 0) || 0;

                      // Calculate advance amount based on total base amount and advance percentage
                      const advancePercentage = Number(po.advancePercentage || 0);
                      const advanceAmount = (totalBaseAmount * advancePercentage) / 100;

                      // Ensure we have valid numbers for calculations
                      const displayTotalAmount = Number(Number(po.amountWithGst || 0).toFixed(2));
                      const displayBaseAmount = Number(totalBaseAmount.toFixed(2));
                      const displayAdvancePercentage = Number(advancePercentage.toFixed(2));
                      const displayAdvanceAmount = Number(advanceAmount.toFixed(2));
                      
                      // Calculate due days with proper error handling
                      let dueDays: DueDays = '-';
                      try {
                        if (po.poDate) {
                          const poDate = new Date(po.poDate);
                          if (!isNaN(poDate.getTime())) {
                            dueDays = differenceInDays(new Date(), poDate);
                          }
                        }
                      } catch (error) {
                        console.error('Error calculating due days for PO:', po.poNo, error);
                        dueDays = '-';
                      }

                      return (
                        <tr key={po._id} className="text-sm hover:bg-gray-50">
                          <td className="px-2 py-2 text-center">{index + 1}</td>
                          <td className="px-2 py-2 text-center">{po.poNo || '-'}</td>
                          <td className="px-2 py-2 text-center">{po.customPoNo || '-'}</td>
                          <td className="px-2 py-2 text-center">{po.poDate ? format(new Date(po.poDate), 'dd/MM/yyyy') : '-'}</td>
                          <td className="px-2 py-2 text-center">{po.vendor?.vendorName || '-'}</td>
                          <td className="px-2 py-2 text-center">₹{displayTotalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td className="px-2 py-2 text-right">₹{displayBaseAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td className="px-2 py-2 text-right">{displayAdvancePercentage}%</td>
                          <td className="px-2 py-2 text-right">₹{displayAdvanceAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td className="px-2 py-2 text-center">{dueDays}</td>
                          <td className="px-2 py-2 text-center">
                            <button
                              onClick={() => handlePayAdvance(po)}
                              className="inline-flex items-center px-2 py-1 border border-transparent text-xs font-medium rounded text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-1 focus:ring-offset-1 focus:ring-green-500"
                            >
                              Pay Advance
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h2 className="text-sm font-semibold text-gray-900 mb-2">Balance Payment List</h2>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">S.No.</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">PO No.</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">CPO</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">PO Date</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vendor</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Paid</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Balance</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Due Days</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {balancePendingList.map((po, index) => {
                      // Calculate total paid amount (advance + partial payments) with proper number handling
                      const advancePaid = Number(paidAdvanceList
                        .filter((p) => {
                          const paymentPoId = typeof p.purchaseOrderId === 'string' 
                            ? p.purchaseOrderId 
                            : p.purchaseOrderId?._id;
                          return paymentPoId === po._id;
                        })
                        .reduce((sum: number, p) => Number((sum + Number(p.amount || 0)).toFixed(2)), 0));

                      const partialPaid = Number(paidFullList
                        .filter((p) => {
                          const paymentPoId = typeof p.purchaseOrderId === 'string' 
                            ? p.purchaseOrderId 
                            : p.purchaseOrderId?._id;
                          return paymentPoId === po._id && p.paymentType === 'partial';
                        })
                        .reduce((sum: number, p) => Number((sum + Number(p.amount || 0)).toFixed(2)), 0));

                      const totalPaid = Number((advancePaid + partialPaid).toFixed(2));
                      const totalAmount = Number(Number(po.amountWithGst || 0).toFixed(2));
                      const balance = Number((totalAmount - totalPaid).toFixed(2));
                      const status = balance <= 0 ? 'Completed' : totalPaid > 0 ? 'Partial' : 'Pending';

                      // Calculate due days from proforma invoice creation date
                      const proformaInvoice = po.proformaInvoices?.[0];
                      let dueDays: DueDays = '-';
                      
                      if (proformaInvoice?.createdAt) {
                        try {
                          // Ensure we're working with a string date
                          const dateStr = typeof proformaInvoice.createdAt === 'string' 
                            ? proformaInvoice.createdAt 
                            : new Date(proformaInvoice.createdAt).toISOString();
                            
                          dueDays = differenceInDays(new Date(), parseISO(dateStr));
                          
                          // Debug logging
                          console.log('Due Days Calculation:', {
                            poNo: po.poNo,
                            createdAt: dateStr,
                            dueDays,
                            now: new Date().toISOString(),
                          });
                        } catch (error) {
                          console.error('Error calculating due days:', {
                            poNo: po.poNo,
                            createdAt: proformaInvoice.createdAt,
                            error
                          });
                          dueDays = '-';
                        }
                      }
                      
                      return (
                        <tr key={po._id} className="text-sm hover:bg-gray-50">
                          <td className="px-2 py-2 whitespace-nowrap">{index + 1}</td>
                          <td className="px-2 py-2 whitespace-nowrap">{po.poNo}</td>
                          <td className="px-2 py-2 whitespace-nowrap">{po.customPoNo || '-'}</td>
                          <td className="px-2 py-2 whitespace-nowrap">{format(new Date(po.poDate), 'dd/MM/yyyy')}</td>
                          <td className="px-2 py-2 whitespace-nowrap">{po.vendor?.vendorName || po.vendor?.name}</td>
                          <td className="px-2 py-2 whitespace-nowrap">₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td className="px-2 py-2 whitespace-nowrap">₹{totalPaid.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td className="px-2 py-2 whitespace-nowrap">₹{balance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td className="px-2 py-2 whitespace-nowrap">
                            <span className={`inline-flex rounded-full px-1.5 py-0.5 text-xs font-medium ${
                              status === 'Completed' ? 'bg-green-100 text-green-800' :
                              status === 'Partial' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {status}
                            </span>
                          </td>
                          <td className="px-2 py-2 whitespace-nowrap">
                            <span className={`inline-flex rounded-full px-1.5 py-0.5 text-xs font-medium ${
                              typeof dueDays === 'number' && dueDays > 30 ? 'bg-red-100 text-red-800' :
                              typeof dueDays === 'number' && dueDays > 15 ? 'bg-yellow-100 text-yellow-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {typeof dueDays === 'number' ? `${dueDays} days` : dueDays}
                            </span>
                          </td>
                          <td className="px-2 py-2 whitespace-nowrap space-x-1">
                            <button
                              onClick={() => handlePayBalance(po)}
                              className="inline-flex items-center px-2 py-1 border border-transparent text-xs font-medium rounded text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-1 focus:ring-offset-1 focus:ring-indigo-500"
                            >
                              Pay Full
                            </button>
                            <button
                              onClick={() => handlePayPartial(po)}
                              className="inline-flex items-center px-2 py-1 border border-transparent text-xs font-medium rounded text-white bg-yellow-600 hover:bg-yellow-700 focus:outline-none focus:ring-1 focus:ring-offset-1 focus:ring-yellow-500"
                            >
                              Pay Partial
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'paid' && (
          <div className="p-4">
            <div className="mb-4">
              <h2 className="text-sm font-semibold text-gray-900 mb-2">Paid Advance List</h2>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">S.No.</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">PO No.</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">CPO</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">PO Date</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vendor</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Adv. Amt.</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Paid</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Paid Date</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Paid Days</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {paidAdvanceList.map((payment: any, index: number) => {
                      const po = payment.purchaseOrderId;
                      // Calculate advance amount consistently using base amount and percentage
                      const totalBaseAmount = po.materials?.reduce((sum: number, m: Material) => {
                        const quantity = Number(m.quantity) || 0;
                        const baseAmount = Number(m.baseAmount) || 0;
                        return sum + (quantity * baseAmount);
                      }, 0) || 0;
                      const advancePercentage = Number(po.advancePercentage || 0);
                      const advanceAmount = (totalBaseAmount * advancePercentage) / 100;
                      const totalAmount = Number(Number(po?.amountWithGst || 0).toFixed(2));
                      const paidAmount = Number(Number(payment.amount || 0).toFixed(2));
                      const paidDays = po?.poDate ? getPaidDays(po.poDate, payment.paymentDate) : '-';
                      
                      return (
                        <tr key={payment._id} className="text-sm hover:bg-gray-50">
                          <td className="px-2 py-2 whitespace-nowrap">{index + 1}</td>
                          <td className="px-2 py-2 whitespace-nowrap">{po?.poNo || '-'}</td>
                          <td className="px-2 py-2 whitespace-nowrap">{po?.customPoNo || '-'}</td>
                          <td className="px-2 py-2 whitespace-nowrap">{po?.poDate ? format(new Date(po.poDate), 'dd/MM/yyyy') : '-'}</td>
                          <td className="px-2 py-2 whitespace-nowrap">{payment.vendorId?.name || '-'}</td>
                          <td className="px-2 py-2 whitespace-nowrap">₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td className="px-2 py-2 whitespace-nowrap">₹{advanceAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td className="px-2 py-2 whitespace-nowrap">₹{paidAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td className="px-2 py-2 whitespace-nowrap">{format(new Date(payment.paymentDate), 'dd/MM/yyyy')}</td>
                          <td className="px-2 py-2 whitespace-nowrap">{paidDays}</td>
                          <td className="px-2 py-2 whitespace-nowrap">
                            <div className="flex space-x-2">
                              <button
                                onClick={() => handleDeletePayment(payment._id)}
                                className="text-red-600 hover:text-red-900"
                              >
                                <TrashIcon className="h-5 w-5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h2 className="text-sm font-semibold text-gray-900 mb-2">Paid Full List</h2>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">S.No.</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">PO No.</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">CPO</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">PO Date</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vendor</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Paid</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Balance</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Paid Date</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Paid Days</th>
                      <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {paidFullList.map((payment: any, index: number) => {
                      const po = payment.purchaseOrderId as ExtendedPurchaseOrder;
                      const totalAmount = Number(Number(po?.amountWithGst || 0).toFixed(2));
                      const paidAmount = Number(Number(payment.amount || 0).toFixed(2));
                      const balance = Number((totalAmount - paidAmount).toFixed(2));
                      const status = balance <= 0 ? 'Completed' : 'Partial';
                      const paidDays = po?.poDate ? getPaidDays(po.poDate, payment.paymentDate) : '-';
                      
                      return (
                        <tr key={payment._id} className="text-sm hover:bg-gray-50">
                          <td className="px-2 py-2 whitespace-nowrap">{index + 1}</td>
                          <td className="px-2 py-2 whitespace-nowrap">{po?.poNo || '-'}</td>
                          <td className="px-2 py-2 whitespace-nowrap">{po?.customPoNo || '-'}</td>
                          <td className="px-2 py-2 whitespace-nowrap">{po?.poDate ? format(new Date(po.poDate), 'dd/MM/yyyy') : '-'}</td>
                          <td className="px-2 py-2 whitespace-nowrap">{payment.vendorId?.name || '-'}</td>
                          <td className="px-2 py-2 whitespace-nowrap">₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td className="px-2 py-2 whitespace-nowrap">₹{paidAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td className="px-2 py-2 whitespace-nowrap">₹{balance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td className="px-2 py-2 whitespace-nowrap">
                            <span className={`inline-flex rounded-full px-1.5 py-0.5 text-xs font-medium ${
                              status === 'Completed' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                            }`}>
                              {status}
                            </span>
                          </td>
                          <td className="px-2 py-2 whitespace-nowrap">{format(new Date(payment.paymentDate), 'dd/MM/yyyy')}</td>
                          <td className="px-2 py-2 whitespace-nowrap">{typeof paidDays === 'number' ? `${paidDays} days` : paidDays}</td>
                          <td className="px-2 py-2 whitespace-nowrap">
                            <button
                              onClick={() => handleDeletePayment(payment._id)}
                              className="inline-flex items-center px-2 py-1 border border-transparent text-xs font-medium rounded text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-1 focus:ring-offset-1 focus:ring-red-500"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {showPaymentModal && selectedPO && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full">
          <div className="relative top-20 mx-auto p-4 border w-[500px] shadow-lg rounded-md bg-white">
            <div className="mt-2">
              <h3 className="text-sm font-medium text-gray-900 mb-3 text-center">
                {paymentType === 'advance' ? 'Pay Advance' : paymentType === 'partial' ? 'Pay Partially' : 'Pay Balance'}
              </h3>
              <PaymentForm
                purchaseOrder={selectedPO}
                paymentType={paymentType}
                onSubmit={handlePaymentSubmit}
                onCancel={() => setShowPaymentModal(false)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
} 