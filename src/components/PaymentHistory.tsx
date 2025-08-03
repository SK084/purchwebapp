import { useState } from 'react'
import { toast } from 'react-hot-toast'

interface Payment {
  _id: string
  amount: number
  date: string
  reference: string
  notes?: string
}

interface PaymentHistoryProps {
  invoiceId: string
  totalAmount: number
  paidAmount: number
  remainingAmount: number
  onPaymentUpdate: () => void
}

export default function PaymentHistory({
  invoiceId,
  totalAmount,
  paidAmount,
  remainingAmount,
  onPaymentUpdate
}: PaymentHistoryProps) {
  const [payments, setPayments] = useState<Payment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isAddingPayment, setIsAddingPayment] = useState(false)
  const [newPayment, setNewPayment] = useState({
    amount: 0,
    reference: '',
    notes: ''
  })

  const fetchPayments = async () => {
    try {
      const response = await fetch(`/api/invoices/${invoiceId}/payments`)
      if (!response.ok) throw new Error('Failed to fetch payments')
      const data = await response.json()
      setPayments(data)
    } catch (error) {
      toast.error('Error loading payment history')
      console.error(error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (newPayment.amount <= 0) {
      toast.error('Payment amount must be greater than 0')
      return
    }
    if (newPayment.amount > remainingAmount) {
      toast.error('Payment amount cannot exceed remaining balance')
      return
    }

    try {
      const response = await fetch(`/api/invoices/${invoiceId}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPayment),
      })

      if (!response.ok) throw new Error('Failed to add payment')
      
      toast.success('Payment recorded successfully')
      setNewPayment({ amount: 0, reference: '', notes: '' })
      setIsAddingPayment(false)
      onPaymentUpdate()
      await fetchPayments()
    } catch (error) {
      toast.error('Failed to record payment')
      console.error(error)
    }
  }

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-lg font-medium text-gray-900">Payment History</h2>
        <button
          onClick={() => setIsAddingPayment(!isAddingPayment)}
          className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
        >
          {isAddingPayment ? 'Cancel' : 'Add Payment'}
        </button>
      </div>

      {/* Payment Summary */}
      <div className="grid grid-cols-3 gap-4 mb-6 bg-gray-50 p-4 rounded-md">
        <div>
          <p className="text-sm text-gray-500">Total Amount</p>
          <p className="text-lg font-medium text-gray-900">${totalAmount.toFixed(2)}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Paid Amount</p>
          <p className="text-lg font-medium text-green-600">${paidAmount.toFixed(2)}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Remaining Balance</p>
          <p className="text-lg font-medium text-red-600">${remainingAmount.toFixed(2)}</p>
        </div>
      </div>

      {/* Add Payment Form */}
      {isAddingPayment && (
        <form onSubmit={handleAddPayment} className="mb-6 bg-gray-50 p-4 rounded-md">
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Amount</label>
              <input
                type="number"
                step="0.01"
                value={newPayment.amount}
                onChange={(e) => setNewPayment({ ...newPayment, amount: parseFloat(e.target.value) })}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Reference Number</label>
              <input
                type="text"
                value={newPayment.reference}
                onChange={(e) => setNewPayment({ ...newPayment, reference: e.target.value })}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Notes</label>
              <textarea
                value={newPayment.notes}
                onChange={(e) => setNewPayment({ ...newPayment, notes: e.target.value })}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                rows={2}
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 text-sm bg-green-600 text-white rounded-md hover:bg-green-700"
              >
                Record Payment
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Payments List */}
      <div className="space-y-4">
        {payments.map((payment) => (
          <div key={payment._id} className="border-b border-gray-200 pb-4">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  ${payment.amount.toFixed(2)}
                </p>
                <p className="text-sm text-gray-500">
                  Ref: {payment.reference}
                </p>
              </div>
              <p className="text-sm text-gray-500">
                {new Date(payment.date).toLocaleDateString()}
              </p>
            </div>
            {payment.notes && (
              <p className="mt-1 text-sm text-gray-600">{payment.notes}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  )
} 