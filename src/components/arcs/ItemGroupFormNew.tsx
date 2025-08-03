'use client'

import { useState, useCallback, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter
} from '@/components/ui/dialog'
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem
} from '@/components/ui/command'
import { PlusIcon, XMarkIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { ChevronDownIcon, ChevronUpIcon } from '@heroicons/react/20/solid'
import { ItemGroupFormState, SupplierFormState, ItemFormState } from '@/types/arc'
import { IItem } from '@/models/Item'
import TypeOfMaterialSupplySelect from '../common/TypeOfMaterialSupplySelect'
import BrandSelect from '../common/BrandSelect'
import { defaultSupplier, defaultItem } from './config'
import { v4 as uuidv4 } from 'uuid'
import { toast } from 'react-hot-toast'
import { AnimatePresence, motion } from "framer-motion"
import { useForm, Control, FieldPath } from 'react-hook-form'

const MotionCard = motion(Card)

// Define interface for IItem to match the expected structure
interface ExtendedItem extends Omit<IItem, '_id'> {
  _id?: string
  itemName: string
  itemUnit: string
  make?: string
  brand?: string
  rate?: number
  discount?: number
  description?: string
}

interface ItemGroupFormProps {
  groups: ItemGroupFormState[]
  onChange: (groups: ItemGroupFormState[]) => void
  disabled?: boolean
}

interface SupplierFormFields {
  typeOfMaterialSupply: string[]
  authorizedBrands: string[]
}

interface FormValues {
  suppliers: {
    [key: string]: {
      [key: string]: SupplierFormFields
    }
  }
}

type FormFields = keyof SupplierFormFields

function getDefaultArrayValue(arr: string[] | undefined): string[] {
  return Array.isArray(arr) ? arr.filter((item): item is string => typeof item === 'string') : []
}

export default function ItemGroupForm({ groups, onChange, disabled = false }: ItemGroupFormProps) {
  const { control, watch, setValue } = useForm<FormValues>({
    defaultValues: {
      suppliers: groups.reduce((acc, group, groupIndex) => ({
        ...acc,
        [groupIndex.toString()]: group.suppliers.reduce((supplierAcc, supplier, supplierIndex) => ({
          ...supplierAcc,
          [supplierIndex.toString()]: {
            typeOfMaterialSupply: getDefaultArrayValue(supplier.typeOfMaterialSupply),
            authorizedBrands: getDefaultArrayValue(supplier.authorizedBrands)
          }
        }), {})
      }), {})
    }
  })

  // Watch form values and sync with parent
  useEffect(() => {
    const subscription = watch((value, { name }) => {
      if (!name || !value?.suppliers) return

      const [, groupIndexStr, supplierIndexStr, field] = name.split('.')
      if (!groupIndexStr || !supplierIndexStr || !field) return

      const groupIndex = Number(groupIndexStr)
      const supplierIndex = Number(supplierIndexStr)
      
      if (isNaN(groupIndex) || isNaN(supplierIndex)) return
      if (!groups[groupIndex]?.suppliers[supplierIndex]) return
      if (field !== 'typeOfMaterialSupply' && field !== 'authorizedBrands') return

      const newGroups = [...groups]
      const newValue = value.suppliers[groupIndexStr]?.[supplierIndexStr]?.[field as FormFields]
      if (Array.isArray(newValue)) {
        const validValues = newValue.filter((item): item is string => typeof item === 'string')
        newGroups[groupIndex].suppliers[supplierIndex][field as FormFields] = validValues
        onChange(newGroups)
      }
    })

    return () => subscription.unsubscribe()
  }, [watch, groups, onChange])

  // Update form values when groups change
  useEffect(() => {
    const newSuppliers = groups.reduce((acc, group, groupIndex) => ({
      ...acc,
      [groupIndex.toString()]: group.suppliers.reduce((supplierAcc, supplier, supplierIndex) => ({
        ...supplierAcc,
        [supplierIndex.toString()]: {
          typeOfMaterialSupply: getDefaultArrayValue(supplier.typeOfMaterialSupply),
          authorizedBrands: getDefaultArrayValue(supplier.authorizedBrands)
        }
      }), {})
    }), {})

    setValue('suppliers', newSuppliers, { shouldValidate: true })
  }, [groups, setValue])

  // State declarations
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set(groups.map(g => g.tempId)))
  const [expandedSuppliers, setExpandedSuppliers] = useState<Set<string>>(new Set())
  const [itemGroups, setItemGroups] = useState<ItemGroupFormState[]>([])
  const [searchOpen, setSearchOpen] = useState(false)
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [newGroupName, setNewGroupName] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [suppliers, setSuppliers] = useState<SupplierFormState[]>([])
  const [supplierSearchOpen, setSupplierSearchOpen] = useState(false)
  const [supplierSearchQuery, setSupplierSearchQuery] = useState('')
  const [newSupplierName, setNewSupplierName] = useState('')
  const [newSupplierVendorName, setNewSupplierVendorName] = useState('')
  const [addSupplierDialogOpen, setAddSupplierDialogOpen] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [isSupplierSearching, setIsSupplierSearching] = useState(false)
  const [activeGroupIndex, setActiveGroupIndex] = useState<number | null>(null)
  const [items, setItems] = useState<IItem[]>([])
  const [itemSearchOpen, setItemSearchOpen] = useState(false)
  const [itemSearchQuery, setItemSearchQuery] = useState('')
  const [isItemSearching, setIsItemSearching] = useState(false)
  const [activeSupplierIndices, setActiveSupplierIndices] = useState<{ groupIndex: number, supplierIndex: number } | null>(null)
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set())
  const [editingItem, setEditingItem] = useState<{
    groupIndex: number
    supplierIndex: number
    itemIndex?: number
    item?: ItemFormState
  } | null>(null)
  const [newItemData, setNewItemData] = useState({
    name: '',
    make: '',
    unit: '',
    rate: '',
    discount: '',
    quantity: '1',
    description: ''
  })
  const [addItemDialogOpen, setAddItemDialogOpen] = useState(false)

  // API functions
  const debouncedFetchItemGroups = useCallback(
    async (query?: string) => {
      try {
        setIsSearching(true)
        const url = query 
          ? `/api/item-groups?query=${encodeURIComponent(query)}`
          : '/api/item-groups'
        
        console.log('Fetching item groups from:', url)
        
        const response = await fetch(url)
        if (!response.ok) throw new Error('Failed to fetch item groups')
        const data = await response.json()
        
        console.log('Fetched item groups:', data)
        
        // Format the data to match ItemGroupFormState
        const formattedGroups = data.map((group: any) => ({
          _id: group._id?.toString(),
          name: group.name,
          tempId: uuidv4(),
          suppliers: group.suppliers?.map((supplier: any) => ({
            _id: supplier._id?.toString(),
            name: supplier.name,
            vendorName: supplier.vendorName,
            items: supplier.items?.map((item: any) => ({
              tempId: uuidv4(),
              _id: item._id?.toString(),
              name: item.name || '',
              rate: Number(item.rate) || 0,
              discount: Number(item.discount) || 0,
              make: item.make || '',
              unit: item.unit || '',
              description: item.description,
              quantity: 1  // Add default quantity for each item
            })) || [],
            tempId: uuidv4(),
            address: supplier.address || '',
            city: supplier.city || '',
            state: supplier.state || '',
            country: supplier.country || ''
          })) || []
        }))
        
        console.log('Formatted groups:', formattedGroups)
        setItemGroups(formattedGroups)
      } catch (error) {
        console.error('Error fetching item groups:', error)
        toast.error('Failed to fetch item groups')
      } finally {
        setIsSearching(false)
      }
    },
    []
  )

  const debouncedFetchItems = useCallback(
    async (query?: string) => {
      try {
        setIsItemSearching(true)
        const url = query 
          ? `/api/items?query=${encodeURIComponent(query)}`
          : '/api/items'
        
        const response = await fetch(url)
        if (!response.ok) throw new Error('Failed to fetch items')
        const data = await response.json()
        
        setItems(data)
      } catch (error) {
        console.error('Error fetching items:', error)
        toast.error('Failed to fetch items')
        setItems([])
      } finally {
        setIsItemSearching(false)
      }
    },
    []
  )

  // Search handlers
  const handleSearch = useCallback((value: string) => {
    setSearchQuery(value)
    if (!value.trim()) {
      debouncedFetchItemGroups()
    } else {
      debouncedFetchItemGroups(value)
    }
  }, [debouncedFetchItemGroups])

  const handleItemSearch = useCallback((value: string) => {
    setItemSearchQuery(value)
    if (!value.trim()) {
      debouncedFetchItems()
    } else {
      debouncedFetchItems(value)
    }
  }, [debouncedFetchItems])

  // Group handlers
  const toggleGroup = (groupId: string) => {
    const newExpanded = new Set(expandedGroups)
    if (newExpanded.has(groupId)) {
      newExpanded.delete(groupId)
    } else {
      newExpanded.add(groupId)
    }
    setExpandedGroups(newExpanded)
  }

  const updateGroup = (index: number, name: string) => {
    const newGroups = [...groups]
    newGroups[index] = { ...newGroups[index], name }
    onChange(newGroups)
  }

  const removeGroup = (index: number) => {
    const newGroups = groups.filter((_, i) => i !== index)
    onChange(newGroups)
  }

  const handleSelectGroup = async (selectedGroup: any) => {
    try {
      console.log('handleSelectGroup called with:', selectedGroup)
      
      // Basic validation
      if (!selectedGroup?.name) {
        console.error('Invalid group data')
        return
      }

      // Check for duplicate
      const isDuplicate = groups.some(g => 
        g.name.toLowerCase() === selectedGroup.name.toLowerCase() ||
        (g._id && selectedGroup._id && g._id === selectedGroup._id)
      )
      
      if (isDuplicate) {
        toast.error('This item group is already added')
        return
      }

      // Create new group
      const newGroup = {
        tempId: uuidv4(),
        _id: selectedGroup._id?.toString(),
        name: selectedGroup.name,
        suppliers: []
      }
      
      // Update state
      const updatedGroups = [...groups, newGroup]
      onChange(updatedGroups)
      
      // Expand the new group
      setExpandedGroups(new Set([...expandedGroups, newGroup.tempId]))
      
      // Reset search
      setSearchQuery('')
      setSearchOpen(false)
      
      // Show success message
      toast.success('Item group added successfully')
    } catch (error) {
      console.error('Error selecting item group:', error)
      toast.error('Failed to add item group')
    }
  }

  const handleAddNewGroup = async () => {
    try {
      // Check if the group name already exists in the local state
      const existingGroup = groups.find(g => g.name.toLowerCase() === newGroupName.toLowerCase())
      if (existingGroup) {
        toast.error('An item group with this name is already added')
        return
      }

      const response = await fetch('/api/item-groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newGroupName })
      })

      if (!response.ok) {
        const errorData = await response.json()
        if (response.status === 409) {
          throw new Error(errorData.error || 'An item group with this name already exists')
        }
        throw new Error(errorData.error || 'Failed to create item group')
      }
      
      const newGroup = await response.json()
      setItemGroups([...itemGroups, newGroup])
      
      const newFormGroup: ItemGroupFormState = {
        tempId: uuidv4(),
        _id: newGroup._id,
        name: newGroup.name,
        suppliers: []
      }
      
      onChange([...groups, newFormGroup])
      setExpandedGroups(new Set([...expandedGroups, newFormGroup.tempId]))
      setNewGroupName('')
      setAddDialogOpen(false)
      toast.success('Item group added successfully')
    } catch (error) {
      console.error('Error creating item group:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to create item group')
    }
  }

  // Supplier handlers
  const toggleSupplier = (supplierId: string) => {
    const newExpanded = new Set(expandedSuppliers)
    if (newExpanded.has(supplierId)) {
      newExpanded.delete(supplierId)
    } else {
      newExpanded.add(supplierId)
    }
    setExpandedSuppliers(newExpanded)
  }

  const removeSupplier = (groupIndex: number, supplierIndex: number) => {
    const newGroups = [...groups]
    newGroups[groupIndex].suppliers = newGroups[groupIndex].suppliers
      .filter((_, i) => i !== supplierIndex)
    onChange(newGroups)
  }

  // Item handlers
  const removeItem = (groupIndex: number, supplierIndex: number, itemIndex: number) => {
    const newGroups = [...groups]
    newGroups[groupIndex].suppliers[supplierIndex].items = 
      newGroups[groupIndex].suppliers[supplierIndex].items.filter((_, i) => i !== itemIndex)
    onChange(newGroups)
  }

  const handleUpdateItem = useCallback(() => {
    if (!editingItem) return

    const { groupIndex, supplierIndex, itemIndex } = editingItem
    const newGroups = [...groups]
    const updatedItem: ItemFormState = {
      ...newGroups[groupIndex].suppliers[supplierIndex].items[itemIndex!],
      name: newItemData.name,
      make: newItemData.make,
      unit: newItemData.unit,
      rate: Number(newItemData.rate) || 0,
      discount: Number(newItemData.discount) || 0,
      quantity: Number(newItemData.quantity) || 1,
      description: newItemData.description
    }

    newGroups[groupIndex].suppliers[supplierIndex].items[itemIndex!] = updatedItem
    onChange(newGroups)
    setNewItemData({
      name: '',
      make: '',
      unit: '',
      rate: '',
      discount: '',
      quantity: '1',
      description: ''
    })
    setAddItemDialogOpen(false)
    setEditingItem(null)
    toast.success('Item updated successfully')
  }, [editingItem, groups, newItemData, onChange])

  const handleAddNewItem = useCallback((groupIndex: number, supplierIndex: number, itemToAdd?: ExtendedItem) => {
    const newGroups = [...groups]
    const newItem: ItemFormState = {
      tempId: uuidv4(),
      _id: itemToAdd?._id,
      name: itemToAdd?.itemName || newItemData.name,
      make: itemToAdd?.make || newItemData.make,
      brand: itemToAdd?.brand || '',
      unit: itemToAdd?.itemUnit || newItemData.unit,
      rate: itemToAdd?.rate !== undefined ? Number(itemToAdd.rate) : Number(newItemData.rate) || 0,
      discount: itemToAdd?.discount !== undefined ? Number(itemToAdd.discount) : Number(newItemData.discount) || 0,
      quantity: Number(newItemData.quantity) || 1,
      description: itemToAdd?.description || newItemData.description
    }
    
    newGroups[groupIndex].suppliers[supplierIndex].items.push(newItem)
    onChange(newGroups)
    setNewItemData({
      name: '',
      make: '',
      unit: '',
      rate: '',
      discount: '',
      quantity: '1',
      description: ''
    })
    setAddItemDialogOpen(false)
    setItemSearchOpen(false)
    setActiveSupplierIndices(null)
    toast.success('Item added successfully')
  }, [groups, newItemData, onChange])

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0, height: 0, overflow: 'hidden' },
    visible: { 
      opacity: 1, 
      height: "auto",
      transition: { duration: 0.3 }
    },
    exit: {
      opacity: 0,
      height: 0,
      transition: { duration: 0.2 }
    }
  }

  return (
    <div className="space-y-4">
      {/* Group Search and Add buttons section */}
      <div className="flex items-center gap-2">
        <Popover open={searchOpen} onOpenChange={setSearchOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={searchOpen}
              className="flex-1 justify-between"
              disabled={disabled}
            >
              <MagnifyingGlassIcon className="mr-2 h-4 w-4" />
              {searchQuery || 'Search Item Groups'}
              <ChevronDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[300px] p-0" align="start">
            <div className="p-2">
              <div className="flex items-center gap-2 mb-2">
                <MagnifyingGlassIcon className="h-4 w-4 opacity-50" />
                <input
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="Search item groups..."
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                />
              </div>
              <div className="max-h-[300px] overflow-auto">
                {isSearching ? (
                  <div className="p-4 text-center text-sm text-gray-500">Loading...</div>
                ) : itemGroups.length === 0 ? (
                  <div className="p-4 text-center text-sm text-gray-500">No item groups found</div>
                ) : (
                  <div className="space-y-1">
                    {itemGroups.map((group) => (
                      <Button
                        key={group._id || group.tempId}
                        variant="ghost"
                        className="w-full justify-start text-left font-normal hover:bg-accent hover:text-accent-foreground"
                        onClick={() => {
                          handleSelectGroup(group)
                          setSearchOpen(false)
                        }}
                      >
                        {group.name}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </PopoverContent>
        </Popover>

        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogTrigger asChild>
            <Button type="button" size="icon" disabled={disabled}>
              <PlusIcon className="h-4 w-4" />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Item Group</DialogTitle>
              <DialogDescription>
                Create a new item group by entering a unique name below.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="name">Group Name</Label>
                <Input
                  id="name"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="Enter item group name"
                />
              </div>
              <div className="flex justify-end">
                <Button
                  type="button"
                  onClick={handleAddNewGroup}
                  disabled={!newGroupName.trim()}
                >
                  Add Group
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Groups List */}
      {groups.map((group, groupIndex) => (
        <MotionCard 
          key={group.tempId}
          className="overflow-hidden"
          layout
        >
          <CardContent className="p-4">
            {/* Group Header */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex-1">
                <Input
                  placeholder="Group Name"
                  value={group.name}
                  onChange={(e) => {
                    const newGroups = [...groups]
                    newGroups[groupIndex].name = e.target.value
                    onChange(newGroups)
                  }}
                  disabled={disabled}
                  className="font-semibold"
                />
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setExpandedGroups(prev => {
                    const next = new Set(prev)
                    if (next.has(group.tempId)) {
                      next.delete(group.tempId)
                    } else {
                      next.add(group.tempId)
                    }
                    return next
                  })
                }}
              >
                {expandedGroups.has(group.tempId) ? (
                  <ChevronUpIcon className="h-5 w-5" />
                ) : (
                  <ChevronDownIcon className="h-5 w-5" />
                )}
              </Button>
            </div>

            <AnimatePresence mode="wait">
              {expandedGroups.has(group.tempId) && (
                <motion.div
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  variants={containerVariants}
                >
                  {/* Suppliers Section */}
                  {group.suppliers.map((supplier, supplierIndex) => (
                    <div key={supplier.tempId} className="mt-4 border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-4">
                        <Input
                          placeholder="Supplier Name"
                          value={supplier.name}
                          onChange={(e) => {
                            const newGroups = [...groups]
                            newGroups[groupIndex].suppliers[supplierIndex].name = e.target.value
                            onChange(newGroups)
                          }}
                          disabled={disabled}
                          className="max-w-md"
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setExpandedSuppliers(prev => {
                              const next = new Set(prev)
                              if (next.has(supplier.tempId)) {
                                next.delete(supplier.tempId)
                              } else {
                                next.add(supplier.tempId)
                              }
                              return next
                            })
                          }}
                        >
                          {expandedSuppliers.has(supplier.tempId) ? (
                            <ChevronUpIcon className="h-5 w-5" />
                          ) : (
                            <ChevronDownIcon className="h-5 w-5" />
                          )}
                        </Button>
                      </div>

                      <AnimatePresence mode="wait">
                        {expandedSuppliers.has(supplier.tempId) && (
                          <motion.div
                            initial="hidden"
                            animate="visible"
                            exit="exit"
                            variants={containerVariants}
                            className="relative"
                            style={{
                              isolation: 'isolate',
                              zIndex: 1
                            }}
                          >
                            <div className="space-y-4">
                              {/* Material Type Selection */}
                              <div className="relative" style={{ zIndex: 50 }}>
                                <Label>Material Types</Label>
                                <TypeOfMaterialSupplySelect
                                  name={`suppliers.${groupIndex.toString()}.${supplierIndex.toString()}.typeOfMaterialSupply`}
                                  placeholder="Select material types..."
                                  error={undefined}
                                  control={control}
                                />
                              </div>

                              {/* Brand Selection */}
                              <div className="relative" style={{ zIndex: 40 }}>
                                <Label>Authorized Brands</Label>
                                <BrandSelect
                                  name={`suppliers.${groupIndex.toString()}.${supplierIndex.toString()}.authorizedBrands`}
                                  placeholder="Select authorized brands..."
                                  error={undefined}
                                  control={control}
                                />
                              </div>

                              {/* Items Section */}
                              <div className="mt-4">
                                <Label className="mb-2 inline-block">Items</Label>
                                <div className="space-y-2">
                                  {supplier.items.map((item, itemIndex) => (
                                    <motion.div
                                      key={item.tempId}
                                      layout
                                      className="border rounded-lg p-3"
                                    >
                                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                        <div>
                                          <Label>Name</Label>
                                          <Input
                                            value={item.name}
                                            onChange={(e) => {
                                              const newGroups = [...groups]
                                              newGroups[groupIndex].suppliers[supplierIndex].items[itemIndex].name = e.target.value
                                              onChange(newGroups)
                                            }}
                                            disabled={disabled}
                                            placeholder="Item name"
                                          />
                                        </div>
                                        
                                        <div>
                                          <Label>Brand/Make</Label>
                                          <Input
                                            value={item.brand || ''}
                                            onChange={(e) => {
                                              const newGroups = [...groups]
                                              newGroups[groupIndex].suppliers[supplierIndex].items[itemIndex].brand = e.target.value
                                              onChange(newGroups)
                                            }}
                                            disabled={disabled}
                                            placeholder="Brand/Make"
                                          />
                                        </div>

                                        <div>
                                          <Label>Unit</Label>
                                          <Input
                                            value={item.unit || ''}
                                            onChange={(e) => {
                                              const newGroups = [...groups]
                                              newGroups[groupIndex].suppliers[supplierIndex].items[itemIndex].unit = e.target.value
                                              onChange(newGroups)
                                            }}
                                            disabled={disabled}
                                            placeholder="e.g., pcs, kg, m"
                                          />
                                        </div>

                                        <div>
                                          <Label>Quantity</Label>
                                          <Input
                                            type="number"
                                            value={item.quantity || 1}
                                            onChange={(e) => {
                                              const newGroups = [...groups]
                                              newGroups[groupIndex].suppliers[supplierIndex].items[itemIndex].quantity = Number(e.target.value)
                                              onChange(newGroups)
                                            }}
                                            disabled={disabled}
                                            min={1}
                                            placeholder="Quantity"
                                          />
                                        </div>

                                        <div>
                                          <Label>Rate</Label>
                                          <Input
                                            type="number"
                                            value={item.rate || 0}
                                            onChange={(e) => {
                                              const newGroups = [...groups]
                                              newGroups[groupIndex].suppliers[supplierIndex].items[itemIndex].rate = Number(e.target.value)
                                              onChange(newGroups)
                                            }}
                                            disabled={disabled}
                                            min={0}
                                            step="0.01"
                                            placeholder="Rate"
                                          />
                                        </div>

                                        <div>
                                          <Label>Discount (%)</Label>
                                          <Input
                                            type="number"
                                            value={item.discount || 0}
                                            onChange={(e) => {
                                              const newGroups = [...groups]
                                              newGroups[groupIndex].suppliers[supplierIndex].items[itemIndex].discount = Number(e.target.value)
                                              onChange(newGroups)
                                            }}
                                            disabled={disabled}
                                            min={0}
                                            max={100}
                                            step="0.01"
                                            placeholder="Discount %"
                                          />
                                        </div>

                                        <div className="col-span-2">
                                          <Label>Description</Label>
                                          <Input
                                            value={item.description || ''}
                                            onChange={(e) => {
                                              const newGroups = [...groups]
                                              newGroups[groupIndex].suppliers[supplierIndex].items[itemIndex].description = e.target.value
                                              onChange(newGroups)
                                            }}
                                            disabled={disabled}
                                            placeholder="Item description"
                                          />
                                        </div>
                                      </div>

                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="mt-2"
                                        onClick={() => {
                                          const newGroups = [...groups]
                                          newGroups[groupIndex].suppliers[supplierIndex].items.splice(itemIndex, 1)
                                          onChange(newGroups)
                                        }}
                                        disabled={disabled}
                                      >
                                        <XMarkIcon className="h-4 w-4 mr-1" />
                                        Remove
                                      </Button>
                                    </motion.div>
                                  ))}
                                  
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      const newGroups = [...groups]
                                      newGroups[groupIndex].suppliers[supplierIndex].items.push({
                                        ...defaultItem,
                                        tempId: uuidv4()
                                      })
                                      onChange(newGroups)
                                    }}
                                    disabled={disabled}
                                  >
                                    <PlusIcon className="h-4 w-4 mr-2" />
                                    Add Item
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ))}

                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4"
                    onClick={() => {
                      const newGroups = [...groups]
                      newGroups[groupIndex].suppliers.push({
                        ...defaultSupplier,
                        tempId: uuidv4()
                      })
                      onChange(newGroups)
                    }}
                    disabled={disabled}
                  >
                    <PlusIcon className="h-4 w-4 mr-2" />
                    Add Supplier
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </MotionCard>
      ))}

      <Button
        variant="outline"
        onClick={() => {
          const newGroup = {
            tempId: uuidv4(),
            name: '',
            suppliers: []
          }
          onChange([...groups, newGroup])
          setExpandedGroups(prev => new Set([...prev, newGroup.tempId]))
        }}
        disabled={disabled}
      >
        <PlusIcon className="h-4 w-4 mr-2" />
        Add Group
      </Button>
    </div>
  )
}