'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface DailyPaymentDataItem {
  date: string; // e.g., "MMM dd"
  amount: number;
}

interface DailyPaymentsBarChartProps {
  data: DailyPaymentDataItem[];
  currencySymbol?: string;
}

export function DailyPaymentsBarChart({ data, currencySymbol = '₹' }: DailyPaymentsBarChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="bg-white shadow rounded-lg p-4 sm:p-6 h-[350px] flex items-center justify-center print:border print:border-gray-300 print:shadow-none">
        <p className="text-gray-500">No daily payment data to display for the selected period.</p>
      </div>
    );
  }
  return (
    <div className="bg-white shadow rounded-lg p-4 sm:p-6 h-[350px] print:border print:border-gray-300 print:shadow-none">
      <h3 className="text-lg font-semibold text-gray-800 mb-4 text-center">Daily Payments Trend</h3>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={data} margin={{ top: 5, right: 0, left: -20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="date" tickLine={false} fontSize={12} />
          <YAxis 
            axisLine={false} 
            tickLine={false} 
            fontSize={12}
            tickFormatter={(value) => `${currencySymbol}${value / 1000}k`}
          />
          <Tooltip 
            formatter={(value: number) => [`${currencySymbol}${value.toLocaleString()}`, "Paid Amount"]}
            labelStyle={{ fontSize: '12px' }}
            itemStyle={{ fontSize: '12px' }}
          />
          <Legend iconSize={10} wrapperStyle={{ fontSize: '12px'}} />
          <Bar dataKey="amount" name="Paid Amount" fill="#00C49F" radius={[4, 4, 0, 0]} barSize={20} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
} 