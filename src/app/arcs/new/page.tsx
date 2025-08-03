'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'react-hot-toast'
import ArcForm from '@/components/arcs/ArcForm'
import { ItemGroupFormState } from '@/types/arc'

export default function CreateArcPage() {
  const router = useRouter()

  const handleSubmit = async (formData: { itemGroups: ItemGroupFormState[], arcDate: string, season: string }, files: File[]) => {
    const submitData = new FormData()
    submitData.append('arcDate', formData.arcDate)
    submitData.append('season', formData.season)
    submitData.append('itemGroups', JSON.stringify(formData.itemGroups))
    
    files.forEach(file => {
      submitData.append('documents', file)
    })

    try {
      const response = await fetch('/api/arcs', {
        method: 'POST',
        body: submitData
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.message || 'Failed to create ARC')
      }

      toast.success('ARC created successfully')
      router.push('/arcs')
      router.refresh()
    } catch (error) {
      console.error('Error creating ARC:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to create ARC')
      throw error
    }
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
          <CardTitle>Create New ARC</CardTitle>
        </CardHeader>
        <CardContent>
          <ArcForm
            onSubmit={handleSubmit}
            onCancel={() => router.back()}
            submitButtonText="Create ARC"
            formTitle="Create New ARC"
            formDescription="Fill in the details to create a new Annual Rate Contract."
          />
        </CardContent>
      </Card>
    </div>
  )
} 