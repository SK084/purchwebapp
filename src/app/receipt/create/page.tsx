'use client';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { toast } from 'react-hot-toast';
import Link from 'next/link';
import { ChevronLeftIcon } from '@heroicons/react/24/outline';
import { ReceiptForm } from '@/components/receipt/ReceiptForm';
import { IMaterialDispatch } from '@/types/material-dispatch';
import LoadingSpinner from '@/components/common/LoadingSpinner';

export default function AddReceiptPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const dispatchId = searchParams.get('dispatchId');
  const [dispatch, setDispatch] = useState<IMaterialDispatch | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!session) {
      toast.error('Please log in to create receipts');
      router.push('/auth/signin');
      return;
    }

    if (!dispatchId) {
      toast.error('Dispatch ID is required');
      router.push('/dispatch');
      return;
    }

    const fetchDispatch = async () => {
      try {
        const response = await fetch(`/api/material-dispatches/${dispatchId}`);
        if (!response.ok) {
          throw new Error('Failed to fetch dispatch');
        }
        const data = await response.json();
        setDispatch(data);
      } catch (error) {
        console.error('Error fetching dispatch:', error);
        toast.error('Failed to load dispatch data');
        router.push('/dispatch');
      } finally {
        setIsLoading(false);
      }
    };

    fetchDispatch();
  }, [dispatchId, router, session]);

  const handleSubmit = async (data: any) => {
    try {
      setIsSubmitting(true);
      const response = await fetch('/api/receipts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, dispatchId }),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || errorData.details || 'Failed to create receipt');
      }

      toast.success('Receipt created successfully');
      router.push('/receipt');
    } catch (error) {
      console.error('Error creating receipt:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create receipt');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!session) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!dispatch) {
    return null;
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-6">
        <Link
          href="/dispatch"
          className="flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-800"
        >
          <ChevronLeftIcon className="mr-2 h-5 w-5" />
          Back to Dispatches
        </Link>
      </div>
      
      <div className="bg-white shadow rounded-lg">
        <div className="px-6 py-4 border-b border-gray-200">
          <h1 className="text-2xl font-bold text-gray-900">Create Receipt for Dispatch</h1>
          <p className="mt-1 text-sm text-gray-500">
            Create a receipt for dispatch #{dispatch.docketNo}
          </p>
        </div>
        
        <div className="p-6">
          <ReceiptForm
            dispatch={dispatch}
            userName={session.user?.name || ''}
            onSubmit={handleSubmit}
            isLoading={isSubmitting}
          />
        </div>
      </div>
    </div>
  );
} 