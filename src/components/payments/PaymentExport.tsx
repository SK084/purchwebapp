'use client'

import { useState } from 'react'
import { format } from 'date-fns'
import { DocumentArrowDownIcon } from '@heroicons/react/24/outline'
import * as XLSX from 'xlsx'

interface Payment {
  _id: string
  purchaseOrderId: {
    poNo: string
    customPoNo?: string
  }
  vendorId: {
    name: string
  }
  amount: number
  paymentType: 'advance' | 'partial' | 'final'
  paymentDate: string
  status: 'pending' | 'partial' | 'paid'
  paymentMethod?: string
  referenceNumber?: string
}

interface PaymentExportProps {
  payments: Payment[]
}

type FilterOption = {
  field: keyof Payment | 'purchaseOrderId.poNo' | 'vendorId.name'
  operator: 'equals' | 'contains' | 'greaterThan' | 'lessThan'
  value: string
}

export default function PaymentExport({ payments }: PaymentExportProps) {
  const [exportFormat, setExportFormat] = useState<'csv' | 'excel'>('csv')
  const [dateRange, setDateRange] = useState({
    start: format(new Date().setDate(1), 'yyyy-MM-dd'),
    end: format(new Date(), 'yyyy-MM-dd')
  })
  const [filters, setFilters] = useState<FilterOption[]>([])
  const [selectedColumns, setSelectedColumns] = useState<string[]>([
    'PO Number',
    'Vendor',
    'Amount',
    'Type',
    'Status',
    'Date',
    'Method',
    'Reference'
  ])

  const availableColumns = [
    'PO Number',
    'Vendor',
    'Amount',
    'Type',
    'Status',
    'Date',
    'Method',
    'Reference'
  ]

  const handleAddFilter = () => {
    setFilters([...filters, { field: 'status', operator: 'equals', value: '' }])
  }

  const handleRemoveFilter = (index: number) => {
    setFilters(filters.filter((_, i) => i !== index))
  }

  const handleFilterChange = (index: number, field: string, value: string) => {
    const newFilters = [...filters]
    newFilters[index] = { ...newFilters[index], [field]: value }
    setFilters(newFilters)
  }

  const applyFilters = (data: Payment[]) => {
    return data.filter(payment => {
      return filters.every(filter => {
        const getValue = (obj: any, path: string) => {
          return path.split('.').reduce((o, i) => o?.[i], obj)
        }

        const fieldValue = getValue(payment, filter.field)
        const filterValue = filter.value

        switch (filter.operator) {
          case 'equals':
            return String(fieldValue).toLowerCase() === filterValue.toLowerCase()
          case 'contains':
            return String(fieldValue).toLowerCase().includes(filterValue.toLowerCase())
          case 'greaterThan':
            return Number(fieldValue) > Number(filterValue)
          case 'lessThan':
            return Number(fieldValue) < Number(filterValue)
          default:
            return true
        }
      })
    })
  }

  const handleExport = () => {
    const filteredPayments = payments
      .filter(payment => {
        const paymentDate = new Date(payment.paymentDate)
        return paymentDate >= new Date(dateRange.start) && paymentDate <= new Date(dateRange.end)
      })

    const filteredData = applyFilters(filteredPayments)

    const exportData = filteredData.map(payment => {
      const data: Record<string, any> = {
        'PO Number': payment.purchaseOrderId.customPoNo || payment.purchaseOrderId.poNo,
        'Vendor': payment.vendorId.name,
        'Amount': payment.amount,
        'Type': payment.paymentType,
        'Status': payment.status,
        'Date': format(new Date(payment.paymentDate), 'dd/MM/yyyy'),
        'Method': payment.paymentMethod || '-',
        'Reference': payment.referenceNumber || '-'
      }

      return Object.fromEntries(
        Object.entries(data).filter(([key]) => selectedColumns.includes(key))
      )
    })

    if (exportFormat === 'csv') {
      const headers = Object.keys(exportData[0]).join(',')
      const rows = exportData.map(row => Object.values(row).join(','))
      const csv = [headers, ...rows].join('\n')
      
      const blob = new Blob([csv], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `payments-${format(new Date(), 'yyyy-MM-dd')}.csv`
      a.click()
      window.URL.revokeObjectURL(url)
    } else {
      const worksheet = XLSX.utils.json_to_sheet(exportData)
      const workbook = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Payments')
      XLSX.writeFile(workbook, `payments-${format(new Date(), 'yyyy-MM-dd')}.xlsx`)
    }
  }

  return (
    <div className="bg-white shadow sm:rounded-lg">
      <div className="px-4 py-5 sm:p-6">
        <h3 className="text-lg font-medium leading-6 text-gray-900">Export Payments</h3>
        
        {/* Date Range */}
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="start-date" className="block text-sm font-medium text-gray-700">
              Start Date
            </label>
            <input
              type="date"
              id="start-date"
              value={dateRange.start}
              onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
            />
          </div>
          <div>
            <label htmlFor="end-date" className="block text-sm font-medium text-gray-700">
              End Date
            </label>
            <input
              type="date"
              id="end-date"
              value={dateRange.end}
              onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
            />
          </div>
        </div>

        {/* Column Selection */}
        <div className="mt-6">
          <label className="block text-sm font-medium text-gray-700">Select Columns</label>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {availableColumns.map(column => (
              <label key={column} className="inline-flex items-center">
                <input
                  type="checkbox"
                  checked={selectedColumns.includes(column)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedColumns([...selectedColumns, column])
                    } else {
                      setSelectedColumns(selectedColumns.filter(c => c !== column))
                    }
                  }}
                  className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="ml-2 text-sm text-gray-700">{column}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Filters */}
        <div className="mt-6">
          <div className="flex justify-between items-center">
            <label className="block text-sm font-medium text-gray-700">Filters</label>
            <button
              type="button"
              onClick={handleAddFilter}
              className="inline-flex items-center px-2.5 py-1.5 border border-transparent text-xs font-medium rounded text-indigo-700 bg-indigo-100 hover:bg-indigo-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              Add Filter
            </button>
          </div>
          <div className="mt-2 space-y-3">
            {filters.map((filter, index) => (
              <div key={index} className="flex items-center space-x-2">
                <select
                  value={filter.field}
                  onChange={(e) => handleFilterChange(index, 'field', e.target.value)}
                  className="block w-1/4 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                >
                  <option value="status">Status</option>
                  <option value="paymentType">Payment Type</option>
                  <option value="paymentMethod">Payment Method</option>
                  <option value="vendorId.name">Vendor</option>
                </select>
                <select
                  value={filter.operator}
                  onChange={(e) => handleFilterChange(index, 'operator', e.target.value)}
                  className="block w-1/4 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                >
                  <option value="equals">Equals</option>
                  <option value="contains">Contains</option>
                  <option value="greaterThan">Greater Than</option>
                  <option value="lessThan">Less Than</option>
                </select>
                <input
                  type="text"
                  value={filter.value}
                  onChange={(e) => handleFilterChange(index, 'value', e.target.value)}
                  className="block w-1/3 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                  placeholder="Value"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveFilter(index)}
                  className="inline-flex items-center p-1 border border-transparent rounded-full text-red-600 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Export Format */}
        <div className="mt-6">
          <label className="block text-sm font-medium text-gray-700">Export Format</label>
          <div className="mt-2 space-x-4">
            <label className="inline-flex items-center">
              <input
                type="radio"
                value="csv"
                checked={exportFormat === 'csv'}
                onChange={(e) => setExportFormat(e.target.value as 'csv')}
                className="h-4 w-4 border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="ml-2 text-sm text-gray-700">CSV</span>
            </label>
            <label className="inline-flex items-center">
              <input
                type="radio"
                value="excel"
                checked={exportFormat === 'excel'}
                onChange={(e) => setExportFormat(e.target.value as 'excel')}
                className="h-4 w-4 border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="ml-2 text-sm text-gray-700">Excel</span>
            </label>
          </div>
        </div>

        {/* Export Button */}
        <div className="mt-6">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            <DocumentArrowDownIcon className="-ml-1 mr-2 h-5 w-5" aria-hidden="true" />
            Export Payments
          </button>
        </div>
      </div>
    </div>
  )
} 