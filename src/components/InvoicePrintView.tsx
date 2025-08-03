import React from 'react'

interface InvoiceItem {
  description: string
  quantity: number
  unitPrice: number
}

interface Invoice {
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

interface PrintViewProps {
  invoice: Invoice
  companyName?: string
  companyAddress?: string
  companyEmail?: string
  companyPhone?: string
}

export default function InvoicePrintView({
  invoice,
  companyName = 'Your Company Name',
  companyAddress = 'Your Company Address',
  companyEmail = 'company@example.com',
  companyPhone = '+1 234 567 890'
}: PrintViewProps) {
  return (
    <div className="max-w-4xl mx-auto bg-white p-8 print:p-4">
      {/* Header */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{companyName}</h1>
          <p className="text-gray-600">{companyAddress}</p>
          <p className="text-gray-600">{companyEmail}</p>
          <p className="text-gray-600">{companyPhone}</p>
        </div>
        <div className="text-right">
          <h2 className="text-xl font-semibold text-gray-900">INVOICE</h2>
          <p className="text-gray-600">#{invoice.invoiceNumber}</p>
          <p className="text-gray-600">Date: {new Date(invoice.date).toLocaleDateString()}</p>
          <p className="text-gray-600">Due Date: {new Date(invoice.dueDate).toLocaleDateString()}</p>
        </div>
      </div>

      {/* Customer Info */}
      <div className="mb-8">
        <h3 className="text-gray-600 font-medium mb-2">Bill To:</h3>
        <p className="text-gray-900 font-medium">{invoice.customerName}</p>
        <p className="text-gray-600">{invoice.customerEmail}</p>
      </div>

      {/* Items Table */}
      <table className="w-full mb-8">
        <thead>
          <tr className="border-b border-gray-200">
            <th className="text-left py-2 text-gray-600">Description</th>
            <th className="text-right py-2 text-gray-600">Quantity</th>
            <th className="text-right py-2 text-gray-600">Unit Price</th>
            <th className="text-right py-2 text-gray-600">Amount</th>
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((item, index) => (
            <tr key={index} className="border-b border-gray-200">
              <td className="py-2 text-gray-900">{item.description}</td>
              <td className="py-2 text-gray-900 text-right">{item.quantity}</td>
              <td className="py-2 text-gray-900 text-right">${item.unitPrice.toFixed(2)}</td>
              <td className="py-2 text-gray-900 text-right">
                ${(item.quantity * item.unitPrice).toFixed(2)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={3} className="py-2 text-right font-medium">Total:</td>
            <td className="py-2 text-right font-medium">${invoice.total.toFixed(2)}</td>
          </tr>
        </tfoot>
      </table>

      {/* Notes */}
      {invoice.notes && (
        <div className="mb-8">
          <h3 className="text-gray-600 font-medium mb-2">Notes:</h3>
          <p className="text-gray-600">{invoice.notes}</p>
        </div>
      )}

      {/* Footer */}
      <div className="text-center text-gray-600 text-sm mt-8 print:mt-16">
        <p>Thank you for your business!</p>
        <p className="mt-1">Please include the invoice number with your payment.</p>
      </div>
    </div>
  )
} 