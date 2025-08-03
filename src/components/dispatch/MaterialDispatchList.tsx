'use client'

import { useState } from "react";
import { format } from "date-fns";
import {
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  TruckIcon,
  PrinterIcon,
  DocumentTextIcon,
  ArrowDownTrayIcon,
} from "@heroicons/react/24/outline";
import { IMaterialDispatch, PopulatedPurchaseOrder } from "@/types/material-dispatch";
import DeleteConfirmationModal from "@/components/common/DeleteConfirmationModal";
import EmptyState from "@/components/common/EmptyState";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import { toast } from 'react-hot-toast';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

interface MaterialDispatchListProps {
  dispatches: IMaterialDispatch[];
  onView: (dispatch: IMaterialDispatch) => void;
  onEdit: (dispatch: IMaterialDispatch) => void;
  onDelete: (dispatch: IMaterialDispatch) => Promise<void>;
  onPrint: (dispatch: IMaterialDispatch) => void;
  onAdd?: () => void;
  isLoading?: boolean;
}

function isPurchaseOrder(value: any): value is PopulatedPurchaseOrder {
  return (
    typeof value === 'object' &&
    value !== null &&
    'poNo' in value &&
    'poDate' in value &&
    'vendor' in value &&
    'materials' in value &&
    Array.isArray(value.materials) &&
    typeof value.vendor === 'object' &&
    value.vendor !== null &&
    'vendorName' in value.vendor
  );
}

