'use client'

import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'react-hot-toast'

interface Arc {
  id: string
  serialNo: number
  material: string
  arcDate: string
  season: string
  document?: string
  fileName?: string
  fileType?: string
  createdAt: string
  updatedAt: string
}

interface EditArcDialogProps {
  arc: Arc
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export default function EditArcDialog({
  arc,
  open,
  onOpenChange,
  onSuccess,
}: EditArcDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    material: arc?.material || '',
    arcDate: arc?.arcDate || '',
    season: arc?.season || '',
  })
  const [file, setFile] = useState<File | null>(null)

  useEffect(() => {
    if (arc) {
    setFormData({
      material: arc.material,
      arcDate: arc.arcDate || '',
      season: arc.season,
    })
    }
  }, [arc])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      if (!arc || !arc.id || String(arc.id) === "undefined") {
        toast.error('Invalid ARC ID. Cannot update.')
        setIsSubmitting(false)
        return
      }
      setIsSubmitting(true)

      if (!formData.material || !formData.arcDate || !formData.season) {
        toast.error('Please fill in all required fields')
        setIsSubmitting(false)
        return
      }

      const submitData = new FormData()
      submitData.append('material', formData.material)
      submitData.append('arcDate', formData.arcDate)
      submitData.append('season', formData.season)
      if (file) {
        submitData.append('document', file)
      }

      const response = await fetch(`/api/arcs/${arc.id}`, {
        method: 'PUT',
        body: submitData,
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to update ARC')
      }

      toast.success('ARC updated successfully')
      onSuccess()
      handleClose()
    } catch (error) {
      console.error('Error updating ARC:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to update ARC')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleClose = () => {
    setFile(null)
    onOpenChange(false)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      setFile(selectedFile)
    }
  }

  if (!arc) {
    return null
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit ARC</DialogTitle>
          <DialogDescription>
            Update the Annual Rate Contract details below.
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
            {arc.fileName && !file && (
              <p className="text-sm text-muted-foreground">
                Current file: {arc.fileName}
              </p>
            )}
            <p className="text-sm text-muted-foreground">
              Supported formats: PDF, Word, Excel
            </p>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || !arc?.id || String(arc?.id) === 'undefined'}>
              {isSubmitting ? 'Updating...' : 'Update ARC'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
} 