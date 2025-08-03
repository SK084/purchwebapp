import { useState, useEffect, useRef } from 'react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'

interface Option {
  value: string
  vendor: string
  poNumber: string
  amount: string
  paymentStatus: 'Paid' | 'Partial' | 'Pending'
  materialName: string
}

interface SearchableDropdownProps {
  options: Option[]
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  error?: string
}

export function SearchableDropdown({
  options,
  value,
  onChange,
  placeholder = 'Search...',
  disabled = false,
  error
}: SearchableDropdownProps) {
  useEffect(() => {
    console.log('SearchableDropdown mounted/updated:', {
      optionsCount: options.length,
      selectedValue: value,
      disabled,
      hasError: !!error,
      options: options.map(opt => ({
        value: opt.value,
        vendor: opt.vendor,
        poNumber: opt.poNumber,
        amount: opt.amount,
        paymentStatus: opt.paymentStatus
      }))
    });
  }, [options, value, disabled, error]);

  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const dropdownRef = useRef<HTMLDivElement>(null)

  const selectedOption = options.find(opt => opt.value === value)
  console.log('Selected option:', selectedOption)

  const filteredOptions = options.filter(option => {
    const searchLower = search.toLowerCase()
    const matches = 
      option.vendor.toLowerCase().includes(searchLower) ||
      option.poNumber.toLowerCase().includes(searchLower) ||
      option.materialName.toLowerCase().includes(searchLower) ||
      option.amount.toLowerCase().includes(searchLower) ||
      option.paymentStatus.toLowerCase().includes(searchLower)
    
    console.log(`Filtering option ${option.poNumber}:`, {
      searchTerm: searchLower,
      matches,
      vendor: option.vendor,
      poNumber: option.poNumber,
      materialName: option.materialName,
      amount: option.amount,
      paymentStatus: option.paymentStatus
    })
    
    return matches
  })

  console.log('Filtered dropdown options:', {
    searchTerm: search,
    totalOptions: options.length,
    filteredCount: filteredOptions.length,
    filteredOptions: filteredOptions.map(opt => ({
      value: opt.value,
      poNumber: opt.poNumber,
      paymentStatus: opt.paymentStatus
    }))
  })

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const getPaymentStatusVariant = (status: string): 'success' | 'warning' | 'error' => {
    switch (status) {
      case 'Paid':
        return 'success'
      case 'Partial':
        return 'warning'
      case 'Pending':
        return 'error'
      default:
        return 'error'
    }
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <div
        className="w-full cursor-pointer"
        onClick={() => {
          if (!disabled) {
            console.log('Toggling dropdown:', { wasOpen: isOpen })
            setIsOpen(!isOpen)
            if (!isOpen && selectedOption) {
              setSearch('');
            }
          }
        }}
      >
        <Input
          type="text"
          value={isOpen ? search : (selectedOption?.poNumber || '')}
          onChange={(e) => {
            console.log('Search input changed:', e.target.value)
            setSearch(e.target.value)
            if (!isOpen) {
              setIsOpen(true)
            }
          }}
          placeholder={placeholder}
          disabled={disabled}
          className={`w-full ${error ? 'border-red-500' : ''} ${disabled ? 'bg-gray-100' : ''}`}
          onFocus={() => {
            if (!disabled) {
            console.log('Input focused, opening dropdown')
            setIsOpen(true)
            }
          }}
          readOnly={!isOpen}
        />
      </div>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-96 overflow-auto">
          {options.length === 0 ? (
            <div className="px-3 py-2 text-sm text-gray-500 text-center">
              No purchase orders available
            </div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Vendor</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Po Details</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Amount</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Status</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Material</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredOptions.length > 0 ? (
                  filteredOptions.map((option) => (
                    <tr
                      key={option.value}
                      className={`cursor-pointer hover:bg-gray-50 ${
                        value === option.value ? 'bg-blue-50' : ''
                      }`}
                      onClick={() => {
                        console.log('Option selected:', option)
                        onChange(option.value)
                        setIsOpen(false)
                        setSearch('')
                      }}
                    >
                      <td className="px-3 py-2 text-sm text-gray-900">{option.vendor}</td>
                      <td className="px-3 py-2 text-sm text-gray-900">{option.poNumber}</td>
                      <td className="px-3 py-2 text-sm text-gray-900">{option.amount}</td>
                      <td className="px-3 py-2 text-sm">
                        <Badge variant={getPaymentStatusVariant(option.paymentStatus)}>
                          {option.paymentStatus}
                        </Badge>
                      </td>
                      <td className="px-3 py-2 text-sm text-gray-900">{option.materialName}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="px-3 py-2 text-sm text-gray-500 text-center">
                      {search ? 'No results found' : 'No purchase orders available'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      )}
      
      {error && (
        <p className="mt-1 text-sm text-red-500">{error}</p>
      )}
    </div>
  )
} 