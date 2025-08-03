import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { IMaterialReceipt } from "@/models/MaterialReceipt";
import { IPurchaseOrder } from "@/types/purchase-order";
import { format } from "date-fns";
import { getPoNumber, getVendorNameFromVendor } from "@/utils/typeGuards";

const materialReceiptSchema = z.object({
  purchaseOrder: z.string().min(1, "Purchase Order is required"),
  expectedDeliveryDate: z.date({
    required_error: "Expected delivery date is required",
    invalid_type_error: "Invalid date format",
  }),
  actualDeliveryDate: z.date().optional(),
  quantity: z.number().min(0, "Quantity must be positive"),
  receivedQuantity: z.number().min(0, "Received quantity must be positive"),
  qualityCheck: z.object({
    passed: z.boolean().optional(),
    comments: z.string().optional(),
  }).optional(),
  notes: z.string().optional(),
});

type MaterialReceiptFormData = z.infer<typeof materialReceiptSchema>;

interface MaterialReceiptFormProps {
  initialData?: Partial<IMaterialReceipt>;
  purchaseOrders: IPurchaseOrder[];
  onSubmit: (data: MaterialReceiptFormData) => void;
  isLoading?: boolean;
}

export function MaterialReceiptForm({
  initialData,
  purchaseOrders,
  onSubmit,
  isLoading = false,
}: MaterialReceiptFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<MaterialReceiptFormData>({
    resolver: zodResolver(materialReceiptSchema),
    defaultValues: {
      purchaseOrder: initialData?.purchaseOrder?.toString() || "",
      expectedDeliveryDate: initialData?.expectedDeliveryDate
        ? new Date(initialData.expectedDeliveryDate)
        : new Date(),
      actualDeliveryDate: initialData?.actualDeliveryDate
        ? new Date(initialData.actualDeliveryDate)
        : undefined,
      quantity: initialData?.quantity || 0,
      receivedQuantity: initialData?.receivedQuantity || 0,
      qualityCheck: initialData?.qualityCheck || { passed: false, comments: "" },
      notes: initialData?.notes || "",
    },
  });

  const quantity = watch("quantity");
  const receivedQuantity = watch("receivedQuantity");

  const getReceiptStatus = () => {
    if (receivedQuantity === 0) return "Pending";
    if (receivedQuantity < quantity) return "Partial";
    return "Completed";
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-medium">Purchase Order</label>
          <select
            {...register("purchaseOrder")}
            className="w-full rounded-md border border-gray-300 px-3 py-2"
            disabled={isLoading}
          >
            <option value="">Select Purchase Order</option>
            {purchaseOrders.map((po) => (
              <option key={po._id?.toString()} value={po._id?.toString()}>
                {`${po.poNo} - ${getVendorNameFromVendor(po.vendor)}`}
              </option>
            ))}
          </select>
          {errors.purchaseOrder && (
            <p className="text-sm text-red-500">{errors.purchaseOrder.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Expected Delivery Date</label>
          <input
            type="date"
            {...register("expectedDeliveryDate", { valueAsDate: true })}
            className="w-full rounded-md border border-gray-300 px-3 py-2"
            disabled={isLoading}
          />
          {errors.expectedDeliveryDate && (
            <p className="text-sm text-red-500">
              {errors.expectedDeliveryDate.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Actual Delivery Date</label>
          <input
            type="date"
            {...register("actualDeliveryDate", { valueAsDate: true })}
            className="w-full rounded-md border border-gray-300 px-3 py-2"
            disabled={isLoading}
          />
          {errors.actualDeliveryDate && (
            <p className="text-sm text-red-500">
              {errors.actualDeliveryDate.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Total Quantity</label>
          <input
            type="number"
            {...register("quantity", { valueAsNumber: true })}
            className="w-full rounded-md border border-gray-300 px-3 py-2"
            disabled={isLoading}
          />
          {errors.quantity && (
            <p className="text-sm text-red-500">{errors.quantity.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Received Quantity</label>
          <input
            type="number"
            {...register("receivedQuantity", { valueAsNumber: true })}
            className="w-full rounded-md border border-gray-300 px-3 py-2"
            disabled={isLoading}
          />
          {errors.receivedQuantity && (
            <p className="text-sm text-red-500">
              {errors.receivedQuantity.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Status</label>
          <input
            type="text"
            value={getReceiptStatus()}
            className="w-full rounded-md border border-gray-300 bg-gray-50 px-3 py-2"
            disabled
          />
        </div>

        <div className="space-y-2 md:col-span-2">
          <label className="text-sm font-medium">Quality Check</label>
          <div className="space-y-4 rounded-md border border-gray-200 p-4">
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                {...register("qualityCheck.passed")}
                className="h-4 w-4 rounded border-gray-300"
                disabled={isLoading}
              />
              <label className="text-sm">Quality Check Passed</label>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Comments</label>
              <textarea
                {...register("qualityCheck.comments")}
                className="w-full rounded-md border border-gray-300 px-3 py-2"
                rows={3}
                disabled={isLoading}
              />
            </div>
          </div>
        </div>

        <div className="space-y-2 md:col-span-2">
          <label className="text-sm font-medium">Notes</label>
          <textarea
            {...register("notes")}
            className="w-full rounded-md border border-gray-300 px-3 py-2"
            rows={3}
            disabled={isLoading}
          />
          {errors.notes && (
            <p className="text-sm text-red-500">{errors.notes.message}</p>
          )}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          disabled={isLoading}
        >
          {isLoading ? "Saving..." : "Save Receipt"}
        </button>
      </div>
    </form>
  );
} 