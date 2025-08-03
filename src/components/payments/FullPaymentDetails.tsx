import { IFullPayment } from "@/models/FullPayment";
import { format } from "date-fns";
import { getVendorNameFromVendor } from "@/utils/typeGuards";

interface FullPaymentDetailsProps {
  payment: IFullPayment;
}

export function FullPaymentDetails({ payment }: FullPaymentDetailsProps) {
  const poDetails =
    typeof payment.purchaseOrder === "object" && "poNo" in payment.purchaseOrder
      ? payment.purchaseOrder
      : null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-500">Purchase Order</h3>
          <p className="text-lg">{poDetails?.poNo || "N/A"}</p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-500">Vendor</h3>
          <p className="text-lg">{poDetails ? getVendorNameFromVendor(poDetails.vendor) : "N/A"}</p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-500">Total Amount</h3>
          <p className="text-lg">₹{payment.totalAmount.toLocaleString()}</p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-500">Paid Amount</h3>
          <p className="text-lg">₹{payment.paidAmount.toLocaleString()}</p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-500">Status</h3>
          <span
            className={`inline-flex rounded-full px-3 py-1 text-sm font-semibold ${
              payment.status === "Completed"
                ? "bg-green-100 text-green-800"
                : payment.status === "Partial"
                ? "bg-yellow-100 text-yellow-800"
                : "bg-red-100 text-red-800"
            }`}
          >
            {payment.status}
          </span>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-500">Last Updated</h3>
          <p className="text-lg">
            {format(new Date(payment.updatedAt), "PPpp")}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-medium">Transaction History</h3>
        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Reference No
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Notes
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {payment.transactions?.map((transaction, index) => (
                <tr key={index}>
                  <td className="whitespace-nowrap px-6 py-4">
                    {format(new Date(transaction.date), "PP")}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4">
                    ₹{transaction.amount.toLocaleString()}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4">
                    {transaction.referenceNo}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4">
                    {transaction.notes || "-"}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-gray-50">
              <tr>
                <td className="px-6 py-4 font-medium">Total</td>
                <td className="px-6 py-4 font-medium">
                  ₹
                  {payment.transactions
                    ?.reduce((sum, t) => sum + t.amount, 0)
                    .toLocaleString() || 0}
                </td>
                <td colSpan={2}></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
} 