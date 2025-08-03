'use client';

interface PaymentReportHeaderProps {
  selectedMonth: string;
  onMonthChange: (month: string) => void;
  reportTitle?: string;
}

export function PaymentReportHeader({
  selectedMonth,
  onMonthChange,
  reportTitle = "Payment Report"
}: PaymentReportHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between mb-6 sm:mb-8 print:hidden">
      <h2 className="text-2xl font-bold text-gray-800 mb-4 sm:mb-0">
        {reportTitle}
      </h2>
      <div className="flex items-center">
        <label htmlFor="month-selector" className="mr-2 text-sm font-medium text-gray-700">
          Select Month:
        </label>
        <input
          id="month-selector"
          type="month"
          value={selectedMonth}
          onChange={(e) => onMonthChange(e.target.value)}
          className="block w-full sm:w-auto rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
        />
      </div>
    </div>
  );
} 