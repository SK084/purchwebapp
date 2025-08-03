'use client'

import { useEffect, useState } from 'react'
import { Control, useController } from 'react-hook-form'
import Select, { SingleValue, GroupBase } from 'react-select'
import { IMaterialGroup } from '@/models/MaterialGroup'

interface MaterialGroupOption {
  value: string
  label: string
  category: string
}

interface GroupedOption {
  label: string
  options: MaterialGroupOption[]
}

interface MaterialGroupSelectProps {
  control: Control<any>
  name: string
  placeholder?: string
  className?: string
  error?: string
}

export default function MaterialGroupSelect({
  control,
  name,
  placeholder = 'Select material group...',
  className = '',
  error
}: MaterialGroupSelectProps) {
  const [materialGroups, setMaterialGroups] = useState<GroupedOption[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const {
    field: { onChange, value, ref }
  } = useController({
    name,
    control,
    defaultValue: ''
  })

  useEffect(() => {
    const fetchMaterialGroups = async () => {
      try {
        console.log('MaterialGroupSelect: Starting to fetch material groups')
        const response = await fetch('/api/material-groups', {
          headers: {
            'Accept': 'application/json',
            'Cache-Control': 'no-cache'
          },
          credentials: 'include'
        })

        console.log('MaterialGroupSelect: Response status:', response.status)
        
        if (response.status === 401) {
          throw new Error('Please log in to access material groups')
        }

        if (!response.ok) {
          const errorText = await response.text()
          console.error('MaterialGroupSelect: Error response:', errorText)
          throw new Error(`Failed to fetch material groups: ${response.status} ${errorText}`)
        }

        let data
        try {
          data = await response.json()
          console.log('MaterialGroupSelect: Raw response data:', data)
        } catch (parseError) {
          console.error('MaterialGroupSelect: JSON parse error:', parseError)
          const rawText = await response.text()
          console.error('MaterialGroupSelect: Raw response text:', rawText)
          throw new Error('Failed to parse response as JSON')
        }

        if (!Array.isArray(data)) {
          console.error('MaterialGroupSelect: Invalid response format:', data)
          throw new Error('Invalid response format: expected an array')
        }

        if (data.length === 0) {
          console.log('MaterialGroupSelect: No material groups found in response')
        }

        // Group the options by category
        const groupedOptions: Record<string, MaterialGroupOption[]> = {}
        data.forEach(group => {
          const option = {
            value: group._id || '',
            label: group.name,
            category: group.category
          }
          
          if (!groupedOptions[group.category]) {
            groupedOptions[group.category] = []
          }
          groupedOptions[group.category].push(option)
        })

        // Convert to array of GroupedOption and sort categories
        const sortedGroups = Object.entries(groupedOptions)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([category, options]) => ({
            label: category,
            options: options.sort((a, b) => a.label.localeCompare(b.label))
          }))

        console.log('MaterialGroupSelect: Final grouped options:', sortedGroups)
        setMaterialGroups(sortedGroups)
        setLoadError(null)
      } catch (error) {
        console.error('MaterialGroupSelect: Error fetching material groups:', error)
        const errorMessage = error instanceof Error ? error.message : 'Failed to load material groups'
        console.error('MaterialGroupSelect: Setting error message:', errorMessage)
        setLoadError(errorMessage)
      } finally {
        setIsLoading(false)
      }
    }

    fetchMaterialGroups()
  }, [])

  // Find the selected option
  const selectedValue = materialGroups
    .flatMap(group => group.options)
    .find(option => option.value === value)
  console.log('MaterialGroupSelect: Current value:', value)
  console.log('MaterialGroupSelect: Selected option:', selectedValue)

  return (
    <div className={className}>
      <Select<MaterialGroupOption, false, GroupBase<MaterialGroupOption>>
        ref={ref}
        value={selectedValue}
        onChange={(selected: SingleValue<MaterialGroupOption>) => {
          console.log('MaterialGroupSelect: Selection changed to:', selected)
          onChange(selected?.value || '')
        }}
        options={materialGroups}
        isLoading={isLoading}
        placeholder={placeholder}
        className="react-select-container"
        classNamePrefix="react-select"
        isDisabled={isLoading || !!loadError}
        instanceId="material-group-select"
        noOptionsMessage={() => isLoading ? "Loading..." : loadError || "No options available"}
      />
      {error && (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      )}
      {loadError && (
        <p className="mt-1 text-sm text-red-600">{loadError}</p>
      )}
    </div>
  )
} 