'use client';

import { useState, useMemo } from 'react';
import { IFullPayment } from "@/models/FullPayment";
import { format, startOfMonth, endOfMonth, isWithinInterval } from "date-fns";

// Import sub-components
import { PaymentReportHeader } from '@/components/payments/PaymentReportHeader';
import { PaymentSummaryStats } from '@/components/payments/PaymentSummaryStats';
import { PaymentStatusPieChart } from '@/components/payments/PaymentStatusPieChart';
import { DailyPaymentsBarChart } from '@/components/payments/DailyPaymentsBarChart';
import { RecentTransactionsTable } from '@/components/payments/RecentTransactionsTable';

interface FullPaymentReportProps {
  payments: IFullPayment[];
}

export function FullPaymentReport({ payments }: FullPaymentReportProps) {
  const [selectedMonth, setSelectedMonth] = useState(() => {
    return format(new Date(), "yyyy-MM");
  });

  const filteredPayments = useMemo(() => {
    if (!selectedMonth) return payments; // Show all if no month selected (though UI enforces selection)
    return payments.filter((payment) => {
      const paymentDate = new Date(payment.updatedAt); // Assuming updatedAt is the relevant date for monthly filtering
      const [year, month] = selectedMonth.split("-").map(Number);
      const start = startOfMonth(new Date(year, month - 1));
      const end = endOfMonth(new Date(year, month - 1));
      return isWithinInterval(paymentDate, { start, end });
    });
  }, [payments, selectedMonth]);

  const { totalAmount, totalPaid, pendingAmount, statusData, dailyPaymentsData } = useMemo(() => {
    const ta = filteredPayments.reduce((sum, p) => sum + (p.totalAmount || 0), 0);
    const tp = filteredPayments.reduce((sum, p) => sum + (p.paidAmount || 0), 0);
    const pa = ta - tp;

    const sd = ["Completed", "Partial", "Pending"].map((status) => ({
      name: status,
      value: filteredPayments.filter((p) => p.status === status).length,
    }));

    const dailyP = filteredPayments.reduce((acc, payment) => {
      const date = format(new Date(payment.updatedAt), "yyyy-MM-dd");
      acc[date] = (acc[date] || 0) + (payment.paidAmount || 0);
      return acc;
    }, {} as Record<string, number>);

    const dpd = Object.entries(dailyP)
      .map(([date, amount]) => ({
        date: format(new Date(date), "dd"), // Just day for compactness in chart
        amount,
      }))
      .sort((a, b) => a.date.localeCompare(b.date)); // Sort by day

    return {
      totalAmount: ta,
      totalPaid: tp,
      pendingAmount: pa,
      statusData: sd,
      dailyPaymentsData: dpd,
    };
  }, [filteredPayments]);

  return (
    <div className="space-y-6 print:space-y-4">
      <PaymentReportHeader 
        selectedMonth={selectedMonth} 
        onMonthChange={setSelectedMonth} 
      />

      <PaymentSummaryStats 
        totalAmount={totalAmount}
        totalPaid={totalPaid}
        pendingAmount={pendingAmount}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print:grid-cols-2 print:gap-4">
        <PaymentStatusPieChart data={statusData} />
        <DailyPaymentsBarChart data={dailyPaymentsData} />
      </div>

      <RecentTransactionsTable payments={filteredPayments} />
      
      {/* Basic print styles (some already in components) */}
      <style jsx global>{`
        @media print {
          body {
            -webkit-print-color-adjust: exact; /* For Chrome, Edge, Safari */
            print-color-adjust: exact; /* Standard */
          }
          .print\:hidden {
            display: none !important;
          }
          /* Add any other global print overrides if needed */
        }
      `}</style>
    </div>
  );
} 