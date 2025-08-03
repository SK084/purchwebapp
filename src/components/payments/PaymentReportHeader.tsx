import { format } from 'date-fns'

interface PaymentReportHeaderProps {
  selectedMonth: string
  onMonthChange: (month: string) => void
}

export function PaymentReportHeader({ selectedMonth, onMonthChange }: PaymentReportHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 print:hidden">
      <h2 className="text-2xl font-bold text-gray-900">
        Payment Report - {format(new Date(selectedMonth), 'MMMM yyyy')}
      </h2>
      
      <div className="flex items-center gap-4">
        <div>
          <label htmlFor="month-select" className="sr-only">
            Select Month
          </label>
          <input
            type="month"
            id="month-select"
            value={selectedMonth}
            onChange={(e) => onMonthChange(e.target.value)}
            className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
          />
        </div>
        
        <button
          onClick={() => onMonthChange(format(new Date(), "yyyy-MM"))}
          className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        >
          Reset
        </button>
      </div>
    </div>
  )
} 