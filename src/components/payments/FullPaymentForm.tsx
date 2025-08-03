import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { IFullPayment } from "@/models/FullPayment";
import { PurchaseOrder } from "@/models/PurchaseOrder";
import { format } from "date-fns";
import React from "react";

// Define a simpler PurchaseOrder type
type SimplePurchaseOrder = {
  _id: string;
  poNo: string;
  vendor?: {
    name?: string;
    vendorName?: string;
  };
  amountWithGst?: number;
  totalPaid?: number;
  proformaInvoiceAmount?: number;
};

const transactionSchema = z.object({
  amount: z.number().min(0, "Amount must be positive"),
  date: z.string().min(1, "Date is required"),
  referenceNo: z.string().min(1, "Reference number is required"),
  notes: z.string().optional(),
});

const fullPaymentSchema = z.object({
  purchaseOrder: z.string().min(1, "Purchase Order is required"),
  totalAmount: z.number().min(0, "Total amount must be positive"),
  paidAmount: z.number().min(0, "Paid amount must be positive"),
  status: z.enum(["Pending", "Partial", "Completed"]),
  transactions: z.array(transactionSchema),
});

type FullPaymentFormData = z.infer<typeof fullPaymentSchema>;

interface FullPaymentFormProps {
  initialData?: Partial<IFullPayment>;
  purchaseOrders: SimplePurchaseOrder[];
  onSubmit: (data: FullPaymentFormData) => void;
  isLoading?: boolean;
}

export function FullPaymentForm({
  initialData,
  purchaseOrders,
  onSubmit,
  isLoading = false,
}: FullPaymentFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm<FullPaymentFormData>({
    resolver: zodResolver(fullPaymentSchema),
    defaultValues: {
      purchaseOrder: initialData?.purchaseOrder 
        ? initialData.purchaseOrder.toString()
        : "",
      totalAmount: initialData?.totalAmount || 0,
      paidAmount: initialData?.paidAmount || 0,
      status: initialData?.status || "Pending",
      transactions: initialData?.transactions?.map(t => ({
        ...t,
        date: new Date(t.date).toISOString().split('T')[0],
      })) || [],
    },
  });

  const selectedPO = purchaseOrders.find(
    (po) => po._id?.toString() === watch("purchaseOrder")
  );

  // Update total amount when PO is selected
  React.useEffect(() => {
    if (selectedPO) {
      setValue("totalAmount", selectedPO.amountWithGst || 0);
      setValue("paidAmount", selectedPO.totalPaid || 0);
    }
  }, [selectedPO, setValue]);

  const handleAddTransaction = () => {
    const currentTransactions = watch("transactions") || [];
    setValue("transactions", [
      ...currentTransactions,
      { 
        amount: 0, 
        date: new Date().toISOString().split('T')[0], 
        referenceNo: "", 
        notes: "" 
      },
    ]);
  };

  const handleRemoveTransaction = (index: number) => {
    const currentTransactions = watch("transactions") || [];
    setValue(
      "transactions",
      currentTransactions.filter((_, i) => i !== index)
    );
  };

  // Calculate remaining amount
  const totalAmount = watch("totalAmount") || 0;
  const paidAmount = watch("paidAmount") || 0;
  const remainingAmount = totalAmount - paidAmount;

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
                {`${po.poNo} - ${po.vendor?.name || po.vendor?.vendorName || 'Unknown Vendor'}`}
              </option>
            ))}
          </select>
          {errors.purchaseOrder && (
            <p className="text-sm text-red-500">{errors.purchaseOrder.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Total Amount</label>
          <input
            type="number"
            {...register("totalAmount", { valueAsNumber: true })}
            className="w-full rounded-md border border-gray-300 px-3 py-2"
            disabled={true}
          />
          {errors.totalAmount && (
            <p className="text-sm text-red-500">{errors.totalAmount.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Paid Amount</label>
          <input
            type="number"
            {...register("paidAmount", { valueAsNumber: true })}
            className="w-full rounded-md border border-gray-300 px-3 py-2"
            disabled={true}
          />
          {errors.paidAmount && (
            <p className="text-sm text-red-500">{errors.paidAmount.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Remaining Amount</label>
          <input
            type="number"
            value={remainingAmount}
            className="w-full rounded-md border border-gray-300 px-3 py-2 bg-gray-50"
            disabled={true}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Status</label>
          <select
            {...register("status")}
            className="w-full rounded-md border border-gray-300 px-3 py-2"
            disabled={isLoading}
          >
            <option value="Pending">Pending</option>
            <option value="Partial">Partial</option>
            <option value="Completed">Completed</option>
          </select>
          {errors.status && (
            <p className="text-sm text-red-500">{errors.status.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium">Transactions</h3>
          <button
            type="button"
            onClick={handleAddTransaction}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            disabled={isLoading}
          >
            Add Transaction
          </button>
        </div>

        <div className="space-y-4">
          {watch("transactions")?.map((_, index) => (
            <div
              key={index}
              className="grid grid-cols-1 gap-4 rounded-lg border border-gray-200 p-4 md:grid-cols-4"
            >
              <div className="space-y-2">
                <label className="text-sm font-medium">Amount</label>
                <input
                  type="number"
                  {...register(`transactions.${index}.amount` as const, {
                    valueAsNumber: true,
                  })}
                  className="w-full rounded-md border border-gray-300 px-3 py-2"
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Date</label>
                <input
                  type="date"
                  {...register(`transactions.${index}.date` as const)}
                  className="w-full rounded-md border border-gray-300 px-3 py-2"
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Reference No</label>
                <input
                  type="text"
                  {...register(`transactions.${index}.referenceNo` as const)}
                  className="w-full rounded-md border border-gray-300 px-3 py-2"
                  disabled={isLoading}
                />
              </div>

              <div className="flex items-end space-x-2">
                <button
                  type="button"
                  onClick={() => handleRemoveTransaction(index)}
                  className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                  disabled={isLoading}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end space-x-4">
        <button
          type="submit"
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          disabled={isLoading}
        >
          {isLoading ? "Saving..." : "Save Payment"}
        </button>
      </div>
    </form>
  );
} 