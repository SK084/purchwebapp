'use client'

import { useState } from 'react'
import { Control, useController } from 'react-hook-form'
import Select, { MultiValue, components, GroupProps } from 'react-select'
import { brandCategories } from '@/data/brandTypes'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PlusIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline'
import { toast } from 'react-hot-toast'
import {
  Select as UISelect,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface Brand {
  value: string
  label: string
  category: string
  isCustom?: boolean
}

interface BrandSelectProps {
  control: Control<any>
  name: string
  placeholder?: string
  className?: string
  error?: string
}

// Custom Group component for two-column layout
const Group = (props: GroupProps<Brand, true>) => {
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
  }),
  menu: (base: any) => ({
    ...base,
    width: '100%',
  }),
  menuList: (base: any) => ({
    ...base,
    width: '100%',
  }),
  group: (base: any) => ({
    ...base,
    padding: 0,
  }),
  option: (base: any) => ({
    ...base,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  })
}

export default function BrandSelect({
  control,
  name,
  placeholder = 'Select authorized brands...',
  className = '',
  error
}: BrandSelectProps) {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [newBrand, setNewBrand] = useState({ name: '', category: '' })
  const [editingBrand, setEditingBrand] = useState<Brand | null>(null)
  const [customBrands, setCustomBrands] = useState<Brand[]>([])
  const [isNewCategory, setIsNewCategory] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')

  const {
    field: { onChange, value, ref }
  } = useController({
    name,
    control,
    defaultValue: []
  })

  // Get unique categories from brandCategories
  const existingCategories = brandCategories.map(category => category.category)

  // Transform brand categories into options
  const groupedOptions = [
    ...brandCategories.map((category) => ({
      label: category.category,
      options: category.items.map((item) => ({
        value: item,
        label: item,
        category: category.category
      }))
    })),
    {
      label: 'Custom Brands',
      options: customBrands
    }
  ]

  // Flatten options for easier lookup
  const allOptions = [
    ...brandCategories.flatMap((category) =>
      category.items.map((item) => ({
        value: item,
        label: item,
        category: category.category
      }))
    ),
    ...customBrands
  ]

  // Convert value array to options format for controlled component
  const selectedValues = Array.isArray(value)
    ? value.map(val => allOptions.find(opt => opt.value === val))
        .filter((opt): opt is Brand => opt !== undefined)
    : []

  const handleChange = (newValue: MultiValue<Brand>) => {
    const values = newValue ? newValue.map(item => item.value) : []
    onChange(values)
  }

  const handleAddBrand = () => {
    if (!newBrand.name || (!newBrand.category && !newCategoryName)) {
      toast.error('Please fill in all fields')
      return
    }

    const finalCategory = isNewCategory ? newCategoryName : newBrand.category

    const brandExists = allOptions.some(
      option => option.value.toLowerCase() === newBrand.name.toLowerCase()
    )

    if (brandExists) {
      toast.error('This brand already exists')
      return
    }

    const brand: Brand = {
      value: newBrand.name,
      label: newBrand.name,
      category: finalCategory,
      isCustom: true
    }

    setCustomBrands(prev => [...prev, brand])
    setNewBrand({ name: '', category: '' })
    setNewCategoryName('')
    setIsNewCategory(false)
    setIsAddDialogOpen(false)
    toast.success('Brand added successfully')
  }

  const handleEditBrand = () => {
    if (!editingBrand || !editingBrand.value || (!editingBrand.category && !newCategoryName)) {
      toast.error('Please fill in all fields')
      return
    }

    const finalCategory = isNewCategory ? newCategoryName : editingBrand.category

    setCustomBrands(prev =>
      prev.map(brand =>
        brand.value === editingBrand.value
          ? { ...editingBrand, label: editingBrand.value, category: finalCategory }
          : brand
      )
    )
    setEditingBrand(null)
    setNewCategoryName('')
    setIsNewCategory(false)
    setIsEditDialogOpen(false)
    toast.success('Brand updated successfully')
  }

  const handleDeleteBrand = (brand: Brand) => {
    setCustomBrands(prev => prev.filter(b => b.value !== brand.value))
    // Remove from selected values if present
    if (selectedValues.some(v => v.value === brand.value)) {
      const newSelected = selectedValues.filter(v => v.value !== brand.value)
      handleChange(newSelected)
    }
    toast.success('Brand deleted successfully')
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
            Add Custom Brand
          </Button>
        </div>
        {props.children}
      </components.Menu>
    )
  }

  // Custom Option component to add edit/delete buttons for custom brands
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
                  setEditingBrand(data)
                  setIsEditDialogOpen(true)
                }}
                className="p-1 text-blue-600 hover:text-blue-700"
              >
                <PencilIcon className="w-4 h-4" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  handleDeleteBrand(data)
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
    <div className={`w-full ${className}`}>
      <Select<Brand, true>
        ref={ref}
        value={selectedValues}
        onChange={handleChange}
        options={groupedOptions}
        isMulti={true}
        placeholder={placeholder}
        className="react-select-container"
        classNamePrefix="react-select"
        instanceId="brand-select"
        components={{ Group, Menu, Option }}
        styles={customStyles}
        closeMenuOnSelect={false}
        hideSelectedOptions={false}
        noOptionsMessage={() => "No brands found"}
      />
      {error && (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      )}

      {/* Add Brand Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Custom Brand</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Brand Name</Label>
              <Input
                value={newBrand.name}
                onChange={(e) => setNewBrand(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Enter brand name"
              />
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <div className="space-y-4">
                {!isNewCategory ? (
                  <UISelect
                    value={newBrand.category}
                    onValueChange={(value) => setNewBrand(prev => ({ ...prev, category: value }))}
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
                    setNewBrand(prev => ({ ...prev, category: '' }))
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
              setNewBrand({ name: '', category: '' })
              setNewCategoryName('')
            }}>
              Cancel
            </Button>
            <Button onClick={handleAddBrand}>
              Add Brand
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Brand Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Custom Brand</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Brand Name</Label>
              <Input
                value={editingBrand?.value || ''}
                onChange={(e) => setEditingBrand(prev => prev ? { ...prev, value: e.target.value, label: e.target.value } : null)}
                placeholder="Enter brand name"
              />
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <div className="space-y-4">
                {!isNewCategory ? (
                  <UISelect
                    value={editingBrand?.category || ''}
                    onValueChange={(value) => setEditingBrand(prev => prev ? { ...prev, category: value } : null)}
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
                    setEditingBrand(prev => prev ? { ...prev, category: '' } : null)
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
              setEditingBrand(null)
              setNewCategoryName('')
            }}>
              Cancel
            </Button>
            <Button onClick={handleEditBrand}>
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
