import { useState } from "react";
import { IMaterialDispatch } from "@/types/material-dispatch";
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
} from "recharts";
import { format, startOfMonth, endOfMonth, isWithinInterval } from "date-fns";
import { getPoNumber, getVendorNameFromVendor } from "@/utils/typeGuards";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import EmptyState from "@/components/common/EmptyState";
import { TruckIcon } from "@heroicons/react/24/outline";

interface MaterialDispatchReportProps {
  dispatches: IMaterialDispatch[];
  isLoading?: boolean;
  error?: string;
}

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042"];

export function MaterialDispatchReport({ 
  dispatches, 
  isLoading = false,
  error
}: MaterialDispatchReportProps) {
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

  if (!dispatches.length) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <EmptyState
          title="No dispatch data available"
          description="There are no material dispatches recorded for the selected period."
          icon={TruckIcon}
        />
      </div>
    );
  }

  // Filter dispatches for selected month
  const filteredDispatches = dispatches.filter((dispatch) => {
    const dispatchDate = new Date(dispatch.dispatchDate);
    const [year, month] = selectedMonth.split("-").map(Number);
    const start = startOfMonth(new Date(year, month - 1));
    const end = endOfMonth(new Date(year, month - 1));
    return isWithinInterval(dispatchDate, { start, end });
  });

  // Group dispatches by transporter
  const transporterData = filteredDispatches.reduce<Record<string, number>>((acc, dispatch) => {
    const transporterName = dispatch.transporterName || 'Unknown';
    if (!acc[transporterName]) {
      acc[transporterName] = 0;
    }
    acc[transporterName] += 1;
    return acc;
  }, {});

  const transporterChartData = Object.entries(transporterData)
    .map(([name, value]) => ({
      name,
      value,
    }))
    .sort((a, b) => b.value - a.value); // Sort by value in descending order

  // Prepare data for daily dispatches chart
  const dailyDispatches = filteredDispatches.reduce((acc, dispatch) => {
    const date = format(new Date(dispatch.dispatchDate), "yyyy-MM-dd");
    acc[date] = (acc[date] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const dailyDispatchData = Object.entries(dailyDispatches)
    .map(([date, count]) => ({
      date: format(new Date(date), "MMM dd"),
      count,
    }))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()); // Sort by date

  // Calculate additional statistics
  const totalDispatches = filteredDispatches.length;
  const uniqueTransporters = Object.keys(transporterData).length;
  const daysWithDispatches = Object.keys(dailyDispatches).length;
  const averageDailyDispatches = daysWithDispatches ? (totalDispatches / daysWithDispatches) : 0;
  const mostUsedTransporter = transporterChartData[0]?.name || "N/A";

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Dispatch Report</h2>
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
          <h3 className="text-lg font-medium text-gray-500">Total Dispatches</h3>
          <p className="mt-2 text-3xl font-bold">{totalDispatches}</p>
        </div>
        <div className="rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-500">Unique Transporters</h3>
          <p className="mt-2 text-3xl font-bold">{uniqueTransporters}</p>
          <p className="mt-1 text-sm text-gray-500">
            Most used: {mostUsedTransporter}
          </p>
        </div>
        <div className="rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-500">
            Average Daily Dispatches
          </h3>
          <p className="mt-2 text-3xl font-bold">
            {averageDailyDispatches.toFixed(1)}
          </p>
          <p className="mt-1 text-sm text-gray-500">
            Over {daysWithDispatches} days
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="space-y-4">
          <h3 className="text-lg font-medium">Transporter Distribution</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={transporterChartData}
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
                        {`${transporterChartData[index].name} (${value})`}
                      </text>
                    );
                  }}
                >
                  {transporterChartData.map((entry, index) => (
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
          <h3 className="text-lg font-medium">Daily Dispatches</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyDispatchData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar
                  dataKey="count"
                  name="Number of Dispatches"
                  fill="#0088FE"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-medium">Recent Dispatches</h3>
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
                  Transporter
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Docket No
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {filteredDispatches.map((dispatch) => {
                const poDetails =
                  typeof dispatch.purchaseOrder === "object" &&
                  "poNo" in dispatch.purchaseOrder
                    ? dispatch.purchaseOrder
                    : null;

                return (
                  <tr key={dispatch._id?.toString()}>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                      {format(new Date(dispatch.dispatchDate), "dd/MM/yyyy")}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                      {poDetails?.poNo || "N/A"}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                      {poDetails ? getVendorNameFromVendor(poDetails.vendor) : "N/A"}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                      {dispatch.transporterName}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                      {dispatch.docketNo}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
} 