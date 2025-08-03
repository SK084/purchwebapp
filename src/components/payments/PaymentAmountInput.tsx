'use client'

import { useState, useEffect } from 'react'

interface PaymentAmountInputProps {
  value: number
  onChange: (value: number) => void
  maxAmount?: number
  label?: string
  error?: string
  disabled?: boolean
  className?: string
}

export default function PaymentAmountInput({
  value,
  onChange,
  maxAmount,
  label = 'Amount',
  error,
  disabled = false,
  className = '',
}: PaymentAmountInputProps) {
  const [displayValue, setDisplayValue] = useState(value.toString())

  useEffect(() => {
    setDisplayValue(value.toString())
  }, [value])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value.replace(/[^0-9.]/g, '')
    setDisplayValue(inputValue)

    const numericValue = parseFloat(inputValue) || 0
    if (maxAmount !== undefined && numericValue > maxAmount) {
      onChange(maxAmount)
    } else {
      onChange(numericValue)
    }
  }

  const handleBlur = () => {
    const numericValue = parseFloat(displayValue) || 0
    if (maxAmount !== undefined && numericValue > maxAmount) {
      setDisplayValue(maxAmount.toString())
      onChange(maxAmount)
    } else {
      setDisplayValue(numericValue.toString())
      onChange(numericValue)
    }
  }

  return (
    <div className={className}>
      <label htmlFor="amount" className="block text-sm font-medium text-gray-700">
        {label}
      </label>
      <div className="mt-1 relative rounded-md shadow-sm">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <span className="text-gray-500 sm:text-sm">₹</span>
        </div>
        <input
          type="text"
          name="amount"
          id="amount"
          value={displayValue}
          onChange={handleChange}
          onBlur={handleBlur}
          disabled={disabled}
          className={`block w-full pl-7 pr-12 sm:text-sm rounded-md ${
            error
              ? 'border-red-300 text-red-900 placeholder-red-300 focus:ring-red-500 focus:border-red-500'
              : 'border-gray-300 focus:ring-indigo-500 focus:border-indigo-500'
          } ${disabled ? 'bg-gray-50' : ''}`}
          placeholder="0.00"
        />
        <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
          <span className="text-gray-500 sm:text-sm">INR</span>
        </div>
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {maxAmount !== undefined && (
        <p className="mt-2 text-sm text-gray-500">
          Maximum amount: ₹{maxAmount.toLocaleString()}
        </p>
      )}
    </div>
  )
} 