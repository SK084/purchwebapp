'use client'

interface PaymentSummaryStatsProps {
  totalAmount: number;
  totalPaid: number;
  pendingAmount: number;
}

interface StatCardProps {
  title: string;
  amount: number;
  currency?: string;
  colorClass?: string;
}

function StatCard({ title, amount, currency = '₹', colorClass = 'text-gray-900' }: StatCardProps) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow duration-200">
      <h3 className="text-md font-medium text-gray-600 truncate">{title}</h3>
      <p className={`mt-2 text-3xl font-bold ${colorClass}`}>
        {currency}{amount.toLocaleString()}
      </p>
    </div>
  );
}

export function PaymentSummaryStats({ totalAmount, totalPaid, pendingAmount }: PaymentSummaryStatsProps) {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-3 mb-8">
      <StatCard title="Total Amount" amount={totalAmount} />
      <StatCard title="Total Paid" amount={totalPaid} colorClass="text-green-600" />
      <StatCard title="Pending Amount" amount={pendingAmount} colorClass="text-red-600" />
    </div>
  );
} 