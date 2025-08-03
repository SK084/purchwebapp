'use client';

import { IFullPayment } from "@/models/FullPayment";
import { IPurchaseOrder } from "@/types/purchase-order";
import { format } from "date-fns";
import { Types } from "mongoose";

interface RecentTransactionsTableProps {
  payments: IFullPayment[];
}

interface IVendor {
  _id?: Types.ObjectId;
  vendorName?: string;
  name?: string;
}

interface PopulatedPurchaseOrder extends Omit<IPurchaseOrder, 'vendor'> {
  vendor: IVendor;
}

export function RecentTransactionsTable({ 
  payments 
}: RecentTransactionsTableProps) {

  if (!payments || payments.length === 0) {
    return (
      <div className="bg-white shadow rounded-lg p-6 mt-6 sm:mt-8 print:border print:border-gray-300 print:shadow-none">
        <p className="text-center text-gray-500">No transactions to display for the selected period.</p>
      </div>
    );
  }

  return (
    <div className="mt-6 sm:mt-8 print:mt-4">
      <h3 className="text-xl font-semibold text-gray-800 mb-4 print:text-lg">Detailed Transactions</h3>
      <div className="overflow-x-auto align-middle inline-block min-w-full print:overflow-visible">
        <div className="shadow overflow-hidden border-b border-gray-200 sm:rounded-lg print:shadow-none print:border-none">
          <table className="min-w-full divide-y divide-gray-200 print:divide-y-0 print:border-collapse print:border print:border-gray-400">
            <thead className="bg-gray-50 print:bg-gray-100">
              <tr>
                <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 sm:pl-6">
                  Date
                </th>
                <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                  PO Number
                </th>
                <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                  Vendor
                </th>
                <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                  Amount
                </th>
                <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {payments.map((payment) => {
                // Check if purchase order is populated and cast to the right type
                const poDetails = payment.purchaseOrder && typeof payment.purchaseOrder === 'object' && !('_bsontype' in payment.purchaseOrder)
                  ? payment.purchaseOrder as PopulatedPurchaseOrder
                  : null;
                
                // Get vendor name with type checking
                const vendorObj = poDetails?.vendor;
                const vendorName = vendorObj 
                  ? typeof vendorObj === 'object'
                    ? vendorObj.vendorName || vendorObj.name || 'N/A'
                    : 'N/A'
                  : 'N/A';
                
                return (
                  <tr key={payment._id?.toString() || Math.random().toString()} className="print:border print:border-gray-300">
                    <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm text-gray-500 sm:pl-6">
                      {format(new Date(payment.updatedAt), 'dd MMM yyyy')}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                      {poDetails?.poNo || 'N/A'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                      {vendorName}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                      ₹{payment.totalAmount.toLocaleString()}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                      <span className={`inline-flex rounded-full ${
                        payment.status === 'Completed' ? 'bg-green-100 text-green-800'
                        : payment.status === 'Partial' ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-gray-100 text-gray-800'
                      } px-2 text-xs font-semibold leading-5`}>
                        {payment.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}