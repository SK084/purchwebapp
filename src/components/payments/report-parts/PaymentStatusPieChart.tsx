'use client'

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend
} from 'recharts';

interface StatusDataPoint {
  name: string;
  value: number;
}

interface PaymentStatusPieChartProps {
  statusData: StatusDataPoint[];
}

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042"]; // Keep consistent colors

export function PaymentStatusPieChart({ statusData }: PaymentStatusPieChartProps) {
  const activeStatusData = statusData.filter(item => item.value > 0);

  if (activeStatusData.length === 0) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm h-[350px] flex items-center justify-center">
        <p className="text-gray-500">No status data for this period.</p>
      </div>
    );
  }
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-gray-700 mb-4">Payment Status Distribution</h3>
      <div className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={activeStatusData}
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
                name
              }) => {
                const RADIAN = Math.PI / 180;
                const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                const x = cx + radius * Math.cos(-midAngle * RADIAN);
                const y = cy + radius * Math.sin(-midAngle * RADIAN);
                const percentage = ((value / activeStatusData.reduce((sum, item) => sum + item.value, 0)) * 100).toFixed(0);

                return (
                  <text
                    x={x}
                    y={y}
                    fill="white"
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="text-xs font-medium"
                  >
                    {`${name} (${percentage}%)`}
                  </text>
                );
              }}
              labelLine={false}
            >
              {activeStatusData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={COLORS[index % COLORS.length]}
                  strokeWidth={activeStatusData.length > 1 ? 1 : 0} // Add border between cells if multiple
                  stroke={activeStatusData.length > 1 ? '#fff' : 'none'}
                />
              ))}
            </Pie>
            <Tooltip formatter={(value: number, name: string) => [`${value} transactions`, name]} />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
} 