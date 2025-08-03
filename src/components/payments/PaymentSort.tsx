'use client'

interface PaymentSortProps {
  sortBy: string
  sortOrder: 'asc' | 'desc'
  onSortChange: (field: string, order: 'asc' | 'desc') => void
  className?: string
}

export default function PaymentSort({
  sortBy,
  sortOrder,
  onSortChange,
  className = '',
}: PaymentSortProps) {
  const handleSort = (field: string) => {
    const newOrder = field === sortBy && sortOrder === 'asc' ? 'desc' : 'asc'
    onSortChange(field, newOrder)
  }

  const getSortIcon = (field: string) => {
    if (field !== sortBy) {
      return (
        <svg
          className="ml-1 h-4 w-4 text-gray-400"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M10 3a1 1 0 01.707.293l3 3a1 1 0 01-1.414 1.414L10 5.414 7.707 7.707a1 1 0 01-1.414-1.414l3-3A1 1 0 0110 3zm-3.707 9.293a1 1 0 011.414 0L10 14.586l2.293-2.293a1 1 0 011.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z"
            clipRule="evenodd"
          />
        </svg>
      )
    }
    return sortOrder === 'asc' ? (
      <svg
        className="ml-1 h-4 w-4 text-gray-900"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 20 20"
        fill="currentColor"
      >
        <path
          fillRule="evenodd"
          d="M10 3a1 1 0 01.707.293l3 3a1 1 0 01-1.414 1.414L10 5.414 7.707 7.707a1 1 0 01-1.414-1.414l3-3A1 1 0 0110 3z"
          clipRule="evenodd"
        />
      </svg>
    ) : (
      <svg
        className="ml-1 h-4 w-4 text-gray-900"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 20 20"
        fill="currentColor"
      >
        <path
          fillRule="evenodd"
          d="M10 17a1 1 0 01-.707-.293l-3-3a1 1 0 011.414-1.414L10 14.586l2.293-2.293a1 1 0 011.414 1.414l-3 3A1 1 0 0110 17z"
          clipRule="evenodd"
        />
      </svg>
    )
  }

  return (
    <div className={`flex items-center space-x-4 ${className}`}>
      <span className="text-sm font-medium text-gray-700">Sort by:</span>
      <div className="flex space-x-4">
        <button
          type="button"
          onClick={() => handleSort('paymentDate')}
          className="inline-flex items-center text-sm text-gray-700 hover:text-gray-900"
        >
          Date
          {getSortIcon('paymentDate')}
        </button>
        <button
          type="button"
          onClick={() => handleSort('amount')}
          className="inline-flex items-center text-sm text-gray-700 hover:text-gray-900"
        >
          Amount
          {getSortIcon('amount')}
        </button>
        <button
          type="button"
          onClick={() => handleSort('status')}
          className="inline-flex items-center text-sm text-gray-700 hover:text-gray-900"
        >
          Status
          {getSortIcon('status')}
        </button>
        <button
          type="button"
          onClick={() => handleSort('paymentType')}
          className="inline-flex items-center text-sm text-gray-700 hover:text-gray-900"
        >
          Type
          {getSortIcon('paymentType')}
        </button>
      </div>
    </div>
  )
} 