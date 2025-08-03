'use client'

import { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { PlusIcon, XMarkIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { ChevronDownIcon, ChevronUpIcon } from '@heroicons/react/20/solid'
import { IItem } from '@/models/Item'
import { ISupplier } from '@/models/Supplier'
import { v4 as uuidv4 } from 'uuid'
import { toast } from 'react-hot-toast'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog"

interface ItemFormState {
  tempId: string
  _id?: string
  name: string
  make?: string
  brand?: string
  unit?: string
  rate?: number
  discount?: number
  quantity?: number
  description?: string
}

interface ExtendedItem {
  _id?: string
  itemName: string
  itemUnit: string
  make?: string
  brand?: string
  rate?: number
  discount?: number
  description?: string
}

interface ApiItem {
  _id?: string
  itemName: string
  itemUnit: string
  make?: string
  brand?: string
  rate?: number
  discount?: number
  description?: string
}

interface ApiSupplier extends Omit<ISupplier, 'createdAt' | 'updatedAt' | 'fullAddress' | 'contactPersons' | 'status' | 'vendorType' | 'bankDetails'> {
  items?: ExtendedItem[]
}

interface ExtendedSupplier extends ApiSupplier {
  tempId: string
}

interface ItemGroupFormProps {
  groups: ItemGroupFormState[]
  onChange: (groups: ItemGroupFormState[]) => void
  disabled?: boolean
}

interface ItemGroupFormState {
  _id?: string
  name: string
  tempId: string
  suppliers: SupplierFormState[]
}

interface SupplierFormState {
  _id?: string
  name: string
  vendorName: string
  tempId: string
  items: ItemFormState[]
  address?: string
  city?: string
  state?: string
  country?: string
  typeOfMaterialSupply?: string[]
  authorizedBrands?: string[]
}

interface NewItemData {
  name: string
  make: string
  unit: string
  rate: string
  discount: string
  quantity: string
  description: string
  brand: string
}

interface EditingItem {
  groupIndex: number
  supplierIndex: number
  itemIndex?: number
  item?: ItemFormState
}

interface SupplierIndices {
  groupIndex: number
  supplierIndex: number
}

interface ItemDialogState {
  name: string
  make: string
  unit: string
  rate: string
  discount: string
  quantity: string
  description: string
  _id?: string
  tempId?: string
}

export default function ItemGroupForm({ groups, onChange, disabled = false }: ItemGroupFormProps) {
  // State declarations
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set(groups.map(g => g.tempId)))
  const [expandedSuppliers, setExpandedSuppliers] = useState<Set<string>>(new Set())
  const [itemGroups, setItemGroups] = useState<ItemGroupFormState[]>([])
  const [searchOpen, setSearchOpen] = useState(false)
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [newGroupName, setNewGroupName] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [suppliers, setSuppliers] = useState<ExtendedSupplier[]>([])
  const [supplierSearchOpen, setSupplierSearchOpen] = useState(false)
  const [supplierSearchQuery, setSupplierSearchQuery] = useState('')
  const [newSupplierName, setNewSupplierName] = useState('')
  const [newSupplierVendorName, setNewSupplierVendorName] = useState('')
  const [addSupplierDialogOpen, setAddSupplierDialogOpen] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [isSupplierSearching, setIsSupplierSearching] = useState(false)
  const [activeGroupIndex, setActiveGroupIndex] = useState<number | null>(null)
  const [items, setItems] = useState<ApiItem[]>([])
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
    description: '',
    brand: ''
  })
  const [addItemDialogOpen, setAddItemDialogOpen] = useState(false)

  // Handler functions
  const toggleGroup = (groupId: string) => {
    const newExpanded = new Set(expandedGroups)
    if (newExpanded.has(groupId)) {
      newExpanded.delete(groupId)
    } else {
      newExpanded.add(groupId)
    }
    setExpandedGroups(newExpanded)
  }

  const toggleSupplier = (supplierId: string) => {
    const newExpanded = new Set(expandedSuppliers)
    if (newExpanded.has(supplierId)) {
      newExpanded.delete(supplierId)
    } else {
      newExpanded.add(supplierId)
    }
    setExpandedSuppliers(newExpanded)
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

  const removeSupplier = (groupIndex: number, supplierIndex: number) => {
    const newGroups = [...groups]
    newGroups[groupIndex].suppliers = newGroups[groupIndex].suppliers
      .filter((_, i) => i !== supplierIndex)
    onChange(newGroups)
  }

  const removeItem = (groupIndex: number, supplierIndex: number, itemIndex: number) => {
    const newGroups = [...groups]
    newGroups[groupIndex].suppliers[supplierIndex].items = 
      newGroups[groupIndex].suppliers[supplierIndex].items.filter((_, i) => i !== itemIndex)
    onChange(newGroups)
  }

  const handleSelectItem = useCallback((groupIndex: number, supplierIndex: number, selectedItem: ApiItem) => {
    const newGroups = [...groups]
    const newItem: ItemFormState = {
      tempId: uuidv4(),
      _id: selectedItem._id?.toString(),
      name: selectedItem.itemName,
      make: selectedItem.make || '',
      brand: selectedItem.brand || '',
      unit: selectedItem.itemUnit,
      rate: selectedItem.rate || 0,
      discount: selectedItem.discount || 0,
      quantity: 1,
      description: selectedItem.description || ''
    }
    
    newGroups[groupIndex].suppliers[supplierIndex].items.push(newItem)
    onChange(newGroups)
    setItemSearchQuery('')
    setItemSearchOpen(false)
    toast.success('Item added successfully')
  }, [onChange])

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
        
        // Convert API response to ApiItem[]
        const apiItems: ApiItem[] = data.map((item: any) => ({
          _id: item._id?.toString(),
          itemName: item.itemName || '',
          itemUnit: item.itemUnit || '',
          make: item.make || '',
          brand: item.brand || '',
          rate: Number(item.rate) || 0,
          discount: Number(item.discount) || 0,
          description: item.description || ''
        }))
        
        setItems(apiItems)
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
            items: (supplier.items || []).map((item: any) => ({
              tempId: uuidv4(),
              _id: item._id?.toString(),
              name: item.itemName || '',
              rate: Number(item.rate) || 0,
              discount: Number(item.discount) || 0,
              make: item.make || '',
              brand: item.brand || '',
              unit: item.itemUnit || '',
              description: item.description || '',
              quantity: 1  // Add default quantity for each item
            })),
            tempId: uuidv4(),
            address: supplier.address || '',
            city: supplier.city || '',
            state: supplier.state || '',
            country: supplier.country || '',
            typeOfMaterialSupply: supplier.typeOfMaterialSupply || [],
            authorizedBrands: supplier.authorizedBrands || []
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
      description: '',
      brand: ''
    })
    setAddItemDialogOpen(false)
    setEditingItem(null)
    toast.success('Item updated successfully')
  }, [editingItem, groups, newItemData, onChange])

  const handleAddNewItem = useCallback((groupIndex: number, supplierIndex: number, itemToAdd?: ApiItem) => {
    const newGroups = [...groups]
    const newItem: ItemFormState = {
      tempId: uuidv4(),
      _id: itemToAdd?._id?.toString(),
      name: itemToAdd?.itemName || newItemData.name,
      make: itemToAdd?.make || newItemData.make,
      unit: itemToAdd?.itemUnit || newItemData.unit,
      rate: itemToAdd ? Number(itemToAdd.rate) : Number(newItemData.rate) || 0,
      discount: itemToAdd ? Number(itemToAdd.discount) : Number(newItemData.discount) || 0,
      quantity: Number(newItemData.quantity) || 1,
      description: itemToAdd?.description || newItemData.description,
      brand: itemToAdd?.brand || newItemData.brand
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
      description: '',
      brand: ''
    })
    setAddItemDialogOpen(false)
    setItemSearchOpen(false)
    setActiveSupplierIndices(null)
    toast.success('Item added successfully')
  }, [groups, newItemData, onChange])

  const handleEditItem = (groupIndex: number, supplierIndex: number, itemIndex: number) => {
    const item = groups[groupIndex].suppliers[supplierIndex].items[itemIndex]
    setNewItemData({
      name: item.name,
      make: item.make || '',
      unit: item.unit || '',
      rate: (item.rate || 0).toString(),
      discount: (item.discount || 0).toString(),
      quantity: (item.quantity || 1).toString(),
      description: item.description || '',
      brand: item.brand || ''
    })
    setEditingItem({ groupIndex, supplierIndex, itemIndex, item })
    setAddItemDialogOpen(true)
  }

  return (
    <div className="space-y-4">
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

      {groups.map((group, groupIndex) => (
        <Card key={group.tempId} className="shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={() => toggleGroup(group.tempId)}
                disabled={disabled}
              >
                {expandedGroups.has(group.tempId) ? (
                  <ChevronUpIcon className="h-4 w-4" />
                ) : (
                  <ChevronDownIcon className="h-4 w-4" />
                )}
              </Button>
              <div className="flex-1">
                <Input
                  placeholder="Item Group Name"
                  value={group.name}
                  onChange={(e) => updateGroup(groupIndex, e.target.value)}
                  disabled={disabled}
                  className="text-sm"
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => removeGroup(groupIndex)}
                disabled={disabled}
                className="h-6 w-6 text-red-500 hover:text-red-600"
              >
                <XMarkIcon className="h-4 w-4" />
              </Button>
            </div>

            {expandedGroups.has(group.tempId) && (
              <div className="pl-6 space-y-3">
                {group.suppliers.map((supplier, supplierIndex) => (
                  <div key={supplier.tempId} className="border rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => toggleSupplier(supplier.tempId)}
                        disabled={disabled}
                      >
                        {expandedSuppliers.has(supplier.tempId) ? (
                          <ChevronUpIcon className="h-4 w-4" />
                        ) : (
                          <ChevronDownIcon className="h-4 w-4" />
                        )}
                      </Button>
                      <div className="flex-1">
                        <Input
                          placeholder="Vendor Name"
                          value={supplier.vendorName}
                          disabled={true}
                          className="text-sm"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeSupplier(groupIndex, supplierIndex)}
                        disabled={disabled}
                        className="h-6 w-6 text-red-500 hover:text-red-600"
                      >
                        <XMarkIcon className="h-4 w-4" />
                      </Button>
                    </div>

                    {expandedSuppliers.has(supplier.tempId) && (
                      <div className="pl-6 space-y-3">
                        <div className="space-y-4">
                          <div className="bg-gray-50 p-3 rounded-lg border">
                            <div className="grid grid-cols-7 gap-4 text-sm font-medium text-gray-600">
                              <div>Item Name</div>
                              <div>Brand/Make</div>
                              <div>Unit</div>
                              <div>Quantity</div>
                              <div>Rate</div>
                              <div>Discount %</div>
                              <div className="text-right">Actions</div>
                            </div>
                          </div>
                          {supplier.items.map((item: ItemFormState, itemIndex: number) => (
                            <div key={item.tempId} className="group bg-white border rounded-lg hover:shadow-md transition-shadow duration-200">
                              <div className="p-4">
                                <div className="grid grid-cols-7 gap-4 items-center">
                                  <div>
                                    <Popover>
                                      <PopoverTrigger asChild>
                                        <Button
                                          variant="outline"
                                          role="combobox"
                                          className="w-full justify-between font-normal"
                                          disabled={disabled}
                                        >
                                          {item.name || "Select item..."}
                                          <ChevronDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                        </Button>
                                      </PopoverTrigger>
                                      <PopoverContent className="w-[300px] p-0" align="start">
                                        <Command>
                                          <CommandInput placeholder="Search items..." className="h-9" />
                                          <CommandEmpty>No item found.</CommandEmpty>
                                          <CommandGroup>
                                            {items.map((item: ApiItem) => (
                                              <CommandItem
                                                key={item._id}
                                                onSelect={() => {
                                                  const newGroups = [...groups]
                                                  const newFormItem: ItemFormState = {
                                                    tempId: uuidv4(),
                                                    _id: item._id?.toString(),
                                                    name: item.itemName,
                                                    make: item.make || '',
                                                    brand: item.brand || '',
                                                    unit: item.itemUnit,
                                                    rate: item.rate || 0,
                                                    discount: item.discount || 0,
                                                    quantity: 1,
                                                    description: item.description || ''
                                                  }
                                                  newGroups[groupIndex].suppliers[supplierIndex].items[itemIndex] = newFormItem
                                                  onChange(newGroups)
                                                }}
                                                className="text-sm"
                                              >
                                                <div className="flex flex-col items-start">
                                                  <span className="font-medium">{item.itemName}</span>
                                                  <span className="text-xs text-gray-500">{item.make || ''} - {item.itemUnit}</span>
                                                </div>
                                              </CommandItem>
                                            ))}
                                          </CommandGroup>
                                        </Command>
                                      </PopoverContent>
                                    </Popover>
                                  </div>
                                  <div className="space-y-1">
                                    <Label className="text-xs text-gray-500">Brand/Make</Label>
                                    <Input
                                      value={item.make}
                                      onChange={(e) => {
                                        const newGroups = [...groups]
                                        newGroups[groupIndex].suppliers[supplierIndex].items[itemIndex] = {
                                          ...item,
                                          make: e.target.value
                                        }
                                        onChange(newGroups)
                                      }}
                                      disabled={disabled}
                                      className="h-9"
                                      placeholder="Enter brand/make"
                                    />
                                  </div>
                                  <div className="space-y-1">
                                    <Label className="text-xs text-gray-500">Unit</Label>
                                    <Input
                                      value={item.unit}
                                      onChange={(e) => {
                                        const newGroups = [...groups]
                                        newGroups[groupIndex].suppliers[supplierIndex].items[itemIndex] = {
                                          ...item,
                                          unit: e.target.value
                                        }
                                        onChange(newGroups)
                                      }}
                                      disabled={disabled}
                                      className="h-9"
                                      placeholder="e.g., pcs, kg"
                                    />
                                  </div>
                                  <div className="space-y-1">
                                    <Label className="text-xs text-gray-500">Quantity</Label>
                                    <Input
                                      type="number"
                                      value={item.quantity}
                                      onChange={(e) => {
                                        const newGroups = [...groups]
                                        newGroups[groupIndex].suppliers[supplierIndex].items[itemIndex] = {
                                          ...item,
                                          quantity: Number(e.target.value)
                                        }
                                        onChange(newGroups)
                                      }}
                                      disabled={disabled}
                                      className="h-9"
                                      placeholder="Enter quantity"
                                    />
                                  </div>
                                  <div className="space-y-1">
                                    <Label className="text-xs text-gray-500">Rate</Label>
                                    <Input
                                      type="number"
                                      value={item.rate}
                                      onChange={(e) => {
                                        const newGroups = [...groups]
                                        newGroups[groupIndex].suppliers[supplierIndex].items[itemIndex] = {
                                          ...item,
                                          rate: Number(e.target.value)
                                        }
                                        onChange(newGroups)
                                      }}
                                      disabled={disabled}
                                      className="h-9"
                                      placeholder="Enter rate"
                                    />
                                  </div>
                                  <div className="space-y-1">
                                    <Label className="text-xs text-gray-500">Discount %</Label>
                                    <Input
                                      type="number"
                                      value={item.discount}
                                      onChange={(e) => {
                                        const newGroups = [...groups]
                                        newGroups[groupIndex].suppliers[supplierIndex].items[itemIndex] = {
                                          ...item,
                                          discount: Number(e.target.value)
                                        }
                                        onChange(newGroups)
                                      }}
                                      disabled={disabled}
                                      className="h-9"
                                      placeholder="Enter discount"
                                    />
                                  </div>
                                  <div className="flex items-end justify-end">
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      onClick={async () => {
                                        try {
                                          if (item._id) {
                                            const response = await fetch(`/api/items/${item._id}`, {
                                              method: 'DELETE'
                                            })

                                            if (!response.ok) {
                                              const error = await response.json()
                                              throw new Error(error.error || 'Failed to delete item')
                                            }
                                          }
                                          removeItem(groupIndex, supplierIndex, itemIndex)
                                          toast.success('Item deleted successfully')
                                        } catch (error) {
                                          console.error('Error deleting item:', error)
                                          toast.error(error instanceof Error ? error.message : 'Failed to delete item')
                                        }
                                      }}
                                      disabled={disabled}
                                      className="h-9 w-9 opacity-0 group-hover:opacity-100 transition-opacity duration-200 text-red-500 hover:text-red-600"
                                    >
                                      <XMarkIcon className="h-5 w-5" />
                                    </Button>
                                  </div>
                                </div>
                                {item.description && (
                                  <div className="mt-3 pl-4 text-sm text-gray-600 border-l-2 border-gray-200">
                                    <span className="font-medium">Description:</span> {item.description}
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const newGroups = [...groups]
                              newGroups[groupIndex].suppliers[supplierIndex].items.push({
                                tempId: uuidv4(),
                                name: '',
                                make: '',
                                unit: '',
                                rate: 0,
                                discount: 0,
                                quantity: 1,
                                description: '',
                                brand: ''
                              })
                              onChange(newGroups)
                            }}
                            disabled={disabled}
                            className="w-full bg-white hover:bg-gray-50"
                          >
                            <PlusIcon className="h-4 w-4 mr-2" />
                            Add Item
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ))}

      <Dialog open={addItemDialogOpen} onOpenChange={setAddItemDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingItem ? 'Edit Item' : 'Add New Item'}</DialogTitle>
            <DialogDescription>
              {editingItem ? 'Update the item details below.' : 'Add a new item by selecting from existing items or creating a new one.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            {!editingItem && (
              <div className="space-y-2">
                <Label>Select Existing Item</Label>
                <Popover open={itemSearchOpen} onOpenChange={setItemSearchOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={itemSearchOpen}
                      className="w-full justify-between"
                    >
                      <MagnifyingGlassIcon className="mr-2 h-4 w-4" />
                      {itemSearchQuery || 'Search Items'}
                      <ChevronDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[300px] p-0" align="start">
                    <div className="p-2">
                      <div className="flex items-center gap-2 mb-2">
                        <MagnifyingGlassIcon className="h-4 w-4 opacity-50" />
                        <input
                          className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                          placeholder="Search items..."
                          value={itemSearchQuery}
                          onChange={(e) => handleItemSearch(e.target.value)}
                        />
                      </div>
                      <div className="max-h-[300px] overflow-auto">
                        {isItemSearching ? (
                          <div className="p-4 text-center text-sm text-gray-500">Loading...</div>
                        ) : items.length === 0 ? (
                          <div className="p-4 text-center text-sm text-gray-500">No items found</div>
                        ) : (
                          <div className="space-y-1">
                            {items.map((item: ApiItem) => (
                              <Button
                                key={item._id}
                                variant="ghost"
                                className="w-full justify-start text-left font-normal hover:bg-accent hover:text-accent-foreground"
                                onClick={() => {
                                  if (activeSupplierIndices) {
                                    handleAddNewItem(
                                      activeSupplierIndices.groupIndex,
                                      activeSupplierIndices.supplierIndex,
                                      item
                                    )
                                  }
                                }}
                              >
                                <div className="flex flex-col items-start">
                                  <span className="font-medium">{item.itemName}</span>
                                  <span className="text-xs text-gray-500">{item.make || ''} - {item.itemUnit}</span>
                                </div>
                              </Button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
            )}

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="itemName">Item Name</Label>
                  <Input
                    id="itemName"
                    value={newItemData.name}
                    onChange={(e) => setNewItemData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter item name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="itemMake">Brand/Make</Label>
                  <Input
                    id="itemMake"
                    value={newItemData.make}
                    onChange={(e) => setNewItemData(prev => ({ ...prev, make: e.target.value }))}
                    placeholder="Enter brand/make"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="itemUnit">Unit</Label>
                  <Input
                    id="itemUnit"
                    value={newItemData.unit}
                    onChange={(e) => setNewItemData(prev => ({ ...prev, unit: e.target.value }))}
                    placeholder="Enter unit (e.g., pcs, kg)"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="itemQuantity">Quantity</Label>
                  <Input
                    id="itemQuantity"
                    type="number"
                    min="1"
                    value={newItemData.quantity}
                    onChange={(e) => setNewItemData(prev => ({ ...prev, quantity: e.target.value }))}
                    placeholder="Enter quantity"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="itemRate">Rate</Label>
                  <Input
                    id="itemRate"
                    type="number"
                    value={newItemData.rate}
                    onChange={(e) => setNewItemData(prev => ({ ...prev, rate: e.target.value }))}
                    placeholder="Enter rate"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="itemDiscount">Discount %</Label>
                  <Input
                    id="itemDiscount"
                    type="number"
                    value={newItemData.discount}
                    onChange={(e) => setNewItemData(prev => ({ ...prev, discount: e.target.value }))}
                    placeholder="Enter discount percentage"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="itemDescription">Description (Optional)</Label>
                <Input
                  id="itemDescription"
                  value={newItemData.description}
                  onChange={(e) => setNewItemData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Enter item description"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setNewItemData({
                    name: '',
                    make: '',
                    unit: '',
                    rate: '',
                    discount: '',
                    quantity: '1',
                    description: '',
                    brand: ''
                  })
                  setAddItemDialogOpen(false)
                  setActiveSupplierIndices(null)
                  setEditingItem(null)
                }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => {
                  if (editingItem) {
                    handleUpdateItem()
                  } else if (activeSupplierIndices) {
                    handleAddNewItem(
                      activeSupplierIndices.groupIndex,
                      activeSupplierIndices.supplierIndex
                    )
                  }
                }}
                disabled={!newItemData.name || !newItemData.make || !newItemData.unit || !newItemData.rate}
              >
                {editingItem ? 'Update Item' : 'Add Item'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
} 