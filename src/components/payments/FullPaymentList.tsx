'use client'

import { useState } from "react";
import { IFullPayment } from "@/models/FullPayment";
import { format } from "date-fns";
import {
  EyeIcon,
  PencilIcon,
  TrashIcon,
  ChevronUpDownIcon,
} from "@heroicons/react/24/outline";
import DeleteConfirmationModal from "@/components/common/DeleteConfirmationModal";
import { getPoNumber, getVendorName } from "@/utils/typeGuards";

interface FullPaymentListProps {
  payments: IFullPayment[];
  onView: (payment: IFullPayment) => void;
  onEdit: (payment: IFullPayment) => void;
  onDelete: (payment: IFullPayment) => void;
}

type SortField = "poNo" | "vendor" | "totalAmount" | "paidAmount" | "status";
type SortDirection = "asc" | "desc";

export function FullPaymentList({
  payments,
  onView,
  onEdit,
  onDelete,
}: FullPaymentListProps) {
  const [sortField, setSortField] = useState<SortField>("poNo");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [paymentToDelete, setPaymentToDelete] = useState<IFullPayment | null>(
    null
  );

  const handleSort = (field: SortField) => {
    if (field === sortField) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const filteredAndSortedPayments = payments
    .filter((payment) => {
      const poNo = getPoNumber(payment.purchaseOrder);
      const vendor = getVendorName(payment.purchaseOrder);

      const matchesSearch =
        searchTerm === "" ||
        poNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        vendor.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === "all" || payment.status === statusFilter;

      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case "poNo":
          comparison = getPoNumber(a.purchaseOrder).localeCompare(
            getPoNumber(b.purchaseOrder)
          );
          break;
        case "vendor":
          comparison = getVendorName(a.purchaseOrder).localeCompare(
            getVendorName(b.purchaseOrder)
          );
          break;
        case "totalAmount":
          comparison = a.totalAmount - b.totalAmount;
          break;
        case "paidAmount":
          comparison = a.paidAmount - b.paidAmount;
          break;
        case "status":
          comparison = a.status.localeCompare(b.status);
          break;
      }
      return sortDirection === "asc" ? comparison : -comparison;
    });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 gap-4">
          <input
            type="text"
            placeholder="Search payments..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 md:w-64"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border border-gray-300 px-3 py-2"
          >
            <option value="all">All Status</option>
            <option value="Pending">Pending</option>
            <option value="Partial">Partial</option>
            <option value="Completed">Completed</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-gray-200">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th
                scope="col"
                className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900 cursor-pointer"
                onClick={() => handleSort("poNo")}
              >
                <div className="group inline-flex">
                  PO No
                  <span className="ml-2 flex-none rounded text-gray-400 group-hover:visible group-focus:visible">
                    <ChevronUpDownIcon className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>
              </th>
              <th
                className="cursor-pointer px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500"
                onClick={() => handleSort("vendor")}
              >
                <div className="flex items-center space-x-1">
                  <span>Vendor</span>
                  {sortField === "vendor" && (
                    sortDirection === "asc" ? (
                      <ChevronUpDownIcon className="h-4 w-4" />
                    ) : (
                      <ChevronUpDownIcon className="h-4 w-4" />
                    )
                  )}
                </div>
              </th>
              <th
                className="cursor-pointer px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500"
                onClick={() => handleSort("totalAmount")}
              >
                <div className="flex items-center space-x-1">
                  <span>Total Amount</span>
                  {sortField === "totalAmount" && (
                    sortDirection === "asc" ? (
                      <ChevronUpDownIcon className="h-4 w-4" />
                    ) : (
                      <ChevronUpDownIcon className="h-4 w-4" />
                    )
                  )}
                </div>
              </th>
              <th
                className="cursor-pointer px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500"
                onClick={() => handleSort("paidAmount")}
              >
                <div className="flex items-center space-x-1">
                  <span>Paid Amount</span>
                  {sortField === "paidAmount" && (
                    sortDirection === "asc" ? (
                      <ChevronUpDownIcon className="h-4 w-4" />
                    ) : (
                      <ChevronUpDownIcon className="h-4 w-4" />
                    )
                  )}
                </div>
              </th>
              <th
                className="cursor-pointer px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500"
                onClick={() => handleSort("status")}
              >
                <div className="flex items-center space-x-1">
                  <span>Status</span>
                  {sortField === "status" && (
                    sortDirection === "asc" ? (
                      <ChevronUpDownIcon className="h-4 w-4" />
                    ) : (
                      <ChevronUpDownIcon className="h-4 w-4" />
                    )
                  )}
                </div>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {filteredAndSortedPayments.map((payment) => (
              <tr key={payment._id?.toString()}>
                <td className="whitespace-nowrap px-6 py-4">
                  {getPoNumber(payment.purchaseOrder)}
                </td>
                <td className="whitespace-nowrap px-6 py-4">
                  {getVendorName(payment.purchaseOrder)}
                </td>
                <td className="whitespace-nowrap px-6 py-4">
                  ₹{payment.totalAmount.toLocaleString()}
                </td>
                <td className="whitespace-nowrap px-6 py-4">
                  ₹{payment.paidAmount.toLocaleString()}
                </td>
                <td className="whitespace-nowrap px-6 py-4">
                  <span
                    className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${
                      payment.status === "Completed"
                        ? "bg-green-100 text-green-800"
                        : payment.status === "Partial"
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {payment.status}
                  </span>
                </td>
                <td className="whitespace-nowrap px-6 py-4">
                  <div className="flex space-x-2">
                    <button
                      onClick={() => onView(payment)}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      <EyeIcon className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => onEdit(payment)}
                      className="text-yellow-600 hover:text-yellow-900"
                    >
                      <PencilIcon className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => setPaymentToDelete(payment)}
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
      </div>

      <DeleteConfirmationModal
        isOpen={!!paymentToDelete}
        onClose={() => setPaymentToDelete(null)}
        onConfirm={() => {
          if (paymentToDelete) {
            onDelete(paymentToDelete);
            setPaymentToDelete(null);
          }
        }}
        title="Delete Payment"
        message="Are you sure you want to delete this payment? This action cannot be undone."
      />
    </div>
  );
} 