'use client'

import { useState } from 'react'
import { Control, useController } from 'react-hook-form'
import Select, { MultiValue } from 'react-select'

interface MaterialCategory {
  name: string
  items: string[]
}

interface MaterialTypeOption {
  value: string
  label: string
  category: string
}

interface MaterialTypeSelectProps {
  control: Control<any>
  name: string
  placeholder?: string
  className?: string
  error?: string
}

// Material categories data
const materialCategories: MaterialCategory[] = [
  {
    name: 'Raw Materials',
    items: [
      'Metals',
      'Plastics',
      'Wood',
      'Textiles',
      'Glass',
      'Rubber',
      'Ceramics'
    ]
  },
  {
    name: 'Packaging Materials',
    items: [
      'Cardboard Boxes',
      'Plastic Containers',
      'Bags',
      'Films',
      'Tapes',
      'Labels',
      'Pallets'
    ]
  },
  {
    name: 'Industrial Equipment',
    items: [
      'Manufacturing Machinery',
      'Processing Equipment',
      'Testing Equipment',
      'Material Handling Equipment',
      'Safety Equipment',
      'Tools and Dies',
      'Measurement Instruments'
    ]
  },
  {
    name: 'Consumables',
    items: [
      'Lubricants',
      'Cleaning Supplies',
      'Office Supplies',
      'Safety Gear',
      'Maintenance Items',
      'Laboratory Supplies',
      'Disposables'
    ]
  },
  {
    name: 'Chemicals',
    items: [
      'Industrial Chemicals',
      'Cleaning Agents',
      'Solvents',
      'Adhesives',
      'Coatings',
      'Treatment Chemicals',
      'Laboratory Chemicals'
    ]
  }
]

export default function MaterialTypeSelect({
  control,
  name,
  placeholder = 'Select material types...',
  className = '',
  error
}: MaterialTypeSelectProps) {
  const [isLoading] = useState(false)

  const {
    field: { onChange, value, ref }
  } = useController({
    name,
    control,
    defaultValue: []
  })

  // Transform material categories into options
  const options = materialCategories.flatMap((category: MaterialCategory) =>
    category.items.map((item: string) => ({
      value: item,
      label: item,
      category: category.name
    }))
  )

  // Group options by category
  const groupedOptions = materialCategories.map((category: MaterialCategory) => ({
    label: category.name,
    options: category.items.map((item: string) => ({
      value: item,
      label: item,
      category: category.name
    }))
  }))

  // Convert value array to options format
  const selectedValues = Array.isArray(value)
    ? options.filter((option: MaterialTypeOption) => value.includes(option.value))
    : []

  const handleChange = (newValue: MultiValue<MaterialTypeOption>) => {
    const values = newValue.map(item => item.value)
    onChange(values)
  }

  return (
    <div className={className}>
      <Select<MaterialTypeOption, true>
        ref={ref}
        value={selectedValues}
        onChange={handleChange}
        options={groupedOptions}
        isMulti
        isLoading={isLoading}
        placeholder={placeholder}
        className="react-select-container"
        classNamePrefix="react-select"
        instanceId="material-type-select"
        noOptionsMessage={() => "No options available"}
        formatGroupLabel={data => (
          <div className="flex items-center justify-between">
            <span className="font-semibold">{data.label}</span>
            <span className="ml-2 bg-gray-100 px-2 py-1 rounded-full text-xs text-gray-600">
              {data.options.length}
            </span>
          </div>
        )}
      />
      {error && (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      )}
    </div>
  )
} 