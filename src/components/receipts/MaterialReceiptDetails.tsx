import { IMaterialReceipt } from "@/models/MaterialReceipt";
import { IPurchaseOrder } from "@/types/purchase-order";
import { ISupplier } from "@/models/Supplier";
import { format } from "date-fns";
import { getPoNumber, getVendorNameFromVendor, getPaymentStatus } from "@/utils/typeGuards";
import { DocumentIcon } from "@heroicons/react/24/outline";

interface PopulatedPurchaseOrder extends Omit<IPurchaseOrder, 'vendor'> {
  vendor: ISupplier;
  _id: string;
}

interface PopulatedMaterialReceipt extends Omit<IMaterialReceipt, 'purchaseOrder'> {
  purchaseOrder: PopulatedPurchaseOrder;
  _id: string;
}

interface MaterialReceiptDetailsProps {
  receipt: PopulatedMaterialReceipt;
}

export function MaterialReceiptDetails({ receipt }: MaterialReceiptDetailsProps) {
  const getStatusColor = (status: string) => {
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

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-500">Purchase Order</h3>
          <p className="text-lg">{getPoNumber(receipt.purchaseOrder)}</p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-500">Vendor</h3>
          <p className="text-lg">
            {getVendorNameFromVendor(
              typeof receipt.purchaseOrder === "object" ? receipt.purchaseOrder.vendor : undefined
            )}
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-500">Status</h3>
          <span
            className={`inline-flex rounded-full px-2 text-sm font-semibold leading-5 ${getStatusColor(
              receipt.status
            )}`}
          >
            {receipt.status}
          </span>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-500">Quantity</h3>
          <p className="text-lg">
            {receipt.receivedQuantity} / {receipt.quantity}
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-500">Expected Delivery Date</h3>
          <p className="text-lg">
            {format(new Date(receipt.expectedDeliveryDate), "dd/MM/yyyy")}
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-500">Actual Delivery Date</h3>
          <p className="text-lg">
            {receipt.actualDeliveryDate
              ? format(new Date(receipt.actualDeliveryDate), "dd/MM/yyyy")
              : "Not delivered yet"}
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-500">Quality Check</h3>
          {receipt.qualityCheck ? (
            <div>
              <span
                className={`inline-flex rounded-full px-2 text-sm font-semibold leading-5 ${
                  receipt.qualityCheck.passed
                    ? "bg-green-100 text-green-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                {receipt.qualityCheck.passed ? "Passed" : "Failed"}
              </span>
              {receipt.qualityCheck.comments && (
                <p className="mt-1 text-sm text-gray-500">
                  {receipt.qualityCheck.comments}
                </p>
              )}
            </div>
          ) : (
            <p className="text-lg text-gray-500">Pending</p>
          )}
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-500">Payment Status</h3>
          <span
            className={`inline-flex rounded-full px-2 text-sm font-semibold leading-5 ${
              getPaymentStatus(receipt.purchaseOrder) === "Paid"
                ? "bg-green-100 text-green-800"
                : getPaymentStatus(receipt.purchaseOrder) === "Partial"
                ? "bg-yellow-100 text-yellow-800"
                : "bg-gray-100 text-gray-800"
            }`}
          >
            {getPaymentStatus(receipt.purchaseOrder)}
          </span>
        </div>
      </div>

      {receipt.notes && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-500">Notes</h3>
          <p className="text-lg text-gray-700">{receipt.notes}</p>
        </div>
      )}

      {receipt.documents && receipt.documents.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-500">Documents</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {receipt.documents.map((doc) => (
              <a
                key={doc.url}
                href={doc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-2 rounded-lg border border-gray-200 p-4 hover:bg-gray-50"
              >
                <DocumentIcon className="h-5 w-5 text-gray-400" />
                <span className="text-sm text-gray-900">{doc.name}</span>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
} 