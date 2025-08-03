'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { PlusIcon, XMarkIcon, MagnifyingGlassIcon, PencilIcon } from '@heroicons/react/24/outline';
import { ChevronDownIcon, ChevronUpIcon } from '@heroicons/react/20/solid';
import { ItemGroupFormState, SupplierFormState, ItemFormState } from '@/types/arc';
import { IItem } from '@/models/Item';
import { v4 as uuidv4 } from 'uuid';
import { toast } from 'react-hot-toast';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";

interface ExtendedItem extends IItem {
  itemName: string
  itemUnit: string
  make?: string
  brand?: string
  rate?: number
  discount?: number
  description?: string
}

interface ApiSupplier {
  _id?: string
  name: string
  vendorName: string
  items?: Array<{
    _id?: string
    itemName: string
    itemUnit: string
    make?: string
    brand?: string
    rate?: number
    discount?: number
    description?: string
  }>
  address?: string
  city?: string
  state?: string
  country?: string
  typeOfMaterialSupply: string[]
  authorizedBrands: string[]
}

interface ExtendedSupplier extends ApiSupplier {
  tempId: string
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

interface ItemGroupFormProps {
  groups: ItemGroupFormState[]
  onChange: (groups: ItemGroupFormState[]) => void
  disabled?: boolean
}

export default function ItemGroupForm({ groups, onChange, disabled = false }: ItemGroupFormProps) {
  // Group state
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set(groups.map(g => g.tempId)));
  const [itemGroups, setItemGroups] = useState<ItemGroupFormState[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  // Supplier state
  const [expandedSuppliers, setExpandedSuppliers] = useState<Set<string>>(new Set());
  const [suppliers, setSuppliers] = useState<ExtendedSupplier[]>([]);
  const [supplierSearchOpen, setSupplierSearchOpen] = useState(false);
  const [supplierSearchQuery, setSupplierSearchQuery] = useState('');
  const [newSupplierName, setNewSupplierName] = useState('');
  const [newSupplierVendorName, setNewSupplierVendorName] = useState('');
  const [addSupplierDialogOpen, setAddSupplierDialogOpen] = useState(false);
  const [isSupplierSearching, setIsSupplierSearching] = useState(false);
  const [activeGroupIndex, setActiveGroupIndex] = useState<number | null>(null);
  
  // Item state
  const [items, setItems] = useState<IItem[]>([]);
  const [itemSearchOpen, setItemSearchOpen] = useState(false);
  const [itemSearchQuery, setItemSearchQuery] = useState('');
  const [isItemSearching, setIsItemSearching] = useState(false);
  const [activeSupplierIndices, setActiveSupplierIndices] = useState<SupplierIndices | null>(null);
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const [editingItem, setEditingItem] = useState<EditingItem | null>(null);
  const [addItemDialogOpen, setAddItemDialogOpen] = useState(false);
  const [newItemData, setNewItemData] = useState<NewItemData>({
    name: '',
    make: '',
    unit: '',
    rate: '',
    discount: '',
    quantity: '1',
    description: '',
    brand: ''
  });

  const debouncedFetchItemGroups = useCallback(
    async (query?: string) => {
      try {
        setIsSearching(true)
        const url = query 
          ? `/api/item-groups?query=${encodeURIComponent(query)}`
          : '/api/item-groups'
        
        console.log('Fetching item groups from:', url) // Debug log
        
        const response = await fetch(url)
        if (!response.ok) throw new Error('Failed to fetch item groups')
        const data = await response.json()
        
        console.log('Fetched item groups:', data) // Debug log
        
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
        
        console.log('Formatted groups:', formattedGroups) // Debug log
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

  const debouncedFetchSuppliers = useCallback(
    async (query?: string) => {
      try {
        setIsSupplierSearching(true)
        const url = query 
          ? `/api/suppliers?query=${encodeURIComponent(query)}`
          : '/api/suppliers'
        
        console.log('Fetching suppliers from:', url)
        
        const response = await fetch(url, {
          headers: {
            'Cache-Control': 'no-cache'
          }
        })
        
        if (!response.ok) {
          console.error('Supplier fetch response not ok:', response.status, response.statusText)
          throw new Error('Failed to fetch suppliers')
        }
        
        const data = await response.json()
        console.log('Raw supplier data:', data)
        
        if (!Array.isArray(data)) {
          console.error('Expected array of suppliers but got:', typeof data)
          throw new Error('Invalid supplier data format')
        }
        
        // Format suppliers data and ensure all required fields are present
        const formattedSuppliers = data.map((supplier: any) => {
          console.log('Processing supplier:', supplier)
          return {
            _id: supplier._id?.toString(),
            name: supplier.name || '',
            vendorName: supplier.vendorName || '',
            items: Array.isArray(supplier.items) ? supplier.items.map((item: any) => ({
              tempId: uuidv4(),
              _id: item._id?.toString(),
              name: item.name || '',
              rate: Number(item.rate) || 0,
              discount: Number(item.discount) || 0,
              make: item.make || '',
              unit: item.unit || '',
              description: item.description,
              quantity: 1  // Add default quantity for each item
            })) : [],
            tempId: uuidv4(),
            address: supplier.address || '',
            city: supplier.city || '',
            state: supplier.state || '',
            country: supplier.country || '',
            typeOfMaterialSupply: supplier.typeOfMaterialSupply || [],
            authorizedBrands: supplier.authorizedBrands || []
          }
        })
        
        console.log('Formatted suppliers:', formattedSuppliers)
        setSuppliers(formattedSuppliers)
      } catch (error) {
        console.error('Error fetching suppliers:', error)
        toast.error('Failed to fetch suppliers')
        setSuppliers([]) // Reset suppliers on error
      } finally {
        setIsSupplierSearching(false)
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

  useEffect(() => {
    // Initial fetch of data
    const fetchInitialData = async () => {
      try {
        setIsSearching(true)
        const response = await fetch('/api/item-groups')
        if (!response.ok) throw new Error('Failed to fetch item groups')
        const data = await response.json()
        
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
        setItemGroups(formattedGroups)
      } catch (error) {
        console.error('Error fetching initial item groups:', error)
        toast.error('Failed to fetch item groups')
      } finally {
        setIsSearching(false)
      }
    }

    fetchInitialData()
  }, []) // Only run on mount

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery) {
        debouncedFetchItemGroups(searchQuery)
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [searchQuery, debouncedFetchItemGroups])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (supplierSearchQuery) {
        debouncedFetchSuppliers(supplierSearchQuery)
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [supplierSearchQuery, debouncedFetchSuppliers])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (itemSearchQuery) {
        debouncedFetchItems(itemSearchQuery)
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [itemSearchQuery, debouncedFetchItems])

  const handleSearch = (value: string) => {
    setSearchQuery(value)
    if (!value.trim()) {
      debouncedFetchItemGroups()
    } else {
      debouncedFetchItemGroups(value)
    }
  }

  const handleSupplierSearch = (value: string) => {
    setSupplierSearchQuery(value)
    if (!value.trim()) {
      debouncedFetchSuppliers()
    } else {
      debouncedFetchSuppliers(value)
    }
  }

  const handleItemSearch = useCallback((value: string) => {
    setItemSearchQuery(value)
    if (!value.trim()) {
      debouncedFetchItems()
    } else {
      debouncedFetchItems(value)
    }
  }, [debouncedFetchItems])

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

  const handleSelectGroup = (selectedGroup: any) => {
    try {
      console.log('handleSelectGroup called with:', selectedGroup);
      
      // Basic validation
      if (!selectedGroup?.name) {
        console.error('Invalid group data');
        return;
      }

      // Check for duplicate
      const isDuplicate = groups.some(g => 
        g.name.toLowerCase() === selectedGroup.name.toLowerCase() ||
        (g._id && selectedGroup._id && g._id === selectedGroup._id)
      );
      
      if (isDuplicate) {
        toast.error('This item group is already added');
        return;
      }

      // Create new group
      const newGroup = {
        tempId: uuidv4(),
        _id: selectedGroup._id?.toString(),
        name: selectedGroup.name,
        suppliers: []
      };
      
      // Update state
      const updatedGroups = [...groups, newGroup];
      onChange(updatedGroups);
      
      // Expand the new group
      setExpandedGroups(new Set([...expandedGroups, newGroup.tempId]));
      
      // Reset search
      setSearchQuery('');
      setSearchOpen(false);
      
      // Show success message
      toast.success('Item group added successfully');
    } catch (error) {
      console.error('Error selecting item group:', error);
      toast.error('Failed to add item group');
    }
  }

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
    const newGroups = groups.filter((_: ItemGroupFormState, i: number) => i !== index)
    onChange(newGroups)
  }

  const handleSelectSupplier = (groupIndex: number, supplier: ExtendedSupplier) => {
    try {
      console.log('handleSelectSupplier called with:', { groupIndex, supplier });
      
      const newGroups = [...groups];
      
      // Check for duplicate in the specific group
      const isDuplicate = newGroups[groupIndex].suppliers.some(s => 
        (s._id && supplier._id && s._id === supplier._id) ||
        (s.name.toLowerCase() === supplier.name.toLowerCase() && 
         s.vendorName.toLowerCase() === supplier.vendorName.toLowerCase())
      );
      
      if (isDuplicate) {
        toast.error('This supplier is already added to this group');
        return;
      }

      // Create new supplier with all items
      const newSupplier: SupplierFormState = {
        tempId: supplier.tempId,
        _id: supplier._id,
        name: supplier.name,
        vendorName: supplier.vendorName,
        items: (supplier.items || []).map(item => ({
          tempId: uuidv4(),
          _id: item._id,
          name: item.itemName || '',
          make: item.make || '',
          brand: item.brand || '',
          unit: item.itemUnit || '',
          rate: Number(item.rate) || 0,
          discount: Number(item.discount) || 0,
          quantity: 1,
          description: item.description || ''
        })),
        address: supplier.address || '',
        city: supplier.city || '',
        state: supplier.state || '',
        country: supplier.country || '',
        typeOfMaterialSupply: supplier.typeOfMaterialSupply || [],
        authorizedBrands: supplier.authorizedBrands || []
      };
      
      // Add supplier to the group
      newGroups[groupIndex].suppliers.push(newSupplier);
      
      // Update state
      onChange(newGroups);
      
      // Reset search and expand the new supplier
      setSupplierSearchQuery('');
      setSupplierSearchOpen(false);
      setExpandedSuppliers(new Set([...expandedSuppliers, newSupplier.tempId]));
      
      toast.success('Supplier added successfully');
    } catch (error) {
      console.error('Error selecting supplier:', error);
      toast.error('Failed to add supplier');
    }
  };

  const handleAddNewSupplier = async (groupIndex: number) => {
    try {
      if (!newSupplierName.trim() || !newSupplierVendorName.trim()) {
        toast.error('Please fill in all required fields')
        return
      }

      const newSupplierData: ApiSupplier = {
        name: newSupplierName,
        vendorName: newSupplierVendorName,
        items: [],
        typeOfMaterialSupply: [],
        authorizedBrands: []
      }

      const response = await fetch('/api/suppliers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSupplierData)
      })

      if (!response.ok) throw new Error('Failed to create supplier')
      
      const newSupplier = await response.json() as ApiSupplier
      const extendedSupplier: ExtendedSupplier = { ...newSupplier, tempId: uuidv4() }
      setSuppliers(prevSuppliers => [...prevSuppliers, extendedSupplier])
      
      const supplierState: SupplierFormState = {
        tempId: uuidv4(),
        _id: newSupplier._id,
        name: newSupplierName,
        vendorName: newSupplierVendorName,
        items: [],
        address: newSupplier.address || '',
        city: newSupplier.city || '',
        state: newSupplier.state || '',
        country: newSupplier.country || '',
        typeOfMaterialSupply: newSupplier.typeOfMaterialSupply || [],
        authorizedBrands: newSupplier.authorizedBrands || []
      }
      
      const newGroups = [...groups]
      newGroups[groupIndex].suppliers.push(supplierState)
      onChange(newGroups)
      
      setNewSupplierName('')
      setNewSupplierVendorName('')
      setAddSupplierDialogOpen(false)
      toast.success('Supplier added successfully')
    } catch (error) {
      console.error('Error creating supplier:', error)
      toast.error('Failed to create supplier')
    }
  }

  const removeSupplier = (groupIndex: number, supplierIndex: number) => {
    const newGroups = [...groups]
    newGroups[groupIndex].suppliers = newGroups[groupIndex].suppliers
      .filter((_: SupplierFormState, i: number) => i !== supplierIndex)
    onChange(newGroups)
  }

  const handleAddNewItem = useCallback((groupIndex: number, supplierIndex: number, itemToAdd?: ExtendedItem) => {
    const newGroups = [...groups]
    const currentGroup = newGroups[groupIndex]

    // Create base item with common properties
    const baseItem: Omit<ItemFormState, 'brand' | 'rate' | 'discount'> = {
      tempId: uuidv4(),
      _id: itemToAdd?._id?.toString(),
      name: itemToAdd?.itemName || newItemData.name,
      make: newItemData.make || '',
      unit: itemToAdd?.itemUnit || newItemData.unit || '',
      quantity: Number(newItemData.quantity) || 1,
      description: newItemData.description || ''
    }

    // Add the item to all suppliers in the group
    currentGroup.suppliers.forEach((supplier, index) => {
      const supplierItem: ItemFormState = {
        ...baseItem,
        tempId: index === supplierIndex ? baseItem.tempId : uuidv4(), // Keep original tempId for target supplier
        brand: index === supplierIndex ? (newItemData.brand || '') : '',
        rate: index === supplierIndex ? Number(newItemData.rate) || 0 : 0,
        discount: index === supplierIndex ? Number(newItemData.discount) || 0 : 0
      }
      supplier.items.push(supplierItem)
    })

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
    toast.success('Item added to all suppliers in the group')
  }, [groups, newItemData, onChange])

  const handleUpdateItem = useCallback(() => {
    if (!editingItem) return

    const { groupIndex, supplierIndex, itemIndex } = editingItem
    const newGroups = [...groups]
    const currentGroup = newGroups[groupIndex]
    const targetItem = currentGroup.suppliers[supplierIndex].items[itemIndex!]

    // Update common properties across all suppliers
    currentGroup.suppliers.forEach(supplier => {
      const matchingItemIndex = supplier.items.findIndex(item => 
        item.name === targetItem.name && (item.make || '') === (targetItem.make || '')
      )

      if (matchingItemIndex !== -1) {
        const existingItem = supplier.items[matchingItemIndex]
        supplier.items[matchingItemIndex] = {
          ...existingItem,
          name: newItemData.name,
          make: newItemData.make || '',
          unit: newItemData.unit || '',
          quantity: Number(newItemData.quantity) || 1,
          description: newItemData.description || '',
          // Keep supplier-specific values
          brand: supplier === currentGroup.suppliers[supplierIndex] 
            ? newItemData.brand || ''
            : existingItem.brand || '',
          rate: supplier === currentGroup.suppliers[supplierIndex]
            ? Number(newItemData.rate) || 0
            : existingItem.rate || 0,
          discount: supplier === currentGroup.suppliers[supplierIndex]
            ? Number(newItemData.discount) || 0
            : existingItem.discount || 0
        }
      }
    })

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
    toast.success('Item updated across all suppliers')
  }, [editingItem, groups, newItemData, onChange])

  const removeItem = (groupIndex: number, supplierIndex: number, itemIndex: number) => {
    const newGroups = [...groups]
    const currentGroup = newGroups[groupIndex]
    const itemToRemove = currentGroup.suppliers[supplierIndex].items[itemIndex]

    // Remove the item from all suppliers in the group
    currentGroup.suppliers.forEach(supplier => {
      supplier.items = supplier.items.filter(item => 
        item.name !== itemToRemove.name || (item.make || '') !== (itemToRemove.make || '')
      )
    })

    onChange(newGroups)
    toast.success('Item removed from all suppliers')
  }

  const toggleItem = (itemId: string) => {
    const newExpanded = new Set(expandedItems)
    if (newExpanded.has(itemId)) {
      newExpanded.delete(itemId)
    } else {
      newExpanded.add(itemId)
    }
    setExpandedItems(newExpanded)
  }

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

  // Initial fetch of suppliers
  useEffect(() => {
    console.log('Initial supplier fetch')
    debouncedFetchSuppliers()
  }, [debouncedFetchSuppliers])

  // Initial fetch of items
  useEffect(() => {
    debouncedFetchItems()
  }, [debouncedFetchItems])

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        {/* Group Search Popover */}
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
            {/* Group Search Content */}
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
                          handleSelectGroup(group);
                          setSearchOpen(false);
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

        {/* Add Group Dialog */}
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
        <Card key={group.tempId} className="shadow-sm">
          <CardContent className="p-4">
            {/* Group Header */}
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
                  value={group.name}
                  onChange={(e) => updateGroup(groupIndex, e.target.value)}
                  placeholder="Enter group name"
                  className="border-none font-medium focus:ring-0"
                  disabled={disabled}
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => removeGroup(groupIndex)}
                className="text-red-600"
                disabled={disabled}
              >
                <XMarkIcon className="h-4 w-4" />
              </Button>
            </div>

            {/* Group Content */}
            {expandedGroups.has(group.tempId) && (
              <div className="space-y-4 mt-4">
                {/* Suppliers List */}
                <div className="space-y-2">
                  {group.suppliers.map((supplier, supplierIndex) => (
                    <div key={supplier.tempId} className="border rounded-md p-2">
                      {/* Supplier Content */}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ))}

      {/* Add/Edit Item Dialog */}
      <Dialog open={addItemDialogOpen} onOpenChange={setAddItemDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingItem ? 'Edit Item' : 'Add New Item'}</DialogTitle>
            <DialogDescription>
              {editingItem ? 'Update the item details below.' : 'Add a new item by filling out the details below.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={newItemData.name}
                onChange={(e) => setNewItemData((prev: NewItemData) => ({ ...prev, name: e.target.value }))}
                placeholder="Item name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="make">Make</Label>
              <Input
                id="make"
                value={newItemData.make}
                onChange={(e) => setNewItemData((prev: NewItemData) => ({ ...prev, make: e.target.value }))}
                placeholder="Item make"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="unit">Unit</Label>
              <Input
                id="unit"
                value={newItemData.unit}
                onChange={(e) => setNewItemData((prev: NewItemData) => ({ ...prev, unit: e.target.value }))}
                placeholder="Item unit"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rate">Rate</Label>
              <Input
                id="rate"
                type="number"
                value={newItemData.rate}
                onChange={(e) => setNewItemData((prev: NewItemData) => ({ ...prev, rate: e.target.value }))}
                placeholder="Item rate"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="discount">Discount</Label>
              <Input
                id="discount"
                type="number"
                value={newItemData.discount}
                onChange={(e) => setNewItemData((prev: NewItemData) => ({ ...prev, discount: e.target.value }))}
                placeholder="Item discount"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
                type="number"
                value={newItemData.quantity}
                onChange={(e) => setNewItemData((prev: NewItemData) => ({ ...prev, quantity: e.target.value }))}
                placeholder="Item quantity"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                value={newItemData.description}
                onChange={(e) => setNewItemData((prev: NewItemData) => ({ ...prev, description: e.target.value }))}
                placeholder="Item description"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="brand">Brand</Label>
              <Input
                id="brand"
                value={newItemData.brand}
                onChange={(e) => setNewItemData((prev: NewItemData) => ({ ...prev, brand: e.target.value }))}
                placeholder="Item brand"
              />
            </div>
            <div className="flex justify-end gap-2 mt-4">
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
                  });
                  setAddItemDialogOpen(false);
                  setActiveSupplierIndices(null);
                  setEditingItem(null);
                }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => {
                  if (editingItem) {
                    handleUpdateItem();
                  } else if (activeSupplierIndices) {
                    handleAddNewItem(
                      activeSupplierIndices.groupIndex,
                      activeSupplierIndices.supplierIndex
                    );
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
  );
}