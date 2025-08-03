'use client'

import { FC, Dispatch, SetStateAction } from 'react'
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'

export interface PaymentFiltersProps {
  searchTerm: string
  setSearchTerm: Dispatch<SetStateAction<string>>
  searchType: 'vendor' | 'po' | 'amount'
  setSearchType: Dispatch<SetStateAction<'vendor' | 'po' | 'amount'>>
  statusFilter: 'all' | 'pending' | 'partial' | 'paid'
  setStatusFilter: Dispatch<SetStateAction<'all' | 'pending' | 'partial' | 'paid'>>
  paymentTypeFilter: 'all' | 'advance' | 'partial' | 'final'
  setPaymentTypeFilter: Dispatch<SetStateAction<'all' | 'advance' | 'partial' | 'final'>>
  className?: string
}

const PaymentFilters: FC<PaymentFiltersProps> = ({
  searchTerm,
  setSearchTerm,
  searchType,
  setSearchType,
  statusFilter,
  setStatusFilter,
  paymentTypeFilter,
  setPaymentTypeFilter,
  className = '',
}) => {
  return (
    <div className={`bg-white shadow px-4 py-5 sm:rounded-lg sm:p-6 ${className}`}>
      <div className="md:grid md:grid-cols-3 md:gap-6">
        <div className="md:col-span-1">
          <h3 className="text-lg font-medium leading-6 text-gray-900">Filters</h3>
          <p className="mt-1 text-sm text-gray-500">
            Filter payments by status, type, or search term
          </p>
        </div>
        <div className="mt-5 md:mt-0 md:col-span-2">
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:space-x-4">
              <div className="flex-1">
                <label htmlFor="search" className="block text-sm font-medium text-gray-700">
                  Search
                </label>
                <div className="mt-1">
                  <input
                    type="text"
                    name="search"
                    id="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md"
                    placeholder="Search payments..."
                  />
                </div>
              </div>
              <div className="mt-4 sm:mt-0">
                <label htmlFor="searchType" className="block text-sm font-medium text-gray-700">
                  Search By
                </label>
                <select
                  id="searchType"
                  name="searchType"
                  value={searchType}
                  onChange={(e) => setSearchType(e.target.value as 'vendor' | 'po' | 'amount')}
                  className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                >
                  <option value="vendor">Vendor</option>
                  <option value="po">PO Number</option>
                  <option value="amount">Amount</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:space-x-4">
              <div className="flex-1">
                <label htmlFor="status" className="block text-sm font-medium text-gray-700">
                  Status
                </label>
                <select
                  id="status"
                  name="status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'all' | 'pending' | 'partial' | 'paid')}
                  className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                >
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="partial">Partial</option>
                  <option value="paid">Paid</option>
                </select>
              </div>
              <div className="mt-4 sm:mt-0 flex-1">
                <label htmlFor="paymentType" className="block text-sm font-medium text-gray-700">
                  Payment Type
                </label>
                <select
                  id="paymentType"
                  name="paymentType"
                  value={paymentTypeFilter}
                  onChange={(e) => setPaymentTypeFilter(e.target.value as 'all' | 'advance' | 'partial' | 'final')}
                  className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                >
                  <option value="all">All Types</option>
                  <option value="advance">Advance</option>
                  <option value="partial">Partial</option>
                  <option value="final">Final</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PaymentFilters 