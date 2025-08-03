'use client'

import { useState, useEffect } from 'react'
import { IARC } from '@/models/Arc'
import ArcList from '@/components/arcs/ArcList'
import ArcForm from '@/components/arcs/ArcForm'
import ViewArcDialog from '@/components/arcs/ViewArcDialog'
import { PlusIcon } from '@heroicons/react/24/outline'
import { toast } from 'react-hot-toast'

export default function ArcsPage() {
  const [isCreating, setIsCreating] = useState(false)
  const [selectedArc, setSelectedArc] = useState<IARC | null>(null)
  const [arcs, setArcs] = useState<IARC[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [viewingArc, setViewingArc] = useState<IARC | null>(null)
  const [deletedArcs, setDeletedArcs] = useState<Map<string, IARC>>(new Map())

  // Fetch ARCs on component mount
  useEffect(() => {
    fetchArcs()
  }, [])

  const fetchArcs = async () => {
    try {
      const response = await fetch('/api/arcs')
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to fetch ARCs')
      }
      const contentType = response.headers.get('content-type')
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Invalid response format. Expected JSON.')
      }
      const data = await response.json()
      console.log('Fetched ARCs:', data) // Debug log
      if (!Array.isArray(data)) {
        throw new Error('Invalid response format. Expected an array of ARCs.')
      }
      setArcs(data)
    } catch (error) {
      console.error('Error fetching ARCs:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to load ARCs')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreateArc = async (data: Partial<IARC>) => {
    try {
      // Format the data for the API
      const formattedData = {
        materialGroup: data.materialGroup,
        suppliers: data.suppliers || [],
        validFrom: data.validFrom,
        validTo: data.validTo,
        attachmentUrl: data.attachmentUrl,
        attachmentName: data.attachmentName,
        status: data.status || 'active'
      }

      const response = await fetch('/api/arcs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formattedData),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to create ARC')
      }

      const newArc = await response.json()
      setArcs((prev) => [...prev, newArc])
      setIsCreating(false)
      toast.success('ARC created successfully')
    } catch (error) {
      console.error('Failed to create ARC:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to create ARC')
    }
  }

  const handleUpdateArc = async (data: Partial<IARC>) => {
    if (!selectedArc?._id) return

    try {
      const formattedData = {
        ...data,
        status: data.status || selectedArc.status
      }

      const response = await fetch(`/api/arcs/${selectedArc._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formattedData),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to update ARC')
      }

      const updatedArc = await response.json()
      setArcs((prev) =>
        prev.map((arc) => (arc._id === selectedArc._id ? updatedArc : arc))
      )
      setSelectedArc(null)
      toast.success('ARC updated successfully')
    } catch (error) {
      console.error('Failed to update ARC:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to update ARC')
    }
  }

  const handleDeleteArc = async (arc: IARC) => {
    if (!arc._id) return

    // Store the arc before deletion for potential undo
    setDeletedArcs(prev => {
      const newMap = new Map(prev)
      newMap.set(arc._id!, arc)
      return newMap
    })

    // Remove from UI immediately for better UX
    setArcs((prev) => prev.filter((a) => a._id !== arc._id))
  }

  const handleUndoDelete = async (arc: IARC) => {
    if (!arc._id) return

    try {
      // Remove from deleted arcs
      setDeletedArcs(prev => {
        const newMap = new Map(prev)
        newMap.delete(arc._id!)
        return newMap
      })

      // Add back to UI
      setArcs(prev => [...prev, arc])
      toast.success('ARC restored successfully')
    } catch (error) {
      console.error('Failed to restore ARC:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to restore ARC')
    }
  }

  // Effect to handle actual deletion after undo window expires
  useEffect(() => {
    const timeouts = new Map<string, NodeJS.Timeout>()

    deletedArcs.forEach((arc, id) => {
      if (!timeouts.has(id)) {
        const timeout = setTimeout(async () => {
          try {
            const response = await fetch(`/api/arcs/${id}`, {
              method: 'DELETE',
            })

            if (!response.ok) {
              const errorData = await response.json()
              throw new Error(errorData.error || 'Failed to delete ARC')
            }

            setDeletedArcs(prev => {
              const newMap = new Map(prev)
              newMap.delete(id)
              return newMap
            })
          } catch (error) {
            console.error('Failed to delete ARC:', error)
            toast.error(error instanceof Error ? error.message : 'Failed to delete ARC')
            
            // If deletion fails, restore the ARC
            setArcs(prev => [...prev, arc])
          }
        }, 5000) // 5 second window for undo

        timeouts.set(id, timeout)
      }
    })

    return () => {
      timeouts.forEach(timeout => clearTimeout(timeout))
    }
  }, [deletedArcs])

  const handleViewArc = (arc: IARC) => {
    setViewingArc(arc)
  }

  const isFormVisible = isCreating || selectedArc !== null

  if (isLoading) {
    return (
      <div className="container mx-auto py-6">
        <div className="text-center">
          <p className="text-gray-500">Loading ARCs...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">Annual Rate Contracts</h1>
        <button
          onClick={() => setIsCreating(true)}
          className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        >
          <PlusIcon className="h-5 w-5 mr-2" />
          New ARC
        </button>
      </div>

      {isFormVisible ? (
        <ArcForm
          arc={selectedArc || undefined}
          onSubmit={selectedArc ? handleUpdateArc : handleCreateArc}
          onCancel={() => {
            setIsCreating(false)
            setSelectedArc(null)
          }}
        />
      ) : (
        <>
          <ArcList
            arcs={arcs}
            onEdit={setSelectedArc}
            onDelete={handleDeleteArc}
            onUndoDelete={handleUndoDelete}
            onView={handleViewArc}
          />
          {viewingArc && (
            <ViewArcDialog
              arc={viewingArc}
              open={!!viewingArc}
              onOpenChange={(open) => !open && setViewingArc(null)}
            />
          )}
        </>
      )}
    </div>
  )
} 