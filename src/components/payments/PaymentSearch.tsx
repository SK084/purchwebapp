'use client'

import { useState } from 'react'
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline'

interface PaymentSearchProps {
  onSearch: (query: string) => void
  placeholder?: string
  className?: string
}

export default function PaymentSearch({
  onSearch,
  placeholder = 'Search payments...',
  className = '',
}: PaymentSearchProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [isAdvancedSearch, setIsAdvancedSearch] = useState(false)
  const [searchField, setSearchField] = useState('all')

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const query = isAdvancedSearch ? `${searchField}:${searchQuery}` : searchQuery
    onSearch(query)
  }

  const handleClear = () => {
    setSearchQuery('')
    onSearch('')
  }

  return (
    <div className={className}>
      <form onSubmit={handleSearch} className="relative">
        <div className="flex items-center">
          <div className="relative flex-grow">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" aria-hidden="true" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="block w-full pl-10 pr-10 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              placeholder={placeholder}
            />
            {searchQuery && (
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                <button
                  type="button"
                  onClick={handleClear}
                  className="text-gray-400 hover:text-gray-500 focus:outline-none"
                >
                  <XMarkIcon className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
          <div className="ml-3">
            <button
              type="button"
              onClick={() => setIsAdvancedSearch(!isAdvancedSearch)}
              className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              Advanced
            </button>
          </div>
        </div>

        {isAdvancedSearch && (
          <div className="mt-2">
            <div className="flex items-center space-x-4">
              <label className="text-sm font-medium text-gray-700">Search in:</label>
              <select
                value={searchField}
                onChange={(e) => setSearchField(e.target.value)}
                className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
              >
                <option value="all">All Fields</option>
                <option value="poNo">PO Number</option>
                <option value="vendor">Vendor Name</option>
                <option value="reference">Reference Number</option>
                <option value="remarks">Remarks</option>
              </select>
            </div>
            <p className="mt-1 text-sm text-gray-500">
              Use advanced search to find payments by specific fields
            </p>
          </div>
        )}
      </form>
    </div>
  )
} 