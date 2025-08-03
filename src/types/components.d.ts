declare module '@/components/payments/PaymentStatusPieChart' {
  export interface PaymentStatusPieChartProps {
    data: Array<{
      name: string
      value: number
    }>
  }
  export function PaymentStatusPieChart(props: PaymentStatusPieChartProps): JSX.Element
}

declare module '@/components/payments/DailyPaymentsBarChart' {
  export interface DailyPaymentsBarChartProps {
    data: Array<{
      date: string
      amount: number
    }>
  }
  export function DailyPaymentsBarChart(props: DailyPaymentsBarChartProps): JSX.Element
}

declare module '@/components/payments/PaymentSummaryStats' {
  export interface PaymentSummaryStatsProps {
    totalAmount: number
    totalPaid: number
    pendingAmount: number
  }
  export function PaymentSummaryStats(props: PaymentSummaryStatsProps): JSX.Element
}

declare module '@/components/payments/RecentTransactionsTable' {
  import { IFullPayment } from '@/models/FullPayment'
  export interface RecentTransactionsTableProps {
    payments: IFullPayment[]
  }
  export function RecentTransactionsTable(props: RecentTransactionsTableProps): JSX.Element
} 