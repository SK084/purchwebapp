'use client'

import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { toast } from 'react-hot-toast'

interface Arc {
  id: string
  serialNo: number
  material: string
  season: string
  document?: string
  fileName?: string
  fileType?: string
  createdAt: string
  updatedAt: string
}

interface DeleteArcDialogProps {
  arc: Arc
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export default function DeleteArcDialog({
  arc,
  open,
  onOpenChange,
  onSuccess,
}: DeleteArcDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    try {
      if (!arc?.id) {
        throw new Error('Invalid ARC ID')
      }

      setIsDeleting(true)

      const response = await fetch(`/api/arcs/${arc.id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || 'Failed to delete ARC')
      }

      toast.success('ARC deleted successfully')
      onSuccess()
      onOpenChange(false)
    } catch (error) {
      console.error('Error deleting ARC:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to delete ARC')
    } finally {
      setIsDeleting(false)
    }
  }

  // Don't render the dialog if arc is not defined
  if (!arc) {
    return null
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete ARC</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete this ARC? This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold mb-1">S.No</h4>
              <p>{arc.serialNo}</p>
            </div>
            <div>
              <h4 className="font-semibold mb-1">Material</h4>
              <p>{arc.material}</p>
            </div>
            <div>
              <h4 className="font-semibold mb-1">Season</h4>
              <p>{arc.season}</p>
            </div>
            {arc.fileName && (
              <div>
                <h4 className="font-semibold mb-1">Document</h4>
                <p>{arc.fileName}</p>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting || !arc.id}
            >
              {isDeleting ? 'Deleting...' : 'Delete ARC'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
} 