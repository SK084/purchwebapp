'use client'

import { useState, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { PlusIcon, XMarkIcon, MagnifyingGlassIcon, PencilIcon } from '@heroicons/react/24/outline'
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
import { ISupplier } from '@/models/Supplier'
import { IMaterialGroup } from '@/models/MaterialGroup'

interface SupplierFormProps {
  materialGroup: IMaterialGroup
  onClose?: () => void
}

// Update the form data interface to match the supplier structure
interface FormData {
  name: string;
  vendorName: string;
  contactPerson: {
    name: string;
    email: string;
    phone?: string;
  }[];
  address: string;
  city: string;
  state: string;
  country: string;
}

export default function SupplierForm({ materialGroup, onClose }: SupplierFormProps) {
  // State declarations
  const [suppliers, setSuppliers] = useState<ISupplier[]>([])
  const [searchOpen, setSearchOpen] = useState(false)
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearching, setIsSearching] = useState(false)
  const [editingSupplier, setEditingSupplier] = useState<ISupplier | null>(null)
  const [formData, setFormData] = useState<FormData>({
    name: '',
    vendorName: '',
    contactPerson: [{
      name: '',
      email: '',
      phone: ''
    }],
    address: '',
    city: '',
    state: '',
    country: ''
  })

  // Fetch suppliers
  const fetchSuppliers = useCallback(async (query?: string) => {
    try {
      setIsSearching(true)
      const params = new URLSearchParams({
        materialGroup: materialGroup._id as string
      })
      if (query) {
        params.append('query', query)
      }
      
      const response = await fetch(`/api/suppliers?${params}`)
      if (!response.ok) throw new Error('Failed to fetch suppliers')
      const data = await response.json()
      setSuppliers(data)
    } catch (error) {
      console.error('Error fetching suppliers:', error)
      toast.error('Failed to fetch suppliers')
    } finally {
      setIsSearching(false)
    }
  }, [materialGroup._id])

  // Handle search input change
  const handleSearch = (value: string) => {
    setSearchQuery(value)
    fetchSuppliers(value)
  }

  // Reset form data
  const resetFormData = () => {
    setFormData({
      name: '',
      vendorName: '',
      contactPerson: [{
        name: '',
        email: '',
        phone: ''
      }],
      address: '',
      city: '',
      state: '',
      country: ''
    })
  }

  // Add new supplier
  const handleAddSupplier = async () => {
    try {
      const response = await fetch('/api/suppliers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          materialGroup: materialGroup._id
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || 'Failed to create supplier')
      }

      const newSupplier = await response.json()
      setSuppliers([...suppliers, newSupplier])
      resetFormData()
      setAddDialogOpen(false)
      toast.success('Supplier added successfully')
    } catch (error) {
      console.error('Error adding supplier:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to add supplier')
    }
  }

  // Edit supplier
  const handleEditSupplier = async (supplier: ISupplier) => {
    try {
      const response = await fetch(`/api/suppliers/${supplier._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          materialGroup: materialGroup._id
        })
      })

      if (!response.ok) throw new Error('Failed to update supplier')

      const updatedSupplier = await response.json()
      setSuppliers(suppliers.map(s => 
        s._id === updatedSupplier._id ? updatedSupplier : s
      ))
      setEditingSupplier(null)
      resetFormData()
      toast.success('Supplier updated successfully')
    } catch (error) {
      console.error('Error updating supplier:', error)
      toast.error('Failed to update supplier')
    }
  }

  // Delete supplier
  const handleDeleteSupplier = async (supplierId: string) => {
    try {
      const response = await fetch(`/api/suppliers/${supplierId}`, {
        method: 'DELETE'
      })

      if (!response.ok) throw new Error('Failed to delete supplier')

      setSuppliers(suppliers.filter(s => s._id !== supplierId))
      toast.success('Supplier deleted successfully')
    } catch (error) {
      console.error('Error deleting supplier:', error)
      toast.error('Failed to delete supplier')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-lg font-semibold">Suppliers for {materialGroup.name}</h3>
        {onClose && (
          <Button variant="ghost" size="sm" onClick={onClose}>
            <XMarkIcon className="h-4 w-4" />
          </Button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Popover open={searchOpen} onOpenChange={setSearchOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={searchOpen}
              className="flex-1 justify-between"
            >
              <MagnifyingGlassIcon className="mr-2 h-4 w-4" />
              {searchQuery || 'Search Suppliers'}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[300px] p-0" align="start">
            <Command>
              <CommandInput
                placeholder="Search suppliers..."
                value={searchQuery}
                onValueChange={handleSearch}
              />
              <CommandEmpty>No suppliers found</CommandEmpty>
              <CommandGroup>
                {isSearching ? (
                  <div className="p-4 text-center text-sm text-gray-500">Loading...</div>
                ) : (
                  suppliers.map((supplier) => (
                    <CommandItem
                      key={supplier._id?.toString()}
                      className="flex items-center justify-between"
                      onSelect={() => {
                        setSearchQuery(supplier.name)
                        setSearchOpen(false)
                      }}
                    >
                      <span>{supplier.name}</span>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={(e) => {
                            e.stopPropagation()
                            setFormData({
                              name: supplier.name,
                              vendorName: supplier.vendorName,
                              contactPerson: supplier.contactPerson,
                              address: supplier.address,
                              city: supplier.city,
                              state: supplier.state,
                              country: supplier.country
                            })
                            setEditingSupplier(supplier)
                          }}
                          className="h-8 w-8"
                        >
                          <PencilIcon className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={(e) => {
                            e.stopPropagation()
                            if (supplier._id?.toString()) handleDeleteSupplier(supplier._id.toString())
                          }}
                          className="h-8 w-8 text-red-500 hover:text-red-600"
                        >
                          <XMarkIcon className="h-4 w-4" />
                        </Button>
                      </div>
                    </CommandItem>
                  ))
                )}
              </CommandGroup>
            </Command>
          </PopoverContent>
        </Popover>

        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogTrigger asChild>
            <Button type="button" size="icon">
              <PlusIcon className="h-4 w-4" />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Supplier</DialogTitle>
              <DialogDescription>
                Create a new supplier for {materialGroup.name}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="name">Supplier Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter supplier name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="vendorName">Vendor Name</Label>
                <Input
                  id="vendorName"
                  value={formData.vendorName}
                  onChange={(e) => setFormData({ ...formData, vendorName: e.target.value })}
                  placeholder="Enter vendor name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contactPersonName">Contact Person Name</Label>
                <Input
                  id="contactPersonName"
                  value={formData.contactPerson[0]?.name || ''}
                  onChange={(e) => setFormData({
                    ...formData,
                    contactPerson: [{
                      ...formData.contactPerson[0],
                      name: e.target.value
                    }]
                  })}
                  placeholder="Enter contact person name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contactPersonEmail">Contact Person Email</Label>
                <Input
                  id="contactPersonEmail"
                  type="email"
                  value={formData.contactPerson[0]?.email || ''}
                  onChange={(e) => setFormData({
                    ...formData,
                    contactPerson: [{
                      ...formData.contactPerson[0],
                      email: e.target.value
                    }]
                  })}
                  placeholder="Enter contact person email"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contactPersonPhone">Contact Person Phone</Label>
                <Input
                  id="contactPersonPhone"
                  value={formData.contactPerson[0]?.phone || ''}
                  onChange={(e) => setFormData({
                    ...formData,
                    contactPerson: [{
                      ...formData.contactPerson[0],
                      phone: e.target.value
                    }]
                  })}
                  placeholder="Enter contact person phone"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Enter address"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="city">City</Label>
                <Input
                  id="city"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  placeholder="Enter city"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="state">State</Label>
                <Input
                  id="state"
                  value={formData.state}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  placeholder="Enter state"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="country">Country</Label>
                <Input
                  id="country"
                  value={formData.country}
                  onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                  placeholder="Enter country"
                />
              </div>
              <div className="flex justify-end">
                <Button
                  type="button"
                  onClick={handleAddSupplier}
                  disabled={!formData.name.trim()}
                >
                  Add Supplier
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editingSupplier} onOpenChange={(open) => !open && setEditingSupplier(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Supplier</DialogTitle>
            <DialogDescription>
              Update supplier information for {materialGroup.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Supplier Name</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Enter supplier name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-vendorName">Vendor Name</Label>
              <Input
                id="edit-vendorName"
                value={formData.vendorName}
                onChange={(e) => setFormData({ ...formData, vendorName: e.target.value })}
                placeholder="Enter vendor name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-contactPersonName">Contact Person Name</Label>
              <Input
                id="edit-contactPersonName"
                value={formData.contactPerson[0]?.name || ''}
                onChange={(e) => setFormData({
                  ...formData,
                  contactPerson: [{
                    ...formData.contactPerson[0],
                    name: e.target.value
                  }]
                })}
                placeholder="Enter contact person name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-contactPersonEmail">Contact Person Email</Label>
              <Input
                id="edit-contactPersonEmail"
                type="email"
                value={formData.contactPerson[0]?.email || ''}
                onChange={(e) => setFormData({
                  ...formData,
                  contactPerson: [{
                    ...formData.contactPerson[0],
                    email: e.target.value
                  }]
                })}
                placeholder="Enter contact person email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-contactPersonPhone">Contact Person Phone</Label>
              <Input
                id="edit-contactPersonPhone"
                value={formData.contactPerson[0]?.phone || ''}
                onChange={(e) => setFormData({
                  ...formData,
                  contactPerson: [{
                    ...formData.contactPerson[0],
                    phone: e.target.value
                  }]
                })}
                placeholder="Enter contact person phone"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-address">Address</Label>
              <Input
                id="edit-address"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Enter address"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-city">City</Label>
              <Input
                id="edit-city"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                placeholder="Enter city"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-state">State</Label>
              <Input
                id="edit-state"
                value={formData.state}
                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                placeholder="Enter state"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-country">Country</Label>
              <Input
                id="edit-country"
                value={formData.country}
                onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                placeholder="Enter country"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingSupplier(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => editingSupplier && handleEditSupplier(editingSupplier)}
                disabled={!formData.name.trim()}
              >
                Update Supplier
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
} 