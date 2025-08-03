interface PaymentSummaryStatsProps {
  totalAmount: number
  totalPaid: number
  pendingAmount: number
}

export function PaymentSummaryStats({ totalAmount, totalPaid, pendingAmount }: PaymentSummaryStatsProps) {
  const stats = [
    {
      name: 'Total Amount',
      value: totalAmount,
      color: 'text-gray-900',
      bgColor: 'bg-gray-50'
    },
    {
      name: 'Total Paid',
      value: totalPaid,
      color: 'text-green-600',
      bgColor: 'bg-green-50'
    },
    {
      name: 'Pending Amount',
      value: pendingAmount,
      color: 'text-red-600',
      bgColor: 'bg-red-50'
    }
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {stats.map((stat) => (
        <div
          key={stat.name}
          className={`${stat.bgColor} rounded-lg p-4 shadow-sm`}
        >
          <dt className="text-sm font-medium text-gray-500 truncate">{stat.name}</dt>
          <dd className={`mt-1 text-2xl font-semibold ${stat.color}`}>
            ₹{stat.value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </dd>
        </div>
      ))}
    </div>
  )
} 