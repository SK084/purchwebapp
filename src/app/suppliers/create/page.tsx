'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import SupplierForm from '@/components/suppliers/SupplierForm'
import { useSession } from 'next-auth/react'
import { toast } from 'react-hot-toast'
import { Button } from '@/components/ui/button'

const LoadingOverlay = () => (
  <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
    <div className="bg-white p-6 rounded-lg shadow-xl">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
      <p className="mt-4 text-gray-700 text-center">Creating supplier...</p>
    </div>
  </div>
)

export default function CreateSupplierPage() {
  const router = useRouter()
  const { data: session, status } = useSession()

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
    }
  }, [status, router])

  const handleSubmit = async (data: any) => {
    try {
      const response = await fetch('/api/suppliers', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        credentials: 'same-origin',
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        let errorMessage = `Failed to create supplier (Status ${response.status})`
        try {
          const contentType = response.headers.get('content-type')
          const responseData = contentType?.includes('application/json') 
            ? await response.json()
            : await response.text()
          
          errorMessage = typeof responseData === 'string' 
            ? responseData 
            : responseData.error || responseData.message || errorMessage
        } catch (e) {
          console.error('Error parsing response:', e)
        }
        throw new Error(errorMessage)
      }

      toast.success('Supplier created successfully')
      router.push('/suppliers')
      router.refresh()
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create supplier'
      toast.error(errorMessage)
      throw err
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="md:flex md:items-center md:justify-between mb-6">
          <div className="flex-1 min-w-0">
            <h2 className="text-2xl font-bold leading-7 text-gray-900 sm:text-3xl sm:truncate">
              Create Supplier
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Add a new supplier to your system.
            </p>
          </div>
          <div className="mt-4 flex md:mt-0 md:ml-4">
            <Button
              asChild
              variant="outline"
              className="inline-flex items-center"
            >
              <Link href="/suppliers">
                <ArrowLeftIcon className="-ml-1 mr-2 h-5 w-5" aria-hidden="true" />
                Back to Suppliers
              </Link>
            </Button>
          </div>
        </div>

        <div className="bg-white shadow-sm rounded-lg p-6">
          <SupplierForm onSubmit={handleSubmit} />
        </div>
      </div>
    </div>
  )
}