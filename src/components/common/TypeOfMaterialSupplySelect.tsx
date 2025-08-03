'use client'

import { useState, useEffect } from 'react'
import { Control, useController } from 'react-hook-form'
import Select, { MultiValue, components, MenuProps, GroupBase, GroupProps } from 'react-select'
import { toast } from 'react-hot-toast'
import React from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PlusIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline'
import {
  Select as UISelect,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface MaterialType {
  _id: string
  category: string
  items: string[]
}

interface MaterialTypeOption {
  value: string
  label: string
  category: string
  isCustom?: boolean
}

interface TypeOfMaterialSupplySelectProps {
  control: Control<any>
  name: string
  placeholder?: string
  className?: string
  error?: string
}

// Custom Group component
const Group = (props: GroupProps<MaterialTypeOption, true>) => {
  const childrenArray = Array.isArray(props.children) ? props.children : []
  return (
    <div className="react-select__group">
      <div className="react-select__group-heading">
        <span>{props.label}</span>
        <span className="ml-2 bg-gray-200 px-2 py-1 rounded-full text-xs text-gray-600">
          {childrenArray.length}
        </span>
      </div>
      <div>{props.children}</div>
    </div>
  )
}

// Custom styles for the select component
const customStyles = {
  control: (base: any) => ({
    ...base,
    minWidth: '100%',
    position: 'relative',
    zIndex: 2,
    backgroundColor: 'white',
  }),
  menuPortal: (base: any) => ({
    ...base,
    zIndex: 999999,
    pointerEvents: 'auto',
    position: 'fixed',
  }),
  menu: (base: any) => ({
    ...base,
    position: 'absolute',
    width: '100%',
    backgroundColor: 'white',
    zIndex: 999999,
  }),
  menuList: (base: any) => ({
    ...base,
    backgroundColor: 'white',
    position: 'relative',
    zIndex: 999999,
  }),
  group: (base: any) => ({
    ...base,
    padding: 0,
  }),
  option: (base: any) => ({
    ...base,
    backgroundColor: 'white',
    position: 'relative',
    zIndex: 999999,
  }),
  container: (base: any) => ({
    ...base,
    position: 'relative',
    zIndex: 999999,
  }),
  valueContainer: (base: any) => ({
    ...base,
    position: 'relative',
    zIndex: 2,
    backgroundColor: 'white',
  }),
}

export default function TypeOfMaterialSupplySelect({
  control,
  name,
  placeholder = 'Select material types...',
  className = '',
  error
}: TypeOfMaterialSupplySelectProps) {
  const [isLoading, setIsLoading] = useState(true)
  const [materialTypes, setMaterialTypes] = useState<MaterialType[]>([])
  const [customMaterials, setCustomMaterials] = useState<MaterialTypeOption[]>([])
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [newMaterial, setNewMaterial] = useState({ name: '', category: '' })
  const [editingMaterial, setEditingMaterial] = useState<MaterialTypeOption | null>(null)
  const [isNewCategory, setIsNewCategory] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')

  const {
    field: { onChange, value, ref }
  } = useController({
    name,
    control,
    defaultValue: []
  })

  useEffect(() => {
    const fetchMaterialTypes = async () => {
      try {
        const response = await fetch('/api/material-types')
        if (!response.ok) throw new Error('Failed to fetch material types')
        const data = await response.json()
        setMaterialTypes(data)
      } catch (error) {
        console.error('Error fetching material types:', error)
        toast.error('Failed to load material types')
      } finally {
        setIsLoading(false)
      }
    }

    fetchMaterialTypes()
  }, [])

  // Transform material types into options
  const options = materialTypes.flatMap((category: MaterialType) =>
    category.items.map((item: string) => ({
      value: item,
      label: item,
      category: category.category
    }))
  )

  // Group options by category
  const groupedOptions = [
    ...materialTypes.map((category: MaterialType) => ({
      label: category.category,
      options: category.items.map((item: string) => ({
        value: item,
        label: item,
        category: category.category
      }))
    })),
    {
      label: 'Custom Materials',
      options: customMaterials
    }
  ]

  // All options combined for lookup
  const allOptions = [...options, ...customMaterials]

  // Convert value array to options format
  const selectedValues = Array.isArray(value)
    ? value.map(val => allOptions.find(opt => opt.value === val))
        .filter((opt): opt is MaterialTypeOption => opt !== undefined)
    : []

  const handleChange = (newValue: MultiValue<MaterialTypeOption>) => {
    const values = newValue ? newValue.map(item => item.value) : []
      onChange(values)
  }

  // Get unique categories from material types
  const existingCategories = Array.from(new Set(materialTypes.map(type => type.category)))

  const handleAddMaterial = () => {
    if (!newMaterial.name || (!newMaterial.category && !newCategoryName)) {
      toast.error('Please fill in all fields')
      return
    }

    const finalCategory = isNewCategory ? newCategoryName : newMaterial.category

    const materialExists = allOptions.some(
      option => option.value.toLowerCase() === newMaterial.name.toLowerCase()
    )

    if (materialExists) {
      toast.error('This material type already exists')
      return
    }

    const material: MaterialTypeOption = {
      value: newMaterial.name,
      label: newMaterial.name,
      category: finalCategory,
      isCustom: true
    }

    setCustomMaterials(prev => [...prev, material])
    setNewMaterial({ name: '', category: '' })
    setNewCategoryName('')
    setIsNewCategory(false)
    setIsAddDialogOpen(false)
    toast.success('Material type added successfully')
  }

  const handleEditMaterial = () => {
    if (!editingMaterial || !editingMaterial.value || (!editingMaterial.category && !newCategoryName)) {
      toast.error('Please fill in all fields')
      return
    }

    const finalCategory = isNewCategory ? newCategoryName : editingMaterial.category

    setCustomMaterials(prev =>
      prev.map(material =>
        material.value === editingMaterial.value
          ? { ...editingMaterial, label: editingMaterial.value, category: finalCategory }
          : material
      )
    )
    setEditingMaterial(null)
    setNewCategoryName('')
    setIsNewCategory(false)
    setIsEditDialogOpen(false)
    toast.success('Material type updated successfully')
  }

  const handleDeleteMaterial = (material: MaterialTypeOption) => {
    setCustomMaterials(prev => prev.filter(m => m.value !== material.value))
    // Remove from selected values if present
    if (selectedValues.some(v => v.value === material.value)) {
      const newSelected = selectedValues.filter(v => v.value !== material.value)
      handleChange(newSelected)
    }
    toast.success('Material type deleted successfully')
  }

  // Custom Menu component to add the "Add New" button
  const Menu = (props: any) => {
    return (
      <components.Menu {...props}>
        <div className="p-2">
          <Button
            onClick={() => setIsAddDialogOpen(true)}
            className="w-full mb-2 bg-green-50 text-green-600 hover:bg-green-100 border border-green-200"
            variant="ghost"
          >
            <PlusIcon className="w-4 h-4 mr-2" />
            Add Custom Material Type
          </Button>
        </div>
        {props.children}
      </components.Menu>
    )
  }

  // Custom Option component to add edit/delete buttons for custom materials
  const Option = (props: any) => {
    const { data } = props
    return (
      <components.Option {...props}>
        <div className="flex items-center justify-between">
          <span>{data.label}</span>
          {data.isCustom && (
            <div className="flex items-center space-x-2">
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setEditingMaterial(data)
                  setIsEditDialogOpen(true)
                }}
                className="p-1 text-blue-600 hover:text-blue-700"
              >
                <PencilIcon className="w-4 h-4" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  handleDeleteMaterial(data)
                }}
                className="p-1 text-red-600 hover:text-red-700"
              >
                <TrashIcon className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </components.Option>
    )
  }

  return (
    <div className={`w-full ${className} relative`} style={{ zIndex: 999999 }}>
      <Select<MaterialTypeOption, true>
        ref={ref}
        value={selectedValues}
        onChange={handleChange}
        options={groupedOptions}
        isMulti={true}
        isLoading={isLoading}
        placeholder={placeholder}
        className="react-select-container w-full"
        classNamePrefix="react-select"
        instanceId="material-type-select"
        components={{ Group, Menu, Option }}
        styles={customStyles}
        closeMenuOnSelect={false}
        hideSelectedOptions={false}
        noOptionsMessage={() => "No options available"}
        menuPortalTarget={typeof document !== 'undefined' ? document.body : null}
        menuPosition="fixed"
        menuPlacement="auto"
        menuShouldScrollIntoView={false}
        menuShouldBlockScroll={false}
      />
      {error && (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      )}

      {/* Add Material Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Custom Material Type</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Material Name</Label>
              <Input
                value={newMaterial.name}
                onChange={(e) => setNewMaterial(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Enter material type name"
              />
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <div className="space-y-4">
                {!isNewCategory ? (
                  <UISelect
                    value={newMaterial.category}
                    onValueChange={(value) => setNewMaterial(prev => ({ ...prev, category: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {existingCategories.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </UISelect>
                ) : (
                  <Input
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="Enter new category name"
                  />
                )}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsNewCategory(!isNewCategory)
                    setNewMaterial(prev => ({ ...prev, category: '' }))
                    setNewCategoryName('')
                  }}
                >
                  {isNewCategory ? 'Select Existing Category' : 'Create New Category'}
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setIsAddDialogOpen(false)
              setIsNewCategory(false)
              setNewMaterial({ name: '', category: '' })
              setNewCategoryName('')
            }}>
              Cancel
            </Button>
            <Button onClick={handleAddMaterial}>
              Add Material Type
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Material Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Custom Material Type</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Material Name</Label>
              <Input
                value={editingMaterial?.value || ''}
                onChange={(e) => setEditingMaterial(prev => prev ? { ...prev, value: e.target.value, label: e.target.value } : null)}
                placeholder="Enter material type name"
              />
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <div className="space-y-4">
                {!isNewCategory ? (
                  <UISelect
                    value={editingMaterial?.category || ''}
                    onValueChange={(value) => setEditingMaterial(prev => prev ? { ...prev, category: value } : null)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {existingCategories.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </UISelect>
                ) : (
                  <Input
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="Enter new category name"
                  />
                )}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsNewCategory(!isNewCategory)
                    setEditingMaterial(prev => prev ? { ...prev, category: '' } : null)
                    setNewCategoryName('')
                  }}
                >
                  {isNewCategory ? 'Select Existing Category' : 'Create New Category'}
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setIsEditDialogOpen(false)
              setIsNewCategory(false)
              setEditingMaterial(null)
              setNewCategoryName('')
            }}>
              Cancel
            </Button>
            <Button onClick={handleEditMaterial}>
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
