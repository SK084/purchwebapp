'use client'

import { useState, useEffect, ChangeEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { toast } from 'react-hot-toast'
import { Plus, Pencil, Trash2, Settings, Search } from 'lucide-react'
import { ITransporterBase } from '@/models/Transporter'
import { Label } from '@/components/ui/label'

interface TransporterSelectProps {
  value?: string
  onChange?: (value: string) => void
  disabled?: boolean
  error?: string
}

export default function TransporterSelect({ value, onChange, disabled, error }: TransporterSelectProps) {
  const [transporters, setTransporters] = useState<ITransporterBase[]>([])
  const [loading, setLoading] = useState(false)
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [manageModalOpen, setManageModalOpen] = useState(false)
  const [newTransporterName, setNewTransporterName] = useState('')
  const [editingTransporter, setEditingTransporter] = useState<ITransporterBase | null>(null)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [suggestions, setSuggestions] = useState<ITransporterBase[]>([])

  // Fetch transporters
  const fetchTransporters = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/transporters')
      if (!response.ok) throw new Error('Failed to fetch transporters')
      const data = await response.json()
      setTransporters(data)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to load transporters')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTransporters()
  }, [])

  // Add new transporter
  const handleAddTransporter = async () => {
    if (!newTransporterName.trim()) {
      toast.error('Please enter a transporter name')
      return
    }

    try {
      const response = await fetch('/api/transporters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newTransporterName.trim() }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to add transporter')
      }

      const newTransporter = await response.json()
      setTransporters([...transporters, newTransporter])
      toast.success('Transporter added successfully')
      setAddModalOpen(false)
      setNewTransporterName('')
      
      // Select the newly added transporter
      onChange?.(newTransporter.name)
    } catch (error: any) {
      toast.error(error.message)
    }
  }

  // Edit transporter
  const handleEditTransporter = async () => {
    if (!editingTransporter || !editingTransporter.name.trim()) {
      toast.error('Please enter a transporter name')
      return
    }

    try {
      const response = await fetch('/api/transporters', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingTransporter._id,
          name: editingTransporter.name.trim(),
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to update transporter')
      }

      const updatedTransporter = await response.json()
      setTransporters(transporters.map((t: ITransporterBase) => 
        t._id?.toString() === updatedTransporter._id.toString() ? updatedTransporter : t
      ))
      toast.success('Transporter updated successfully')
      setEditModalOpen(false)
      setEditingTransporter(null)

      // Update selected value if it was the edited transporter
      if (value === editingTransporter.name) {
        onChange?.(updatedTransporter.name)
      }
    } catch (error: any) {
      toast.error(error.message)
    }
  }

  // Delete transporter
  const handleDeleteTransporter = async (id: string) => {
    try {
      const response = await fetch(`/api/transporters?id=${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to delete transporter')
      }

      setTransporters(transporters.filter((t: ITransporterBase) => t._id?.toString() !== id))
      toast.success('Transporter deleted successfully')

      // Clear selection if deleted transporter was selected
      const deletedTransporter = transporters.find((t: ITransporterBase) => t._id?.toString() === id)
      if (deletedTransporter && value === deletedTransporter.name) {
        onChange?.('')
      }
    } catch (error: any) {
      toast.error(error.message)
    }
  }

  const filteredTransporters = transporters.filter((t: ITransporterBase) =>
    t.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  async function handleSearch(query: string) {
    try {
      setLoading(true)
      const response = await fetch(`/api/transporters/search?q=${encodeURIComponent(query)}`)
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to search transporters')
      }

      const data = await response.json()
      setSuggestions(data)
    } catch (error) {
      console.error('Error searching transporters:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to search transporters')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex gap-2">
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger className={`w-[200px] ${error ? 'border-red-500' : ''}`}>
          <SelectValue placeholder="Select transporter" />
        </SelectTrigger>
        <SelectContent>
          {transporters.map((transporter: ITransporterBase) => (
            <SelectItem key={transporter._id?.toString()} value={transporter.name}>
              {transporter.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className="h-10 w-10"
            disabled={disabled}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Transporter</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="transporterName">Transporter Name</Label>
              <Input
                id="transporterName"
                value={newTransporterName}
                onChange={(e) => setNewTransporterName(e.target.value)}
                className="mt-1"
              />
            </div>
            <div className="flex justify-end">
              <Button onClick={handleAddTransporter}>Add Transporter</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={manageModalOpen} onOpenChange={setManageModalOpen}>
        <DialogTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className="h-10 w-10"
            disabled={disabled}
          >
            <Settings className="h-4 w-4" />
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Manage Transporters</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search transporters..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
              <Button
                variant="outline"
                onClick={() => {
                  setAddModalOpen(true)
                  setManageModalOpen(false)
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add New
              </Button>
            </div>
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead className="w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTransporters.map((transporter) => (
                    <TableRow key={transporter._id?.toString()}>
                      <TableCell>{transporter.name}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => {
                              setEditingTransporter(transporter)
                              setEditModalOpen(true)
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-red-600 hover:text-red-700"
                            onClick={() => handleDeleteTransporter(transporter._id?.toString() || '')}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Transporter</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              placeholder="Enter transporter name"
              value={editingTransporter?.name || ''}
              onChange={(e: ChangeEvent<HTMLInputElement>) => 
                setEditingTransporter(prev => prev ? { ...prev, name: e.target.value } : null)
              }
            />
            <Button onClick={handleEditTransporter} disabled={loading}>
              Update Transporter
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
} 