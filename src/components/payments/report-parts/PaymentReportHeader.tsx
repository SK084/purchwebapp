'use client'

import { Dispatch, SetStateAction } from 'react';

interface PaymentReportHeaderProps {
  selectedMonth: string;
  setSelectedMonth: Dispatch<SetStateAction<string>>;
}

export function PaymentReportHeader({ selectedMonth, setSelectedMonth }: PaymentReportHeaderProps) {
  return (
    <div className="flex items-center justify-between mb-8">
      <h2 className="text-2xl font-bold text-gray-800">Payment Report Insights</h2> 
      <input
        type="month"
        value={selectedMonth}
        onChange={(e) => setSelectedMonth(e.target.value)}
        className="rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm px-3 py-2"
      />
    </div>
  );
} 