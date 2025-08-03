'use client';

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend
} from 'recharts';

interface StatusDataItem {
  name: string;
  value: number;
}

interface PaymentStatusPieChartProps {
  data: StatusDataItem[];
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#AF19FF']; // Added more colors

const RADIAN = Math.PI / 180;
const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, index, name, value }: any) => {
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  if (value === 0) return null; // Don't render label if value is 0

  return (
    <text x={x} y={y} fill="white" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" fontSize="12px">
      {`${name} (${(percent * 100).toFixed(0)}%)`}
    </text>
  );
};

export function PaymentStatusPieChart({ data }: PaymentStatusPieChartProps) {
  const validData = data.filter(item => item.value > 0); // Filter out series with 0 value for cleaner chart

  if (validData.length === 0) {
    return (
      <div className="bg-white shadow rounded-lg p-4 sm:p-6 h-[350px] flex items-center justify-center print:border print:border-gray-300 print:shadow-none">
        <p className="text-gray-500">No status data to display for the selected period.</p>
      </div>
    );
  }

  return (
    <div className="bg-white shadow rounded-lg p-4 sm:p-6 h-[350px] print:border print:border-gray-300 print:shadow-none">
      <h3 className="text-lg font-semibold text-gray-800 mb-4 text-center">Payment Status Distribution</h3>
      <ResponsiveContainer width="100%" height={280}> 
        <PieChart>
          <Pie
            data={validData}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={renderCustomizedLabel}
            outerRadius={100} // Adjusted for compactness
            fill="#8884d8"
            dataKey="value"
            nameKey="name"
          >
            {validData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(value: number, name: string) => [`${value} POs`, name]} />
          <Legend iconSize={10} wrapperStyle={{ fontSize: '12px'}} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
} 