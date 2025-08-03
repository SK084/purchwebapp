'use client'

import { useState } from "react";
import { format } from "date-fns";
import {
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  DocumentTextIcon,
  PrinterIcon,
} from "@heroicons/react/24/outline";
import { IMaterialReceipt } from "@/models/MaterialReceipt";
import { IPurchaseOrder } from "@/types/purchase-order";
import { ISupplier } from "@/models/Supplier";
import DeleteConfirmationModal from "@/components/common/DeleteConfirmationModal";
import EmptyState from "@/components/common/EmptyState";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import { getPoNumber, getVendorNameFromVendor, getPaymentStatus } from "@/utils/typeGuards";

type MaterialReceiptStatus = "Completed" | "Partial" | "Pending";

interface PopulatedPurchaseOrder extends Omit<IPurchaseOrder, 'vendor'> {
  vendor: ISupplier;
  _id: string;
}

interface PopulatedMaterialReceipt extends Omit<IMaterialReceipt, 'purchaseOrder'> {
  purchaseOrder: PopulatedPurchaseOrder;
  _id: string;
}

interface MaterialReceiptListProps {
  receipts: PopulatedMaterialReceipt[];
  onView: (receipt: PopulatedMaterialReceipt) => void;
  onEdit: (receipt: PopulatedMaterialReceipt) => void;
  onDelete: (receipt: PopulatedMaterialReceipt) => Promise<void>;
  onPrint: (receipt: PopulatedMaterialReceipt) => void;
  onAdd?: () => void;
  isLoading?: boolean;
}

export function MaterialReceiptList({
  receipts,
  onView,
  onEdit,
  onDelete,
  onPrint,
  onAdd,
  isLoading = false,
}: MaterialReceiptListProps) {
  const [receiptToDelete, setReceiptToDelete] = useState<PopulatedMaterialReceipt | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!receiptToDelete) return;
    setIsDeleting(true);
    try {
      await onDelete(receiptToDelete);
    } finally {
      setIsDeleting(false);
      setReceiptToDelete(null);
    }
  };

  const getStatusColor = (status: MaterialReceiptStatus) => {
    switch (status) {
      case "Completed":
        return "bg-green-100 text-green-800";
      case "Partial":
        return "bg-yellow-100 text-yellow-800";
      case "Pending":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!receipts.length) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <EmptyState
          title="No material receipts"
          description="Start by creating a new material receipt."
          icon={DocumentTextIcon}
          action={
            onAdd
              ? {
                  label: "Create Receipt",
                  onClick: onAdd,
                }
              : undefined
          }
        />
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              PO Number
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              Vendor
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              Status
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              Quantity
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              Expected Delivery
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              Payment Status
            </th>
            <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 bg-white">
          {receipts.map((receipt) => (
            <tr key={receipt._id?.toString()}>
              <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                {getPoNumber(receipt.purchaseOrder)}
              </td>
              <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                {getVendorNameFromVendor(
                  typeof receipt.purchaseOrder === "object" ? receipt.purchaseOrder.vendor : undefined
                )}
              </td>
              <td className="whitespace-nowrap px-6 py-4 text-sm">
                <span
                  className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${getStatusColor(
                    receipt.status as MaterialReceiptStatus
                  )}`}
                >
                  {receipt.status}
                </span>
              </td>
              <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                {receipt.receivedQuantity} / {receipt.quantity}
              </td>
              <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                {format(new Date(receipt.expectedDeliveryDate), "dd/MM/yyyy")}
              </td>
              <td className="whitespace-nowrap px-6 py-4 text-sm">
                <span
                  className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${
                    getPaymentStatus(receipt.purchaseOrder) === "Paid"
                      ? "bg-green-100 text-green-800"
                      : getPaymentStatus(receipt.purchaseOrder) === "Partial"
                      ? "bg-yellow-100 text-yellow-800"
                      : "bg-gray-100 text-gray-800"
                  }`}
                >
                  {getPaymentStatus(receipt.purchaseOrder)}
                </span>
              </td>
              <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
                <div className="flex justify-end space-x-2">
                  <button
                    onClick={() => onView(receipt)}
                    className="text-indigo-600 hover:text-indigo-900"
                  >
                    <EyeIcon className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => onEdit(receipt)}
                    className="text-blue-600 hover:text-blue-900"
                  >
                    <PencilSquareIcon className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => onPrint(receipt)}
                    className="text-gray-600 hover:text-gray-900"
                  >
                    <PrinterIcon className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => setReceiptToDelete(receipt)}
                    className="text-red-600 hover:text-red-900"
                  >
                    <TrashIcon className="h-5 w-5" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <DeleteConfirmationModal
        isOpen={!!receiptToDelete}
        onClose={() => setReceiptToDelete(null)}
        onConfirm={handleDelete}
        title="Delete Material Receipt"
        message="Are you sure you want to delete this material receipt? This action cannot be undone."
        isDeleting={isDeleting}
      />
    </div>
  );
} 