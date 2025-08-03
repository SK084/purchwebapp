import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

export interface DailyPaymentsBarChartProps {
  data: Array<{
    date: string
    amount: number
  }>
}

export function DailyPaymentsBarChart({ data }: DailyPaymentsBarChartProps) {
  return (
    <div className="bg-white rounded-lg p-4 shadow-sm">
      <h3 className="text-lg font-medium text-gray-900 mb-4">Daily Payment Trends</h3>
      <div className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 12 }}
              tickFormatter={(value) => `Day ${value}`}
            />
            <YAxis
              tick={{ fontSize: 12 }}
              tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}k`}
            />
            <Tooltip
              formatter={(value: number) => [
                `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`,
                'Amount'
              ]}
              labelFormatter={(label) => `Day ${label}`}
            />
            <Bar
              dataKey="amount"
              fill="#6366F1"
              radius={[4, 4, 0, 0]}
              maxBarSize={50}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
} 