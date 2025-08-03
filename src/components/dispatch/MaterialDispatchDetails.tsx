import { IMaterialDispatch } from "@/types/material-dispatch";
import { IPurchaseOrder } from "@/types/purchase-order";
import { format } from "date-fns";
import { getPoNumber, getVendorNameFromVendor } from "@/utils/typeGuards";

interface MaterialDispatchDetailsProps {
  dispatch: IMaterialDispatch;
}

export function MaterialDispatchDetails({ dispatch }: MaterialDispatchDetailsProps) {
  const poDetails =
    dispatch.purchaseOrder && typeof dispatch.purchaseOrder === "object" && "poNo" in dispatch.purchaseOrder
      ? dispatch.purchaseOrder as IPurchaseOrder
      : null;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Approved":
        return "bg-green-100 text-green-800";
      case "Pending":
        return "bg-yellow-100 text-yellow-800";
      case "Rejected":
        return "bg-red-100 text-red-800";
      case "Draft":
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
          <p className="text-lg">{poDetails?.poNo || "N/A"}</p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-500">Vendor</h3>
          <p className="text-lg">
            {poDetails ? getVendorNameFromVendor(poDetails.vendor) : "N/A"}
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-500">Transporter Name</h3>
          <p className="text-lg">{dispatch.transporterName}</p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-500">Docket Number</h3>
          <p className="text-lg">{dispatch.docketNo}</p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-500">Vehicle Number</h3>
          <p className="text-lg">{dispatch.vehicleNo || 'N/A'}</p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-500">Driver Name</h3>
          <p className="text-lg">{dispatch.driverName || 'N/A'}</p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-500">Driver Contact</h3>
          <p className="text-lg">{dispatch.driverContact || 'N/A'}</p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-500">Remarks</h3>
          <p className="text-lg">{dispatch.remarks || 'N/A'}</p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-500">Dispatch Date</h3>
          <p className="text-lg">
            {dispatch.dispatchDate ? format(new Date(dispatch.dispatchDate), "PPP") : 'N/A'}
          </p>
        </div>

        {dispatch.docketDocumentFilename && (
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-gray-500">Uploaded Docket</h3>
            {dispatch.docketDocumentUrl ? (
              <a 
                href={dispatch.docketDocumentUrl} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-lg text-indigo-600 hover:text-indigo-800 hover:underline"
              >
                {dispatch.docketDocumentFilename}
              </a>
            ) : (
              <p className="text-lg">{dispatch.docketDocumentFilename}</p>
            )}
          </div>
        )}

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-500">Last Updated</h3>
          <p className="text-lg">
            {dispatch.updatedAt ? format(new Date(dispatch.updatedAt), "PPpp") : 'N/A'}
          </p>
        </div>
      </div>

      {poDetails && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium">Purchase Order Details</h3>
          <div className="rounded-lg border border-gray-200 p-6">
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm font-medium text-gray-500">Materials</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {poDetails.materials && poDetails.materials.length > 0 ? (
                    <ul className="list-disc list-inside">
                      {poDetails.materials.map((material, index) => (
                        <li key={index}>
                          {material.name} ({material.quantity} {material.unit})
                        </li>
                      ))}
                    </ul>
                  ) : (
                    'N/A'
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Quantity</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {poDetails.qty} {poDetails.unit}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">
                  Delivery Date
                </dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {poDetails.deliveryDate ? format(new Date(poDetails.deliveryDate), "PPP") : 'N/A'}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Status</dt>
                <dd className="mt-1">
                  <span
                    className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${getStatusColor(
                      poDetails.status
                    )}`}
                  >
                    {poDetails.status}
                  </span>
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
} 