'use client';

import { IPurchaseOrder } from '@/types/purchase-order';
import { ISupplier } from '@/types/supplier'; // Assuming ISupplier is the type for populated vendor
import { format } from 'date-fns';
import { Types } from 'mongoose';

// Define the shape of the populated data for this report
interface IPopulatedVendorForReport {
  _id?: Types.ObjectId | string; // Allow ObjectId or string
  vendorName?: string;
}

interface IPopulatedUserForReport {
  _id?: Types.ObjectId | string; // Allow ObjectId or string
  name?: string;
}

// Assuming IPurchaseOrder already defines its fields, 
// we might need a specific interface if population changes shape significantly
// For now, we assume IPurchaseOrder includes populated vendor/createdBy as objects or undefined
// Exporting this interface for use in the page component
export interface IPurchaseOrderReportData extends Omit<IPurchaseOrder, 'vendor' | 'createdBy' | 'materials' /* amountWithoutGst was already removed conceptually */> {
  _id: Types.ObjectId; 
  vendor?: IPopulatedVendorForReport; 
  createdBy?: IPopulatedUserForReport;
  materials: { name: string; baseAmount: number; [key: string]: any }[]; // Updated to use name and include baseAmount per material
  // amountWithoutGst: number; // This was removed as it's not a top-level PO field
  amountWithGst: number; 
}

interface PurchaseOrderReportViewProps {
  purchaseOrders: IPurchaseOrderReportData[];
}

// Type guard for populated vendor (simplified)
function isPopulatedVendor(vendor: any): vendor is IPopulatedVendorForReport {
  return vendor && typeof vendor === 'object' && ('vendorName' in vendor || vendor.vendorName === undefined);
}

// Type guard for populated user (simplified)
function isPopulatedUser(user: any): user is IPopulatedUserForReport {
  return user && typeof user === 'object' && ('name' in user || user.name === undefined);
}

export function PurchaseOrderReportView({ purchaseOrders }: PurchaseOrderReportViewProps) {
  if (!purchaseOrders || purchaseOrders.length === 0) {
    return null; // Handled by parent page component
  }

  const formatCurrency = (amount?: number) => {
    if (typeof amount !== 'number' || isNaN(amount)) return 'N/A'; // Added NaN check
    return `₹${amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
  };

  // Calculate total base amount by summing individual PO base amounts
  const totalBaseAmount = purchaseOrders.reduce((sum, po) => {
    const poBaseTotal = po.materials.reduce((materialSum, material) => 
      materialSum + ((material.quantity || 0) * (material.baseAmount || 0)), 0);
    return sum + poBaseTotal;
  }, 0);
  const totalAmountWithGst = purchaseOrders.reduce((sum, po) => sum + (po.amountWithGst || 0), 0);

  return (
    <div className="overflow-x-auto bg-white shadow sm:rounded-lg print-container">
      <style jsx global>{`
        @media print {
          body * { visibility: hidden; }
          .print-container, .print-container * { visibility: visible; }
          .print-container { position: absolute; left: 0; top: 0; width: 100%; margin: 0; padding: 0; }
          table { width: 100% !important; font-size: 9pt !important; }
          th, td { padding: 3px 6px !important; word-break: break-word; }
          .no-print { display: none !important; }
        }
      `}</style>
      <table className="min-w-full divide-y divide-gray-300">
        <thead className="bg-gray-50">
          <tr>
            <th scope="col" className="py-2.5 pl-3 pr-2 text-left text-xs font-semibold text-gray-900 sm:pl-4">Sr. No.</th>
            <th scope="col" className="py-2.5 pl-3 pr-2 text-left text-xs font-semibold text-gray-900 sm:pl-4">PO Details</th>
            <th scope="col" className="px-2 py-2.5 text-left text-xs font-semibold text-gray-900">PO Date</th>
            <th scope="col" className="px-2 py-2.5 text-left text-xs font-semibold text-gray-900">Vendor</th>
            <th scope="col" className="px-2 py-2.5 text-left text-xs font-semibold text-gray-900">Material</th>
            <th scope="col" className="px-2 py-2.5 text-left text-xs font-semibold text-gray-900 text-right">Basic Amount</th>
            <th scope="col" className="px-2 py-2.5 text-left text-xs font-semibold text-gray-900 text-right">Amount (GST)</th>
            <th scope="col" className="px-2 py-2.5 text-left text-xs font-semibold text-gray-900">Status</th>
            <th scope="col" className="px-2 py-2.5 text-left text-xs font-semibold text-gray-900">Created By</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 bg-white">
          {purchaseOrders.map((po, index) => {
            const vendor = isPopulatedVendor(po.vendor) ? po.vendor : null;
            const createdByUser = isPopulatedUser(po.createdBy) ? po.createdBy : null;
            const poDetailsDisplay = `${po.poNo}${po.customPoNo ? ' / ' + po.customPoNo : ''}`;
            const materialsDisplay = po.materials && po.materials.length > 0 
              ? po.materials.map(m => m.name).join(', ')
              : 'N/A';
            
            // Calculate base amount for this specific PO
            const poBaseAmount = po.materials.reduce((sum, material) => 
              sum + ((material.quantity || 0) * (material.baseAmount || 0)), 0);

            return (
              <tr key={po._id.toString()}>
                <td className="whitespace-nowrap py-2 pl-3 pr-2 text-xs text-gray-700 sm:pl-4">{index + 1}</td>
                <td className="whitespace-normal py-2 pl-3 pr-2 text-xs text-gray-700 sm:pl-4">{poDetailsDisplay}</td>
                <td className="whitespace-nowrap px-2 py-2 text-xs text-gray-500">{po.poDate ? format(new Date(po.poDate), 'dd/MM/yy') : 'N/A'}</td>
                <td className="whitespace-normal px-2 py-2 text-xs text-gray-500">{vendor?.vendorName || 'N/A'}</td>
                <td className="whitespace-normal px-2 py-2 text-xs text-gray-500">{materialsDisplay}</td>
                <td className="whitespace-nowrap px-2 py-2 text-xs text-gray-500 text-right">{formatCurrency(poBaseAmount)}</td>
                <td className="whitespace-nowrap px-2 py-2 text-xs text-gray-500 text-right">{formatCurrency(po.amountWithGst)}</td>
                <td className="whitespace-nowrap px-2 py-2 text-xs text-gray-500">
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium 
                        ${po.status === 'Completed' ? 'bg-green-100 text-green-700' : 
                          po.status === 'Approved' ? 'bg-blue-100 text-blue-700' : 
                          po.status === 'Pending' ? 'bg-yellow-100 text-yellow-700' : 
                          po.status === 'Rejected' ? 'bg-red-100 text-red-700' : 
                          'bg-gray-100 text-gray-700'}
                    `}>
                        {po.status || 'N/A'}
                    </span>
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-xs text-gray-500">{createdByUser?.name || 'N/A'}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot className="bg-gray-50 print-footer">
          <tr>
            <td colSpan={5} className="py-2.5 pl-3 pr-2 text-right text-xs font-bold text-gray-900 sm:pl-4">Grand Total:</td>
            <td className="whitespace-nowrap px-2 py-2.5 text-xs font-bold text-gray-900 text-right">{formatCurrency(totalBaseAmount)}</td>
            <td className="whitespace-nowrap px-2 py-2.5 text-xs font-bold text-gray-900 text-right">{formatCurrency(totalAmountWithGst)}</td>
            <td colSpan={2} className="px-2 py-2.5"></td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
} 