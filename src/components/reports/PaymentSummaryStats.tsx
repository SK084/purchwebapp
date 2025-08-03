'use client';

interface PaymentSummaryStatsProps {
  totalAmount: number;
  totalPaid: number;
  pendingAmount: number;
  currencySymbol?: string;
}

const StatCard: React.FC<{
  title: string;
  value: string;
  valueColor?: string;
}> = ({ title, value, valueColor = 'text-gray-900' }) => (
  <div className="bg-white shadow rounded-lg p-4 sm:p-5 print:border print:border-gray-300 print:shadow-none">
    <dt className="text-sm font-medium text-gray-500 truncate">
      {title}
    </dt>
    <dd className={`mt-1 text-2xl sm:text-3xl font-semibold ${valueColor}`}>
      {value}
    </dd>
  </div>
);

export function PaymentSummaryStats({
  totalAmount,
  totalPaid,
  pendingAmount,
  currencySymbol = '₹'
}: PaymentSummaryStatsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5 mb-6 sm:mb-8 print:grid-cols-3">
      <StatCard 
        title="Total Billed Amount" 
        value={`${currencySymbol}${totalAmount.toLocaleString()}`}
      />
      <StatCard 
        title="Total Paid Amount" 
        value={`${currencySymbol}${totalPaid.toLocaleString()}`}
        valueColor="text-green-600"
      />
      <StatCard 
        title="Total Pending Amount" 
        value={`${currencySymbol}${pendingAmount.toLocaleString()}`}
        valueColor="text-red-600"
      />
    </div>
  );
} 