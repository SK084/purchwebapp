'use client'

import { useState } from 'react'
import { format } from 'date-fns'

interface DateRangePickerProps {
  startDate: Date
  endDate: Date
  onDateRangeChange: (range: { startDate: Date; endDate: Date }) => void
}

export default function DateRangePicker({
  startDate,
  endDate,
  onDateRangeChange
}: DateRangePickerProps) {
  const [localStartDate, setLocalStartDate] = useState(format(startDate, 'yyyy-MM-dd'))
  const [localEndDate, setLocalEndDate] = useState(format(endDate, 'yyyy-MM-dd'))

  const handleStartDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newStartDate = new Date(e.target.value)
    setLocalStartDate(e.target.value)
    onDateRangeChange({ startDate: newStartDate, endDate })
  }

  const handleEndDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newEndDate = new Date(e.target.value)
    setLocalEndDate(e.target.value)
    onDateRangeChange({ startDate, endDate: newEndDate })
  }

  return (
    <div className="flex flex-col sm:flex-row gap-4">
      <div className="flex-1">
        <label htmlFor="start-date" className="block text-sm font-medium text-gray-700">
          Start Date
        </label>
        <input
          type="date"
          id="start-date"
          value={localStartDate}
          onChange={handleStartDateChange}
          max={localEndDate}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
        />
      </div>
      <div className="flex-1">
        <label htmlFor="end-date" className="block text-sm font-medium text-gray-700">
          End Date
        </label>
        <input
          type="date"
          id="end-date"
          value={localEndDate}
          onChange={handleEndDateChange}
          min={localStartDate}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
        />
      </div>
    </div>
  )
} 