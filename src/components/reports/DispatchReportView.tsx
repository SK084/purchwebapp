'use client';

import { IMaterialDispatch } from '@/types/material-dispatch';
// import { IPurchaseOrder, isPopulatedPurchaseOrder } from '@/types/purchase-order'; // Remove this import
import { IUser } from '@/types/user';
import { format } from 'date-fns';
import { Types } from 'mongoose'; // Import Types

// Define the shape of the populated purchaseOrder for this report
interface IPopulatedPOReporData {
  _id: Types.ObjectId; // Assuming _id is still there, though not explicitly selected, it often is.
  poNo: string;
  customPoNo?: string; // Uncommented/Re-added customPoNo
  poDate: Date | string; // API sends Date, but can be string before new Date()
  status?: string; // Status is selected
  vendor?: { // Vendor is an object if populated
    _id?: Types.ObjectId;
    vendorName?: string;
  };
  // Add other fields if selected and used by the report
}

interface DispatchReportViewProps {
  dispatches: IMaterialDispatch[];
}

// Type guard for the populated purchaseOrder data specific to this report
function isReportPopulatedPurchaseOrder(po: any): po is IPopulatedPOReporData {
  return (
    po &&
    typeof po === 'object' &&
    'poNo' in po &&
    'poDate' in po &&
    (typeof po.vendor === 'object' || po.vendor === undefined) && // vendor can be undefined if not populated or if it was optional
    (!po.vendor || (typeof po.vendor === 'object' && ('vendorName' in po.vendor || po.vendor.vendorName === undefined))) // if vendor exists, vendorName should be checked
  );
}

// Helper to check for populated user
function isPopulatedUser(user: any): user is IUser {
  return user && typeof user === 'object' && 'name' in user;
}

export function DispatchReportView({ dispatches }: DispatchReportViewProps) {
  if (!dispatches || dispatches.length === 0) {
    // This case should ideally be handled by the parent page component,
    // but providing a fallback here.
    return null; 
  }

  return (
    <div className="overflow-x-auto bg-white shadow sm:rounded-lg print-container">
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .print-container, .print-container * {
            visibility: visible;
          }
          .print-container {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 0;
          }
          table {
            width: 100% !important; /* Ensure table takes full width */
            font-size: 10pt !important; /* Smaller font for print */
          }
          th, td {
            padding: 4px 8px !important; /* Compact padding */
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>
      <table className="min-w-full divide-y divide-gray-300">
        <thead className="bg-gray-50">
          <tr>
            <th scope="col" className="py-2.5 pl-3 pr-2 text-left text-xs font-semibold text-gray-900 sm:pl-4">
              PO No.
            </th>
            <th scope="col" className="px-2 py-2.5 text-left text-xs font-semibold text-gray-900">
              PO Date
            </th>
            <th scope="col" className="px-2 py-2.5 text-left text-xs font-semibold text-gray-900">
              Vendor
            </th>
            <th scope="col" className="px-2 py-2.5 text-left text-xs font-semibold text-gray-900">
              Dispatch Date
            </th>
            <th scope="col" className="px-2 py-2.5 text-left text-xs font-semibold text-gray-900">
              Docket No.
            </th>
            <th scope="col" className="px-2 py-2.5 text-left text-xs font-semibold text-gray-900">
              Transporter
            </th>
            <th scope="col" className="px-2 py-2.5 text-left text-xs font-semibold text-gray-900">
              Vehicle No.
            </th>
            <th scope="col" className="px-2 py-2.5 text-left text-xs font-semibold text-gray-900">
              Driver Name
            </th>
            <th scope="col" className="px-2 py-2.5 text-left text-xs font-semibold text-gray-900">
              Created By
            </th>
             <th scope="col" className="px-2 py-2.5 text-left text-xs font-semibold text-gray-900">
              Document
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 bg-white">
          {dispatches.map((dispatch) => {
            // Use the new type guard
            const po = isReportPopulatedPurchaseOrder(dispatch.purchaseOrder) 
              ? dispatch.purchaseOrder 
              : null;
            const createdByUser = isPopulatedUser(dispatch.createdBy) ? dispatch.createdBy : null;
            return (
              <tr key={dispatch._id?.toString()}>
                <td className="whitespace-nowrap py-2 pl-3 pr-2 text-xs text-gray-700 sm:pl-4">
                  {po ? (po.customPoNo ? `${po.poNo} / ${po.customPoNo}` : po.poNo) : 'N/A'}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-xs text-gray-500">
                  {/* Ensure po.poDate is treated as Date for format() */}
                  {po?.poDate ? format(new Date(po.poDate), 'dd/MM/yy') : 'N/A'}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-xs text-gray-500">
                  {po?.vendor?.vendorName || 'N/A'}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-xs text-gray-500">
                  {dispatch.dispatchDate ? format(new Date(dispatch.dispatchDate), 'dd/MM/yy') : 'N/A'}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-xs text-gray-500">
                  {dispatch.docketNo || 'N/A'}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-xs text-gray-500">
                  {dispatch.transporterName || 'N/A'}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-xs text-gray-500">
                  {dispatch.vehicleNo || 'N/A'}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-xs text-gray-500">
                  {dispatch.driverName || 'N/A'}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-xs text-gray-500">
                  {createdByUser?.name || 'N/A'}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-xs text-gray-500">
                  {dispatch.docketDocumentUrl ? (
                    <a 
                      href={dispatch.docketDocumentUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-indigo-600 hover:text-indigo-700 underline text-xs"
                    >
                      View Document
                    </a>
                  ) : (
                    'No Document'
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
} 