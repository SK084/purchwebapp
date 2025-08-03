'use client'

import { useMemo } from 'react'
import type { PaymentStatus, PaymentType } from '@/types/payment'

interface Payment {
  _id: string
  amount: number
  paymentType: PaymentType
  status: PaymentStatus
}

interface PurchaseOrder {
  _id: string
  amountWithGst: number
  advanceAmount: number
}

interface PaymentSummaryProps {
  payments?: Payment[]
  purchaseOrders?: PurchaseOrder[]
  advancePendingList?: PurchaseOrder[]
  balancePendingList?: PurchaseOrder[]
  paidAdvanceList?: Payment[]
  paidFullList?: Payment[]
}

export default function PaymentSummary({
  payments = [],
  purchaseOrders = [],
  advancePendingList = [],
  balancePendingList = [],
  paidAdvanceList = [],
  paidFullList = []
}: PaymentSummaryProps) {
  // Add debug logging
  console.log('PaymentSummary Props:', {
    paymentsLength: payments.length,
    purchaseOrdersLength: purchaseOrders.length,
    advancePendingListLength: advancePendingList.length,
    balancePendingListLength: balancePendingList.length,
    paidAdvanceListLength: paidAdvanceList.length,
    paidFullListLength: paidFullList.length
  })

  const stats = useMemo(() => {
    // Ensure all lists are defined to prevent null reference errors
    const safePayments = payments || [];
    const safePurchaseOrders = purchaseOrders || [];
    const safeAdvancePendingList = advancePendingList || [];
    const safeBalancePendingList = balancePendingList || [];
    const safePaidAdvanceList = paidAdvanceList || [];
    const safePaidFullList = paidFullList || [];

    // Calculate the basic summary totals
    const totalAdvancePayable = safePurchaseOrders.reduce((sum, po) => sum + (po.advanceAmount || 0), 0)
    const totalAmountPayable = safePurchaseOrders.reduce((sum, po) => sum + (po.amountWithGst || 0), 0)

    const advancePayments = safePayments.filter(p => p.paymentType === 'advance' && (p.status === 'paid' || p.status === 'partial'))
    const partialPayments = safePayments.filter(p => p.paymentType === 'partial' && (p.status === 'paid' || p.status === 'partial'))
    const finalPayments = safePayments.filter(p => p.paymentType === 'final' && (p.status === 'paid' || p.status === 'partial'))

    const totalAdvancePaid = advancePayments.reduce((sum, p) => sum + (p.amount || 0), 0)
    const totalPartialPaid = partialPayments.reduce((sum, p) => sum + (p.amount || 0), 0)
    const totalFinalPaid = finalPayments.reduce((sum, p) => sum + (p.amount || 0), 0)
    const totalPaid = totalAdvancePaid + totalPartialPaid + totalFinalPaid

    // Calculate list-wise totals - ensuring we don't double count or miss anything
    // These are the values used in the cards in the UI
    const advancePendingTotal = safeAdvancePendingList.reduce((sum, po) => sum + (po.advanceAmount || 0), 0)
    const balancePendingTotal = safeBalancePendingList.reduce((sum, po) => {
      const total = po.amountWithGst || 0;
      const advance = po.advanceAmount || 0;
      // For balance pending, we need to consider the full amount if no advance is required
      return sum + (advance > 0 ? (total - advance) : total);
    }, 0)
    const paidAdvanceTotal = safePaidAdvanceList.reduce((sum, p) => sum + (p.amount || 0), 0)
    const paidFullTotal = safePaidFullList.reduce((sum, p) => sum + (p.amount || 0), 0)

    // Instead of calculating grand total as the sum of all these values (which may contain duplicates),
    // let's calculate it based on the total amounts payable from purchase orders
    const totalPendingAmount = advancePendingTotal + balancePendingTotal
    const totalPaidAmount = paidAdvanceTotal + paidFullTotal

    // Get the unique set of purchase order IDs from all lists to avoid double counting
    // Use try-catch to handle any potential mapping errors if the data structure is unexpected
    let allPurchaseOrderIds = new Set<string>();
    try {
      // Only include valid IDs that are strings
      const advancePendingIds = safeAdvancePendingList
        .filter(po => po && typeof po._id === 'string')
        .map(po => po._id);
      
      const balancePendingIds = safeBalancePendingList
        .filter(po => po && typeof po._id === 'string')
        .map(po => po._id);
        
      allPurchaseOrderIds = new Set<string>([
        ...advancePendingIds,
        ...balancePendingIds
      ]);
    } catch (err) {
      console.error('Error getting unique purchase order IDs:', err);
      // Fallback to empty set if any error occurs
    }

    // Calculate accurate grand total based on purchase orders
    // Use try-catch to handle any errors in the calculation
    let accurateTotal = 0;
    try {
      accurateTotal = Array.from(allPurchaseOrderIds).reduce((sum: number, poId: string) => {
        const advancePO = safeAdvancePendingList.find(po => po._id === poId)
        const balancePO = safeBalancePendingList.find(po => po._id === poId)
        
        // Calculate for this purchase order
        let poTotal = 0
        
        if (advancePO && balancePO) {
          // If PO is in both lists, we need to be careful not to double count
          poTotal = Math.max(advancePO.advanceAmount || 0, 0) + 
                   Math.max((balancePO.amountWithGst || 0) - (balancePO.advanceAmount || 0), 0)
        } else if (advancePO) {
          // Only advance pending
          poTotal = Math.max(advancePO.advanceAmount || 0, 0)
        } else if (balancePO) {
          // Only balance pending
          poTotal = Math.max((balancePO.amountWithGst || 0) - (balancePO.advanceAmount || 0), 0)
        }
        
        return sum + poTotal
      }, 0)
    } catch (err) {
      console.error('Error calculating accurate total:', err);
      // Fallback to simple sum if the calculation fails
      accurateTotal = totalPendingAmount;
    }
    
    // Add paid amounts to get the grand total
    const accurateGrandTotal = accurateTotal + totalPaidAmount

    // Log detailed info for debugging
    console.log('Detailed Payment Summary Calculation:', {
      advancePendingTotal,
      balancePendingTotal,
      paidAdvanceTotal,
      paidFullTotal,
      totalPendingAmount,
      totalPaidAmount,
      uniquePurchaseOrderCount: allPurchaseOrderIds.size,
      accurateTotal,
      accurateGrandTotal
    })

    return {
      totalAdvancePayable,
      totalAmountPayable,
      totalAdvancePaid,
      totalPartialPaid,
      totalFinalPaid,
      totalPaid,
      pendingAdvance: totalAdvancePayable - totalAdvancePaid,
      pendingBalance: totalAmountPayable - totalPaid,
      advancePaymentCount: advancePayments.length,
      partialPaymentCount: partialPayments.length,
      finalPaymentCount: finalPayments.length,
      totalPaymentCount: safePayments.filter(p => p.status === 'paid' || p.status === 'partial').length,
      // List-wise totals
      advancePendingTotal,
      balancePendingTotal,
      paidAdvanceTotal,
      paidFullTotal,
      // Corrected calculations
      totalPending: accurateTotal,
      totalPaidFromLists: totalPaidAmount,
      grandTotal: accurateGrandTotal
    }
  }, [payments, purchaseOrders, advancePendingList, balancePendingList, paidAdvanceList, paidFullList])

  return (
    <div className="space-y-8">
      {/* List-wise Grand Totals */}
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-2xl font-bold mb-6">Payment Summary Totals</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Advance Pending</h3>
            <div className="text-2xl font-bold text-indigo-600">
              ₹{stats.advancePendingTotal.toLocaleString()}
            </div>
            <div className="text-sm text-gray-500 mt-1">
              {advancePendingList.length} POs
            </div>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Balance Pending</h3>
            <div className="text-2xl font-bold text-indigo-600">
              ₹{stats.balancePendingTotal.toLocaleString()}
            </div>
            <div className="text-sm text-gray-500 mt-1">
              {balancePendingList.length} POs
            </div>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Total Pending</h3>
            <div className="text-2xl font-bold text-indigo-600">
              ₹{stats.totalPending.toLocaleString()}
            </div>
            <div className="text-sm text-gray-500 mt-1">
              {advancePendingList.length + balancePendingList.length} POs
            </div>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Total Paid</h3>
            <div className="text-2xl font-bold text-green-600">
              ₹{stats.totalPaidFromLists.toLocaleString()}
            </div>
            <div className="text-sm text-gray-500 mt-1">
              {paidAdvanceList.length + paidFullList.length} payments
            </div>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Grand Total</h3>
            <div className="text-2xl font-bold text-blue-600">
              ₹{stats.grandTotal.toLocaleString()}
            </div>
            <div className="text-sm text-gray-500 mt-1">
              {advancePendingList.length + balancePendingList.length + paidAdvanceList.length + paidFullList.length} total
            </div>
          </div>
        </div>
      </div>

      {/* Payment Type Breakdown */}
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-2xl font-bold mb-6">Payment Type Breakdown</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Advance Payments</h3>
            <div className="text-2xl font-bold text-indigo-600">
              ₹{stats.totalAdvancePaid.toLocaleString()}
            </div>
            <div className="text-sm text-gray-500 mt-1">
              {stats.advancePaymentCount} payments
              </div>
              </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Partial Payments</h3>
            <div className="text-2xl font-bold text-indigo-600">
              ₹{stats.totalPartialPaid.toLocaleString()}
              </div>
            <div className="text-sm text-gray-500 mt-1">
              {stats.partialPaymentCount} payments
            </div>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Final Payments</h3>
            <div className="text-2xl font-bold text-indigo-600">
              ₹{stats.totalFinalPaid.toLocaleString()}
              </div>
            <div className="text-sm text-gray-500 mt-1">
              {stats.finalPaymentCount} payments
            </div>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Total Payments</h3>
            <div className="text-2xl font-bold text-indigo-600">
              ₹{stats.totalPaid.toLocaleString()}
            </div>
            <div className="text-sm text-gray-500 mt-1">
              {stats.totalPaymentCount} payments
            </div>
              </div>
              </div>
              </div>

      {/* Balance Summary */}
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-2xl font-bold mb-6">Balance Summary</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Total Advance Payable</h3>
            <div className="text-2xl font-bold text-indigo-600">
              ₹{stats.totalAdvancePayable.toLocaleString()}
            </div>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Total Amount Payable</h3>
            <div className="text-2xl font-bold text-indigo-600">
              ₹{stats.totalAmountPayable.toLocaleString()}
              </div>
              </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Pending Advance</h3>
            <div className="text-2xl font-bold text-red-600">
              ₹{stats.pendingAdvance.toLocaleString()}
              </div>
                </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Pending Balance</h3>
            <div className="text-2xl font-bold text-red-600">
              ₹{stats.pendingBalance.toLocaleString()}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
} 