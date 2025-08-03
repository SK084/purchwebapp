'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { PlusIcon, PencilIcon, TrashIcon, ChevronUpDownIcon } from '@heroicons/react/24/outline'
import { toast } from 'react-hot-toast'
import debounce from 'lodash/debounce'

// Common units for quick selection
const commonUnits = [
  'Nos',
  'Kg',
  'Gm',
  'Ltr',
  'Mtr',
  'Box',
  'Set',
  'Pair',
  'Pack',
  'Roll',
  'Bag',
  'Drum'
]

interface Item {
  _id: string
  itemName: string
  itemUnit: string
}

interface SearchableItemDropdownProps {
  value: string
  onChange: (value: string, unit: string) => void
  className?: string
  noValidation?: boolean
  hideDropdownIfEmpty?: boolean
  clearOnSelect?: boolean
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void
  onAddItem?: () => void
  onItemAdded?: () => void
  containerStyle?: React.CSSProperties
  dropdownStyle?: React.CSSProperties
  onFocus?: () => void
  onBlur?: () => void
}

export default function SearchableItemDropdown({
  value,
  onChange,
  className = '',
  noValidation = false,
  hideDropdownIfEmpty = false,
  clearOnSelect = false,
  onKeyDown,
  onAddItem,
  onItemAdded,
  containerStyle,
  dropdownStyle,
  onFocus,
  onBlur
}: SearchableItemDropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [items, setItems] = useState<Item[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(-1)
  const [isLoading, setIsLoading] = useState(false)
  const [isUnitDropdownOpen, setIsUnitDropdownOpen] = useState(false)
  const [quickAddUnit, setQuickAddUnit] = useState('Nos')
  const [editingItem, setEditingItem] = useState<Item | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [hoveredItemId, setHoveredItemId] = useState<string | null>(null)
  const [lastDeletedItem, setLastDeletedItem] = useState<Item | null>(null)

  // Handle search
  const searchItems = useCallback(async (query: string) => {
    setIsLoading(true)
    try {
      const response = await fetch(`/api/items?query=${encodeURIComponent(query)}`)
      if (!response.ok) throw new Error('Failed to fetch items')
      const data = await response.json()
      setItems(data)
    } catch (error) {
      console.error('Error searching items:', error)
      toast.error('Failed to search items')
    } finally {
      setIsLoading(false)
    }
  }, [])

  const debouncedSearch = useCallback(
    debounce((query: string) => {
      if (query.trim()) {
        searchItems(query)
      } else {
        setItems([])
      }
    }, 300),
    [searchItems]
  )

  // Initialize searchTerm with value and fetch item if value exists
  useEffect(() => {
    setSearchTerm(value)
    if (value) {
      searchItems(value) // Search for the initial value
    }
  }, [value, searchItems])

  useEffect(() => {
    if (isOpen) {
      debouncedSearch(searchTerm)
    }
    return () => debouncedSearch.cancel()
  }, [searchTerm, isOpen, debouncedSearch])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (onKeyDown) {
      onKeyDown(e)
    }

    // Handle escape key to close dropdown
    if (e.key === 'Escape') {
      setIsOpen(false)
      return
    }

    // Handle Alt+Down Arrow to open dropdown
    if (e.key === 'ArrowDown' && e.altKey) {
      e.preventDefault()
      setIsOpen(true)
      // Reset search results to show all items
      setSearchTerm('')
      return
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!isOpen) {
        setIsOpen(true)
      }
      setSelectedIndex(prev => Math.min((prev ?? -1) + 1, items.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex(prev => Math.max((prev ?? 0) - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (selectedIndex !== -1 && items[selectedIndex]) {
        handleSelect(items[selectedIndex])
      } else if (searchTerm.trim() && onAddItem) { // Check if there's a search term and onAddItem prop exists
        handleQuickAdd() // Use the existing quick add logic
      }
    }
  }

  const handleSelect = (item: Item) => {
    onChange(item.itemName, item.itemUnit)
    setSearchTerm(item.itemName)
    setIsOpen(false)
    setSelectedIndex(-1)
    onItemAdded?.()
  }

  const handleQuickAdd = async () => {
    if (!searchTerm.trim()) return

    try {
      setIsLoading(true)
      const response = await fetch('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemName: searchTerm.trim(),
          itemUnit: quickAddUnit
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to add item')
      }

      const newItem = await response.json()
      handleSelect(newItem)
      toast.success('Item added successfully')
    } catch (error) {
      console.error('Error adding item:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to add item')
    } finally {
      setIsLoading(false)
    }
  }

  const handleEditItem = async (item: Item, newName: string, newUnit: string) => {
    if (!newName.trim() || !newUnit.trim()) {
      toast.error('Item name and unit are required')
      return
    }

    try {
      setIsLoading(true)
      const response = await fetch(`/api/items/${item._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemName: newName.trim(),
          itemUnit: newUnit.trim()
        })
      })

      if (!response.ok) {
        const error = await response.json()
        if (response.status === 409) {
          toast.error('This item name is already in use. Please choose a different name.')
          return
        }
        throw new Error(error.error || 'Failed to update item')
      }

      const updatedItem = await response.json()
      setItems(items.map(i => i._id === updatedItem._id ? updatedItem : i))
      setEditingItem(null)
      toast.success('Item updated successfully')

      // Update the input value if this was the selected item
      if (value === item.itemName) {
        onChange(updatedItem.itemName, updatedItem.itemUnit)
        setSearchTerm(updatedItem.itemName)
      }
    } catch (error) {
      console.error('Error updating item:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to update item')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteItem = async (item: Item) => {
    if (!confirm(`Are you sure you want to delete "${item.itemName}"?`)) {
      return
    }

    try {
      setIsLoading(true)
      const response = await fetch(`/api/items/${item._id}`, {
        method: 'DELETE'
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to delete item')
      }

      // Store the deleted item for potential undo
      setLastDeletedItem(item)
      
      // Remove item from the list
      setItems(items.filter(i => i._id !== item._id))

      // If this was the selected item, clear the input
      if (value === item.itemName) {
        onChange('', '')
        setSearchTerm('')
      }

      // Show toast with undo option
      toast((t) => (
        <div className="flex items-center gap-2">
          <span>Item deleted</span>
          <button
            onClick={async () => {
              try {
                // Recreate the item
                const recreateResponse = await fetch('/api/items', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    itemName: item.itemName,
                    itemUnit: item.itemUnit,
                    _id: item._id
                  })
                })

                if (!recreateResponse.ok) {
                  throw new Error('Failed to restore item')
                }

                const restoredItem = await recreateResponse.json()
                setItems(prevItems => [...prevItems, restoredItem])
                toast.success('Item restored successfully')
                setLastDeletedItem(null)
              } catch (error) {
                console.error('Error restoring item:', error)
                toast.error('Failed to restore item')
              }
              toast.dismiss(t.id)
            }}
            className="px-2 py-1 text-sm font-medium text-blue-600 hover:text-blue-800 bg-blue-50 rounded"
          >
            Undo
          </button>
        </div>
      ), {
        duration: 5000,
        style: {
          minWidth: '200px',
        }
      })
    } catch (error) {
      console.error('Error deleting item:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to delete item')
    } finally {
      setIsLoading(false)
    }
  }

  // Click outside handler
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
        setIsUnitDropdownOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Get dropdown position centered in viewport
  const getDropdownPosition = () => {
    if (!inputRef.current) return {}
    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight
    const dropdownWidth = Math.min(500, viewportWidth * 0.4) // 40% of viewport width, max 500px
    
    return {
      position: 'fixed' as const,
      top: '50%',
      right: '2rem', // 2rem from the right edge
      transform: 'translateY(-50%)',
      width: dropdownWidth,
      maxHeight: '80vh',
      backgroundColor: 'white',
      boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)' // Deeper shadow for emphasis
    }
  }

  return (
    <div className="relative w-full" style={containerStyle}>
      <input
        ref={inputRef}
        type="text"
        value={value} // Always display the value prop
        onChange={(e) => {
          const newValue = e.target.value;
          setSearchTerm(newValue) // Update searchTerm for internal search logic
          setIsOpen(newValue.trim().length > 0) // Open dropdown if there's a search term
          onChange(newValue, quickAddUnit) // Always update parent's value
        }}
        onFocus={() => {
          setIsOpen(true) // Open dropdown on focus
          onFocus?.()
        }}
        onBlur={() => {
          // Delay to allow click events
          setTimeout(() => {
            if (!dropdownRef.current?.contains(document.activeElement)) {
              setIsOpen(false)
              onBlur?.()
            }
          }, 100)
        }}
        onKeyDown={handleKeyDown}
        className={`block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm ${className}`}
        placeholder="Search or add item... (Alt+↓ to show all items)"
      />

      {isOpen && typeof window !== 'undefined' && createPortal(
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-gray-900 bg-opacity-50 transition-opacity"
            style={{ zIndex: 999998 }}
            onClick={() => {
              setIsOpen(false)
              setEditingItem(null)
            }}
          />
          
          {/* Dropdown */}
          <div
            ref={dropdownRef}
            className="fixed rounded-lg overflow-hidden"
            style={{
              ...getDropdownPosition(),
              zIndex: 999999
            }}
          >
            <div className="bg-white rounded-lg overflow-hidden">
              {/* Search Results */}
              <div className="max-h-[70vh] overflow-y-auto">
                {isLoading ? (
                  <div className="px-6 py-4 text-sm text-gray-500">
                    Searching...
                  </div>
                ) : items.length > 0 ? (
                  <ul className="divide-y divide-gray-100">
                    {items.map((item, index) => (
                      <li
                        key={item._id}
                        onMouseEnter={() => setSelectedIndex(index)}
                        className={`
                          px-6 py-3 cursor-pointer hover:bg-blue-50 transition-colors
                          ${selectedIndex === index ? 'bg-blue-50' : ''}
                        `}
                      >
                        {editingItem?._id === item._id ? (
                          <div className="flex items-center space-x-4">
                            <div className="flex-1">
                              <input
                                type="text"
                                value={editingItem.itemName}
                                onChange={(e) => setEditingItem({ ...editingItem, itemName: e.target.value })}
                                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                                placeholder="Item name"
                                autoFocus
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault()
                                    handleEditItem(item, editingItem.itemName, editingItem.itemUnit)
                                  } else if (e.key === 'Escape') {
                                    e.preventDefault()
                                    setEditingItem(null)
                                  }
                                }}
                              />
                            </div>
                            <div className="flex-none w-24">
                              <input
                                type="text"
                                value={editingItem.itemUnit}
                                onChange={(e) => setEditingItem({ ...editingItem, itemUnit: e.target.value })}
                                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                                placeholder="Unit"
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault()
                                    handleEditItem(item, editingItem.itemName, editingItem.itemUnit)
                                  } else if (e.key === 'Escape') {
                                    e.preventDefault()
                                    setEditingItem(null)
                                  }
                                }}
                              />
                            </div>
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={() => handleEditItem(item, editingItem.itemName, editingItem.itemUnit)}
                                className="px-3 py-1 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                              >
                                Save
                              </button>
                              <button
                                onClick={() => setEditingItem(null)}
                                className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between group"
                               onMouseEnter={() => setHoveredItemId(item._id)}
                               onMouseLeave={() => setHoveredItemId(null)}
                          >
                            <div 
                              className={`text-sm font-medium flex-1 cursor-pointer ${
                                hoveredItemId === item._id ? 'text-blue-600' : 'text-gray-900'
                              }`}
                              onClick={() => handleSelect(item)}
                            >
                              {item.itemName}
                            </div>
                            <div className={`flex items-center space-x-1 transition-all duration-200 ${
                              hoveredItemId === item._id ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-2'
                            }`}>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setEditingItem({
                                    _id: item._id,
                                    itemName: item.itemName,
                                    itemUnit: item.itemUnit
                                  })
                                }}
                                className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                                title="Edit item"
                              >
                                <PencilIcon className="w-4 h-4" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleDeleteItem(item)
                                }}
                                className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                                title="Delete item"
                              >
                                <TrashIcon className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : searchTerm ? (
                  <div className="px-6 py-4">
                    {noValidation ? (
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-500">Press Enter to add "{searchTerm}"</span>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs text-gray-400">Unit:</span>
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() => setIsUnitDropdownOpen(!isUnitDropdownOpen)}
                              className="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                            >
                              {quickAddUnit}
                              <ChevronUpDownIcon className="w-4 h-4 ml-1" />
                            </button>
                            {isUnitDropdownOpen && createPortal(
                              <div 
                                className="fixed bg-white border border-gray-200 rounded-md shadow-xl"
                                style={{ 
                                  zIndex: 1000000,
                                  top: dropdownRef.current ? dropdownRef.current.getBoundingClientRect().bottom + window.scrollY : 0,
                                  right: dropdownRef.current ? window.innerWidth - dropdownRef.current.getBoundingClientRect().right : 0,
                                  width: '120px'
                                }}
                              >
                                <div className="py-1">
                                  {commonUnits.map(unit => (
                                    <button
                                      key={unit}
                                      type="button"
                                      onClick={() => {
                                        setQuickAddUnit(unit)
                                        setIsUnitDropdownOpen(false)
                                      }}
                                      className="block w-full px-4 py-2 text-sm text-left text-gray-700 hover:bg-gray-100"
                                    >
                                      {unit}
                                    </button>
                                  ))}
                                </div>
                              </div>,
                              document.body
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <span className="text-sm text-gray-500">No items found</span>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </>,
        document.body
      )}
    </div>
  )
} 