'use client'

import { useState, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { PlusIcon, XMarkIcon, MagnifyingGlassIcon, PencilIcon, ChevronUpDownIcon } from '@heroicons/react/24/outline'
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
import { IMaterialGroup } from '@/models/MaterialGroup'
import SupplierForm from './SupplierForm'

export default function MaterialGroupForm() {
  // State declarations
  const [materialGroups, setMaterialGroups] = useState<IMaterialGroup[]>([])
  const [searchOpen, setSearchOpen] = useState(false)
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [newGroupName, setNewGroupName] = useState('')
  const [isSearching, setIsSearching] = useState(false)
  const [editingGroup, setEditingGroup] = useState<IMaterialGroup | null>(null)
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set())

  // Toggle group expansion
  const toggleGroup = (groupId: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev)
      if (next.has(groupId)) {
        next.delete(groupId)
      } else {
        next.add(groupId)
      }
      return next
    })
  }

  // Fetch material groups with search
  const fetchMaterialGroups = useCallback(async (query?: string) => {
    try {
      setIsSearching(true)
      const url = query 
        ? `/api/material-groups?query=${encodeURIComponent(query)}`
        : '/api/material-groups'
      
      const response = await fetch(url)
      if (!response.ok) throw new Error('Failed to fetch material groups')
      const data = await response.json()
      setMaterialGroups(data)
    } catch (error) {
      console.error('Error fetching material groups:', error)
      toast.error('Failed to fetch material groups')
    } finally {
      setIsSearching(false)
    }
  }, [])

  // Handle search input change
  const handleSearch = (value: string) => {
    setSearchQuery(value)
    fetchMaterialGroups(value)
  }

  // Add new material group
  const handleAddGroup = async () => {
    try {
      const response = await fetch('/api/material-groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newGroupName })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || 'Failed to create material group')
      }

      const newGroup = await response.json()
      setMaterialGroups([...materialGroups, newGroup])
      setNewGroupName('')
      setAddDialogOpen(false)
      toast.success('Material group added successfully')
    } catch (error) {
      console.error('Error adding material group:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to add material group')
    }
  }

  // Edit material group
  const handleEditGroup = async (group: IMaterialGroup) => {
    try {
      const response = await fetch(`/api/material-groups/${group._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: group.name })
      })

      if (!response.ok) throw new Error('Failed to update material group')

      const updatedGroup = await response.json()
      setMaterialGroups(materialGroups.map(g => 
        g._id === updatedGroup._id ? updatedGroup : g
      ))
      setEditingGroup(null)
      toast.success('Material group updated successfully')
    } catch (error) {
      console.error('Error updating material group:', error)
      toast.error('Failed to update material group')
    }
  }

  // Delete material group
  const handleDeleteGroup = async (groupId: string) => {
    try {
      const response = await fetch(`/api/material-groups/${groupId}`, {
        method: 'DELETE'
      })

      if (!response.ok) throw new Error('Failed to delete material group')

      setMaterialGroups(materialGroups.filter(g => g._id !== groupId))
      setExpandedGroups(prev => {
        const next = new Set(prev)
        next.delete(groupId)
        return next
      })
      toast.success('Material group deleted successfully')
    } catch (error) {
      console.error('Error deleting material group:', error)
      toast.error('Failed to delete material group')
    }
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
            >
              <MagnifyingGlassIcon className="mr-2 h-4 w-4" />
              {searchQuery || 'Search Material Groups'}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[300px] p-0" align="start">
            <Command>
              <CommandInput
                placeholder="Search material groups..."
                value={searchQuery}
                onValueChange={handleSearch}
              />
              <CommandEmpty>No material groups found</CommandEmpty>
              <CommandGroup>
                {isSearching ? (
                  <div className="p-4 text-center text-sm text-gray-500">Loading...</div>
                ) : (
                  materialGroups.map((group) => (
                    <CommandItem
                      key={group._id}
                      className="flex items-center justify-between"
                      onSelect={() => {
                        setSearchQuery(group.name)
                        setSearchOpen(false)
                      }}
                    >
                      <span>{group.name}</span>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={(e) => {
                            e.stopPropagation()
                            setEditingGroup(group)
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
                            if (group._id) handleDeleteGroup(group._id)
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
              <DialogTitle>Add New Material Group</DialogTitle>
              <DialogDescription>
                Create a new material group by entering a unique name below.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="name">Group Name</Label>
                <Input
                  id="name"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="Enter material group name"
                />
              </div>
              <div className="flex justify-end">
                <Button
                  type="button"
                  onClick={handleAddGroup}
                  disabled={!newGroupName.trim()}
                >
                  Add Group
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Material Groups List */}
      <div className="space-y-4">
        {materialGroups.map((group) => (
          <Card key={group._id} className="shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => group._id && toggleGroup(group._id)}
                >
                  {expandedGroups.has(group._id || '') ? (
                    <ChevronUpDownIcon className="h-4 w-4 transform rotate-180" />
                  ) : (
                    <ChevronUpDownIcon className="h-4 w-4" />
                  )}
                </Button>
                <div className="flex-1">
                  <span className="font-medium">{group.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setEditingGroup(group)}
                    className="h-8 w-8"
                  >
                    <PencilIcon className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => group._id && handleDeleteGroup(group._id)}
                    className="h-8 w-8 text-red-500 hover:text-red-600"
                  >
                    <XMarkIcon className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              {expandedGroups.has(group._id || '') && (
                <div className="mt-4 pl-8">
                  <SupplierForm materialGroup={group} />
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editingGroup} onOpenChange={(open) => !open && setEditingGroup(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Material Group</DialogTitle>
            <DialogDescription>
              Update the material group name below.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Group Name</Label>
              <Input
                id="edit-name"
                value={editingGroup?.name || ''}
                onChange={(e) => setEditingGroup(prev => prev ? { ...prev, name: e.target.value } : null)}
                placeholder="Enter material group name"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingGroup(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => editingGroup && handleEditGroup(editingGroup)}
                disabled={!editingGroup?.name.trim()}
              >
                Update Group
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
} 