import { useState } from "react";
import { IMaterialReceipt } from "@/models/MaterialReceipt";
import { IPurchaseOrder } from "@/types/purchase-order";
import { ISupplier } from "@/models/Supplier";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from "recharts";
import { format, startOfMonth, endOfMonth, isWithinInterval } from "date-fns";
import { getPoNumber, getVendorNameFromVendor, getPaymentStatus } from "@/utils/typeGuards";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import EmptyState from "@/components/common/EmptyState";
import { DocumentTextIcon } from "@heroicons/react/24/outline";

interface PopulatedPurchaseOrder extends Omit<IPurchaseOrder, 'vendor'> {
  vendor: ISupplier;
  _id: string;
}

interface PopulatedMaterialReceipt extends Omit<IMaterialReceipt, 'purchaseOrder'> {
  purchaseOrder: PopulatedPurchaseOrder;
  _id: string;
}

interface MaterialReceiptReportProps {
  receipts: PopulatedMaterialReceipt[];
  isLoading?: boolean;
  error?: string;
}

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042"];

export function MaterialReceiptReport({
  receipts,
  isLoading = false,
  error,
}: MaterialReceiptReportProps) {
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return format(now, "yyyy-MM");
  });

  if (isLoading) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-lg font-medium text-gray-900">Error Loading Report</h3>
          <p className="mt-1 text-sm text-gray-500">{error}</p>
        </div>
      </div>
    );
  }

  if (!receipts.length) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <EmptyState
          title="No receipt data available"
          description="There are no material receipts recorded for the selected period."
          icon={DocumentTextIcon}
        />
      </div>
    );
  }

  // Filter receipts for selected month
  const filteredReceipts = receipts.filter((receipt) => {
    const receiptDate = new Date(receipt.expectedDeliveryDate);
    const [year, month] = selectedMonth.split("-").map(Number);
    const start = startOfMonth(new Date(year, month - 1));
    const end = endOfMonth(new Date(year, month - 1));
    return isWithinInterval(receiptDate, { start, end });
  });

  // Calculate statistics
  const totalReceipts = filteredReceipts.length;
  const completedReceipts = filteredReceipts.filter(
    (r) => r.status === "Completed"
  ).length;
  const partialReceipts = filteredReceipts.filter(
    (r) => r.status === "Partial"
  ).length;
  const pendingReceipts = filteredReceipts.filter(
    (r) => r.status === "Pending"
  ).length;

  const totalQuantity = filteredReceipts.reduce((sum, r) => sum + r.quantity, 0);
  const receivedQuantity = filteredReceipts.reduce(
    (sum, r) => sum + r.receivedQuantity,
    0
  );

  // Prepare data for status distribution chart
  const statusData = [
    { name: "Completed", value: completedReceipts },
    { name: "Partial", value: partialReceipts },
    { name: "Pending", value: pendingReceipts },
  ];

  // Prepare data for daily receipts chart
  const dailyReceipts = filteredReceipts.reduce((acc, receipt) => {
    const date = format(new Date(receipt.expectedDeliveryDate), "yyyy-MM-dd");
    acc[date] = (acc[date] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const dailyReceiptData = Object.entries(dailyReceipts)
    .map(([date, count]) => ({
      date: format(new Date(date), "MMM dd"),
      count,
    }))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  // Prepare data for quality check chart
  const qualityData = filteredReceipts.reduce(
    (acc, receipt) => {
      if (!receipt.qualityCheck) {
        acc.pending++;
      } else if (receipt.qualityCheck.passed) {
        acc.passed++;
      } else {
        acc.failed++;
      }
      return acc;
    },
    { passed: 0, failed: 0, pending: 0 }
  );

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Receipt Report</h2>
        <div className="flex items-center gap-4">
          <label htmlFor="month-select" className="text-sm font-medium text-gray-700">
            Select Month
          </label>
          <input
            id="month-select"
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="rounded-md border border-gray-300 px-3 py-2"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-500">Total Receipts</h3>
          <p className="mt-2 text-3xl font-bold">{totalReceipts}</p>
          <div className="mt-2 text-sm text-gray-500">
            <div>Completed: {completedReceipts}</div>
            <div>Partial: {partialReceipts}</div>
            <div>Pending: {pendingReceipts}</div>
          </div>
        </div>

        <div className="rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-500">Quantity Status</h3>
          <p className="mt-2 text-3xl font-bold">
            {((receivedQuantity / totalQuantity) * 100).toFixed(1)}%
          </p>
          <p className="mt-2 text-sm text-gray-500">
            {receivedQuantity} / {totalQuantity} units received
          </p>
        </div>

        <div className="rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-500">Quality Check Status</h3>
          <p className="mt-2 text-3xl font-bold">
            {qualityData.passed} / {totalReceipts}
          </p>
          <div className="mt-2 text-sm text-gray-500">
            <div>Passed: {qualityData.passed}</div>
            <div>Failed: {qualityData.failed}</div>
            <div>Pending: {qualityData.pending}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="space-y-4">
          <h3 className="text-lg font-medium">Receipt Status Distribution</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label={({
                    cx,
                    cy,
                    midAngle,
                    innerRadius,
                    outerRadius,
                    value,
                    index,
                  }) => {
                    const RADIAN = Math.PI / 180;
                    const radius = 25 + innerRadius + (outerRadius - innerRadius);
                    const x = cx + radius * Math.cos(-midAngle * RADIAN);
                    const y = cy + radius * Math.sin(-midAngle * RADIAN);

                    return (
                      <text
                        x={x}
                        y={y}
                        fill="#666"
                        textAnchor={x > cx ? "start" : "end"}
                        dominantBaseline="central"
                      >
                        {`${statusData[index].name} (${value})`}
                      </text>
                    );
                  }}
                >
                  {statusData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-medium">Daily Receipts</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyReceiptData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="count"
                  name="Number of Receipts"
                  stroke="#0088FE"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-medium">Recent Receipts</h3>
        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Date
                </th>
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
                  Payment Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {filteredReceipts.map((receipt) => (
                <tr key={receipt._id?.toString()}>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                    {format(new Date(receipt.expectedDeliveryDate), "dd/MM/yyyy")}
                  </td>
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
                      className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${
                        receipt.status === "Completed"
                          ? "bg-green-100 text-green-800"
                          : receipt.status === "Partial"
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {receipt.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                    {receipt.receivedQuantity} / {receipt.quantity}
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
} 