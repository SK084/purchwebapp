import { IFullPayment } from '@/models/FullPayment'
import { format } from 'date-fns'

interface RecentTransactionsTableProps {
  payments: IFullPayment[]
}

export function RecentTransactionsTable({ payments }: RecentTransactionsTableProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Completed':
        return 'bg-green-100 text-green-800'
      case 'Partial':
        return 'bg-yellow-100 text-yellow-800'
      case 'Pending':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  // Calculate grand totals
  const grandTotals = payments.reduce((acc, payment) => {
    return {
      totalAmount: acc.totalAmount + (payment.totalAmount || 0),
      paidAmount: acc.paidAmount + (payment.paidAmount || 0),
      pendingAmount: acc.pendingAmount + ((payment.totalAmount || 0) - (payment.paidAmount || 0))
    }
  }, { totalAmount: 0, paidAmount: 0, pendingAmount: 0 })

  return (
    <div className="overflow-x-auto shadow ring-1 ring-black ring-opacity-5 sm:rounded-lg">
      <table className="min-w-full divide-y divide-gray-300 text-xs">
        <thead className="bg-gray-50">
          <tr>
            <th scope="col" className="py-2 pl-3 pr-2 text-left font-semibold text-gray-900 sm:pl-4">
              S.No.
            </th>
            <th scope="col" className="px-2 py-2 text-left font-semibold text-gray-900">
              PO Number
            </th>
            <th scope="col" className="px-2 py-2 text-left font-semibold text-gray-900">
              Vendor
            </th>
            <th scope="col" className="px-2 py-2 text-right font-semibold text-gray-900">
              Total Amount
            </th>
            <th scope="col" className="px-2 py-2 text-right font-semibold text-gray-900">
              Paid Amount
            </th>
            <th scope="col" className="px-2 py-2 text-right font-semibold text-gray-900">
              Pending Amount
            </th>
            <th scope="col" className="px-2 py-2 text-center font-semibold text-gray-900">
              Status
            </th>
            <th scope="col" className="px-2 py-2 text-left font-semibold text-gray-900 sm:pr-4">
              Last Updated
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 bg-white">
          {payments.map((payment, index) => {
            const poDetails = typeof payment.purchaseOrder === 'object' && 'poNo' in payment.purchaseOrder
              ? payment.purchaseOrder
              : null
            const vendorName = poDetails?.vendor && typeof poDetails.vendor === 'object' && 'vendorName' in poDetails.vendor
              ? poDetails.vendor.vendorName
              : 'N/A'
            const pendingAmount = (payment.totalAmount || 0) - (payment.paidAmount || 0)

            return (
              <tr key={payment._id?.toString()} className="hover:bg-gray-50 transition-colors">
                <td className="whitespace-nowrap py-2 pl-3 pr-2 text-gray-500 sm:pl-4">
                  {index + 1}
                </td>
                <td className="whitespace-nowrap px-2 py-2 font-medium text-gray-900 max-w-[120px] truncate" title={poDetails?.poNo || 'N/A'}>
                  {poDetails?.poNo || 'N/A'}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-gray-500 max-w-[120px] truncate" title={vendorName}>
                  {vendorName}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-right text-gray-500">
                  ₹{(payment.totalAmount || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-right text-gray-500">
                  ₹{(payment.paidAmount || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-right text-gray-500">
                  ₹{pendingAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-center">
                  <span className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${getStatusColor(payment.status)}`}>
                    {payment.status}
                  </span>
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-gray-500 sm:pr-4">
                  {format(new Date(payment.updatedAt), 'dd/MM/yy HH:mm')}
                </td>
              </tr>
            )
          })}
        </tbody>
        <tfoot className="bg-gray-50 font-semibold">
          <tr>
            <td colSpan={3} className="whitespace-nowrap py-2 pl-3 pr-2 text-gray-900 sm:pl-4">
              Grand Total
            </td>
            <td className="whitespace-nowrap px-2 py-2 text-right text-gray-900">
              ₹{grandTotals.totalAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
            </td>
            <td className="whitespace-nowrap px-2 py-2 text-right text-gray-900">
              ₹{grandTotals.paidAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
            </td>
            <td className="whitespace-nowrap px-2 py-2 text-right text-gray-900">
              ₹{grandTotals.pendingAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
            </td>
            <td colSpan={2}></td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
} 