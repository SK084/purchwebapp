'use client'

import { useState, useEffect } from "react";
import { format } from "date-fns";
import {
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  DocumentTextIcon,
  PrinterIcon,
} from "@heroicons/react/24/outline";
import { IProformaInvoice } from "@/models/ProformaInvoice";
import { IPurchaseOrder } from "@/types/purchase-order";
import { ISupplier } from "@/models/Supplier";
import { Types } from "mongoose";
import DeleteConfirmationModal from "@/components/common/DeleteConfirmationModal";
import EmptyState from "@/components/common/EmptyState";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import { getVendorNameFromVendor } from "@/utils/typeGuards";
import Image from "next/image";

// Extend IPurchaseOrder to ensure vendor is populated
interface PopulatedPurchaseOrder extends Omit<IPurchaseOrder, 'vendor'> {
  vendor: ISupplier;
}

// Extend IProformaInvoice to ensure purchaseOrder is populated
interface PopulatedProformaInvoice {
  _id: string;
  invoiceNo: string;
  invoiceDate: string;
  dueDate: string;
  purchaseOrder: PopulatedPurchaseOrder;
  total: number;
  status: string;
  createdBy: string;
  documentPath?: string | null;
  items: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
    amount: number;
    gstRate: number;
    gstAmount: number;
    totalAmount: number;
    unit: string;
    materialCode: string;
  }>;
}

interface ProformaInvoiceListProps {
  invoices: PopulatedProformaInvoice[];
  isLoading?: boolean;
  onView: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => Promise<void>;
  onPrint: (id: string) => void;
  onAdd?: () => void;
}

export default function ProformaInvoiceList({
  invoices,
  onView,
  onEdit,
  onDelete,
  onPrint,
  onAdd,
  isLoading = false,
}: ProformaInvoiceListProps) {
  const [invoiceToDelete, setInvoiceToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!invoiceToDelete) return;
    setIsDeleting(true);
    try {
      await onDelete(invoiceToDelete);
      setInvoiceToDelete(null);
    } catch (error) {
      console.error('Failed to delete invoice:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!invoices.length) {
    return (
      <div className="min-h-[400px] flex items-center justify-center bg-white px-4 sm:px-6 lg:px-8">
        <EmptyState
          title="No proforma invoices"
          description="Get started by creating a new proforma invoice."
          icon={DocumentTextIcon}
          action={
            onAdd
              ? {
                  label: "New Proforma Invoice",
                  onClick: onAdd,
                }
              : undefined
          }
        />
      </div>
    );
  }

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-300">
          <thead>
            <tr>
              <th className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900">
                Invoice No
              </th>
              <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                PI Date
              </th>
              <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                PO No
              </th>
              <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                Vendor
              </th>
              <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                Materials
              </th>
              <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                Amount
              </th>
              <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                Documents
              </th>
              <th className="relative py-3.5 pl-3 pr-4 sm:pr-6">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {invoices.map((invoice) => (
              <tr key={invoice._id}>
                <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900">
                  {invoice.invoiceNo}
                </td>
                <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                  {format(new Date(invoice.invoiceDate), 'dd/MM/yyyy')}
                </td>
                <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                  {invoice.purchaseOrder.poNo}
                  {invoice.purchaseOrder.customPoNo && ` | ${invoice.purchaseOrder.customPoNo}`}
                  {invoice.purchaseOrder.poDate && ` : ${format(new Date(invoice.purchaseOrder.poDate), 'dd/MM/yyyy')}`}
                </td>
                <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                  {invoice.purchaseOrder?.vendor?.vendorName || 'N/A'}
                </td>
                <td className="px-3 py-4 text-sm text-gray-500 max-w-[200px]">
                  <div className="break-words">
                    {invoice.items.map(item => item.description).join(', ')}
                  </div>
                </td>
                <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                  ₹{(invoice.total || 0).toLocaleString()}
                </td>
                <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                  {invoice.documentPath ? (
                    <a
                      href={invoice.documentPath.startsWith('http') ? invoice.documentPath : `${window.location.origin}${invoice.documentPath}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-indigo-600 hover:text-indigo-900"
                    >
                      <DocumentTextIcon className="h-5 w-5 mr-1" />
                      View Document
                    </a>
                  ) : (
                    <span className="text-gray-400">No document</span>
                  )}
                </td>
                <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => onView(invoice._id)}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      <EyeIcon className="h-5 w-5" />
                      <span className="sr-only">View</span>
                    </button>
                    <button
                      onClick={() => onEdit(invoice._id)}
                      className="text-yellow-600 hover:text-yellow-900"
                    >
                      <PencilSquareIcon className="h-5 w-5" />
                      <span className="sr-only">Edit</span>
                    </button>
                    <button
                      onClick={() => setInvoiceToDelete(invoice._id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      <TrashIcon className="h-5 w-5" />
                      <span className="sr-only">Delete</span>
                    </button>
                    <button
                      onClick={() => onPrint(invoice._id)}
                      className="text-green-600 hover:text-green-900"
                    >
                      <PrinterIcon className="h-5 w-5" />
                      <span className="sr-only">Print</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <DeleteConfirmationModal
        isOpen={!!invoiceToDelete}
        onClose={() => setInvoiceToDelete(null)}
        onConfirm={handleDelete}
        title="Delete Proforma Invoice"
        message="Are you sure you want to delete this proforma invoice? This action cannot be undone."
        isDeleting={isDeleting}
      />
    </div>
  );
} 