'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'react-hot-toast'
import ArcForm from '@/components/arcs/ArcForm'
import { Arc, ItemGroupFormState } from '@/types/arc'

interface EditArcPageProps {
  params: {
    id: string
  }
}

export default function EditArcPage({ params }: EditArcPageProps) {
  const router = useRouter()
  const [arc, setArc] = useState<Arc | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchArc = async () => {
      try {
        const response = await fetch(`/api/arcs/${params.id}`)
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}))
          throw new Error(errorData.message || 'Failed to fetch ARC')
        }
        const data = await response.json()
        setArc(data)
      } catch (error) {
        console.error('Error fetching ARC:', error)
        toast.error(error instanceof Error ? error.message : 'Failed to fetch ARC')
      } finally {
        setIsLoading(false)
      }
    }

    fetchArc()
  }, [params.id])

  const handleSubmit = async (formData: { itemGroups: ItemGroupFormState[], arcDate: string, season: string }, files: File[]) => {
    if (!arc?._id) {
      toast.error('Cannot update ARC: ID is missing')
      return
    }

    const submitData = new FormData()
    submitData.append('arcDate', formData.arcDate)
    submitData.append('season', formData.season)
    submitData.append('itemGroups', JSON.stringify(formData.itemGroups))
    
    // Keep existing documents that weren't removed
    if (arc.documents) {
      submitData.append('existingDocuments', JSON.stringify(arc.documents))
    }
    
    // Add new files
    files.forEach(file => {
      submitData.append('documents', file)
    })

    try {
      const response = await fetch(`/api/arcs/${arc._id}`, {
        method: 'PUT',
        body: submitData
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.message || 'Failed to update ARC')
      }

      toast.success('ARC updated successfully')
      router.push('/arcs')
      router.refresh()
    } catch (error) {
      console.error('Error updating ARC:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to update ARC')
      throw error
    }
  }

  if (isLoading) {
    return (
      <div className="container mx-auto py-6">
        <div className="text-center">
          <p className="text-gray-500">Loading ARC...</p>
        </div>
      </div>
    )
  }

  if (!arc) {
    return (
      <div className="container mx-auto py-6">
        <div className="text-center">
          <p className="text-red-500">ARC not found</p>
          <Button
            variant="ghost"
            onClick={() => router.push('/arcs')}
            className="mt-4"
          >
            Return to ARCs
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="flex items-center gap-2"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Back to ARCs
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Edit ARC</CardTitle>
        </CardHeader>
        <CardContent>
          <ArcForm
            initialData={arc}
            onSubmit={handleSubmit}
            onCancel={() => router.back()}
            submitButtonText="Update ARC"
            formTitle="Edit ARC"
            formDescription="Modify the details of the Annual Rate Contract."
          />
        </CardContent>
      </Card>
    </div>
  )
} 