export function MaterialDispatchList({
  dispatches,
  onView,
  onEdit,
  onDelete,
  onPrint,
  onAdd,
  isLoading = false,
}: MaterialDispatchListProps) {
  const [dispatchToDelete, setDispatchToDelete] = useState<IMaterialDispatch | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [creatingReceiptId, setCreatingReceiptId] = useState<string | null>(null);
  const { data: session } = useSession();
  const router = useRouter();

  // Sort dispatches by PO number
  const sortedDispatches = [...dispatches].sort((a, b) => {
    const poA = isPurchaseOrder(a.purchaseOrder) ? a.purchaseOrder.poNo : '';
    const poB = isPurchaseOrder(b.purchaseOrder) ? b.purchaseOrder.poNo : '';
    return poA.localeCompare(poB);
  });

  const handleDelete = async () => {
    if (!dispatchToDelete) return;
    setIsDeleting(true);
    try {
      await onDelete(dispatchToDelete);
      setDispatchToDelete(null);
      toast.success('Dispatch deleted successfully');
    } catch (error) {
      console.error('Error deleting dispatch:', error);
      toast.error('Failed to delete dispatch');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCreateReceipt = async (dispatch: IMaterialDispatch) => {
    if (!session?.user?.id) {
      toast.error('Please log in to create a receipt');
      return;
    }

    if (!dispatch._id) return;

    setCreatingReceiptId(dispatch._id.toString());
    try {
      router.push(`/receipt/create?dispatchId=${dispatch._id}`);
    } catch (error) {
      console.error('Error navigating to receipt creation:', error);
      toast.error('Failed to create receipt');
      setCreatingReceiptId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (dispatches.length === 0) {
    return (
      <div className="min-h-[400px] flex items-center justify-center bg-white px-4 sm:px-6 lg:px-8">
        <EmptyState
          title="No material dispatches"
          description="Get started by creating a new material dispatch."
          icon={TruckIcon}
          action={
            onAdd
              ? {
                  label: "New Material Dispatch",
                  onClick: onAdd,
                }
              : undefined
          }
        />
      </div>
    );
  }

  return (
    <div className="overflow-x-auto shadow ring-1 ring-black ring-opacity-5 sm:rounded-lg">
      <table className="min-w-full divide-y divide-gray-300 text-xs">
        <thead className="bg-gray-50">
          <tr>
            <th className="py-2 pl-3 pr-2 text-left font-semibold text-gray-900 sm:pl-4">S.No</th>
            <th className="py-2 pl-3 pr-2 text-left font-semibold text-gray-900">PO Number</th>
            <th className="px-2 py-2 text-left font-semibold text-gray-900">PO Date</th>
            <th className="px-2 py-2 text-left font-semibold text-gray-900">Vendor</th>
            <th className="px-2 py-2 text-left font-semibold text-gray-900">Material</th>
            <th className="px-2 py-2 text-left font-semibold text-gray-900">Transporter</th>
            <th className="px-2 py-2 text-left font-semibold text-gray-900">Docket No</th>
            <th className="px-2 py-2 text-left font-semibold text-gray-900">Dispatch Date</th>
            <th className="px-2 py-2 text-left font-semibold text-gray-900">Receipt Status</th>
            <th className="px-2 py-2 text-left font-semibold text-gray-900">Documents</th>
            <th scope="col" className="px-2 py-2 text-center font-semibold text-gray-900 sm:pr-4">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 bg-white">
          {sortedDispatches.map((dispatch, index) => {
            const poDetails = isPurchaseOrder(dispatch.purchaseOrder) ? dispatch.purchaseOrder : null;
            const materialsDisplay = poDetails?.materials?.map(m => m.name || m.description).filter(Boolean).join(', ') || 'N/A';
            
            return (
              <tr key={dispatch._id?.toString()} className="hover:bg-gray-50 transition-colors">
                <td className="whitespace-nowrap py-2 pl-3 pr-2 text-gray-500 sm:pl-4">{index + 1}</td>
                <td className="whitespace-nowrap py-2 pl-3 pr-2 font-medium text-gray-900 max-w-[120px] truncate" title={poDetails ? (poDetails.customPoNo ? `${poDetails.poNo} / ${poDetails.customPoNo}` : poDetails.poNo) : 'N/A'}>
                  {poDetails ? (poDetails.customPoNo ? `${poDetails.poNo} / ${poDetails.customPoNo}` : poDetails.poNo) : "N/A"}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-gray-500 max-w-[90px] truncate" title={poDetails?.poDate ? format(new Date(poDetails.poDate), 'dd/MM/yyyy') : 'N/A'}>
                  {poDetails?.poDate ? format(new Date(poDetails.poDate), "dd/MM/yyyy") : "N/A"}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-gray-500 max-w-[120px] truncate" title={poDetails?.vendor?.vendorName || 'N/A'}>
                  {poDetails?.vendor?.vendorName || "N/A"}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-gray-500 max-w-[120px] truncate" title={materialsDisplay}>
                  {materialsDisplay}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-gray-500 max-w-[100px] truncate" title={dispatch.transporterName}>
                  {dispatch.transporterName}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-gray-500">{dispatch.docketNo || ""}</td>
                <td className="whitespace-nowrap px-2 py-2 text-gray-500">
                  {dispatch.dispatchDate ? format(new Date(dispatch.dispatchDate), "dd/MM/yyyy") : "N/A"}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-gray-500">
                  <span className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${
                    dispatch.receiptStatus === 'received' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {dispatch.receiptStatus === 'received' ? 'Received' : 'Pending'}
                    </span>
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-gray-500">
                  {dispatch.docketDocumentUrl ? (
                    <a 
                      href={dispatch.docketDocumentUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-indigo-600 hover:text-indigo-900"
                    >
                      <DocumentTextIcon className="h-5 w-5" />
                    </a>
                  ) : (
                    ""
                  )}
                </td>
                <td className="relative whitespace-nowrap py-2 pl-2 pr-3 text-right text-sm font-medium sm:pr-4">
                  <div className="flex justify-end gap-2">
                    {dispatch.receiptStatus !== 'received' && (
                    <button
                      onClick={() => handleCreateReceipt(dispatch)}
                        className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-900 bg-indigo-50 rounded-md px-2 py-1"
                        title="Receive Materials"
                      disabled={creatingReceiptId === dispatch._id?.toString()}
                    >
                        <ArrowDownTrayIcon className="h-4 w-4" />
                        <span className="text-xs">Receive</span>
                    </button>
                  )}
                  <button
                    onClick={() => onView(dispatch)}
                      className="text-indigo-600 hover:text-indigo-900"
                    title="View"
                  >
                    <EyeIcon className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => onEdit(dispatch)}
                      className="text-blue-600 hover:text-blue-900"
                    title="Edit"
                  >
                    <PencilSquareIcon className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => onPrint(dispatch)}
                      className="text-gray-600 hover:text-gray-900"
                    title="Print"
                  >
                    <PrinterIcon className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setDispatchToDelete(dispatch)}
                    className="text-red-600 hover:text-red-900"
                    title="Delete"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <DeleteConfirmationModal
        isOpen={!!dispatchToDelete}
        onClose={() => setDispatchToDelete(null)}
        onConfirm={handleDelete}
        title="Delete Material Dispatch"
        message="Are you sure you want to delete this material dispatch? This action cannot be undone."
        isDeleting={isDeleting}
      />
    </div>
  );
} 