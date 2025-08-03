'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'react-hot-toast'

interface AddArcDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export default function AddArcDialog({
  open,
  onOpenChange,
  onSuccess,
}: AddArcDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    material: '',
    arcDate: '',
    season: '',
  })
  const [file, setFile] = useState<File | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      setIsSubmitting(true)

      if (!formData.material || !formData.arcDate || !formData.season) {
        toast.error('Please fill in all required fields')
        return
      }

      // Create form data for file upload
      const submitData = new FormData()
      submitData.append('material', formData.material)
      submitData.append('arcDate', formData.arcDate)
      submitData.append('season', formData.season)
      if (file) {
        submitData.append('document', file)
      }

      const response = await fetch('/api/arcs', {
        method: 'POST',
        body: submitData,
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || 'Failed to create ARC')
      }

      toast.success('ARC created successfully')
      onSuccess()
      handleClose()
    } catch (error) {
      console.error('Error creating ARC:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to create ARC')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleClose = () => {
    setFormData({
      material: '',
      arcDate: '',
      season: '',
    })
    setFile(null)
    onOpenChange(false)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      setFile(selectedFile)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add New ARC</DialogTitle>
          <DialogDescription>
            Create a new Annual Rate Contract by filling out the form below.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="material">Material</Label>
            <Input
              id="material"
              value={formData.material}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, material: e.target.value }))
              }
              placeholder="Enter material name"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="arcDate">ARC Date</Label>
            <Input
              id="arcDate"
              type="date"
              value={formData.arcDate}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, arcDate: e.target.value }))
              }
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="season">Season</Label>
            <Input
              id="season"
              value={formData.season}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, season: e.target.value }))
              }
              placeholder="Enter season"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="document">Document</Label>
            <Input
              id="document"
              type="file"
              onChange={handleFileChange}
              className="cursor-pointer"
              accept=".pdf,.doc,.docx,.xls,.xlsx"
            />
            <p className="text-sm text-muted-foreground">
              Supported formats: PDF, Word, Excel
            </p>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Creating...' : 'Create ARC'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
} 