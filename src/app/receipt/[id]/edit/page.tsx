'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { toast } from 'react-hot-toast';
import Link from 'next/link';
import { ChevronLeftIcon } from '@heroicons/react/24/outline';
import { ReceiptForm } from '@/components/receipt/ReceiptForm';
import { IReceipt } from '@/models/Receipt';
import { IMaterialDispatch } from '@/types/material-dispatch';
import LoadingSpinner from '@/components/common/LoadingSpinner';

export default function EditReceiptPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const params = useParams();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const [receipt, setReceipt] = useState<IReceipt | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!session) {
      toast.error('Please log in to edit receipts');
      router.push('/auth/signin');
      return;
    }

    if (!id) {
      toast.error('Receipt ID is required');
      router.push('/receipt');
      return;
    }

    const fetchReceipt = async () => {
      try {
        const response = await fetch(`/api/receipts/${id}`);
        if (!response.ok) {
          throw new Error('Failed to fetch receipt');
        }
        const data = await response.json();
        setReceipt(data);
      } catch (error) {
        console.error('Error fetching receipt:', error);
        toast.error('Failed to load receipt data');
        router.push('/receipt');
      } finally {
        setIsLoading(false);
      }
    };

    fetchReceipt();
  }, [id, router, session]);

  const handleSubmit = async (data: any) => {
    try {
      setIsSubmitting(true);
      const response = await fetch(`/api/receipts/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || errorData.details || 'Failed to update receipt');
      }

      toast.success('Receipt updated successfully');
      router.push('/receipt');
    } catch (error) {
      console.error('Error updating receipt:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to update receipt');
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

  if (!receipt) {
    return null;
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-6">
        <Link
          href="/receipt"
          className="flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-800"
        >
          <ChevronLeftIcon className="mr-2 h-5 w-5" />
          Back to Receipts
        </Link>
      </div>
      
      <div className="bg-white shadow rounded-lg">
        <div className="px-6 py-4 border-b border-gray-200">
          <h1 className="text-2xl font-bold text-gray-900">Edit Receipt</h1>
          <p className="mt-1 text-sm text-gray-500">
            Edit receipt #{receipt.grnNumber}
          </p>
        </div>
        
        <div className="p-6">
          <ReceiptForm
            dispatch={receipt.materialDispatch as IMaterialDispatch}
            userName={receipt.receivedBy}
            onSubmit={handleSubmit}
            isLoading={isSubmitting}
            initialData={{
              grnNumber: receipt.grnNumber,
              receivedBy: receipt.receivedBy,
              receivedDate: new Date(receipt.receivedDate).toISOString().split('T')[0],
              items: receipt.items.map(item => ({
                materialId: item.name,
                name: item.name,
                receivedQuantity: item.quantity,
                unit: item.unit,
                remarks: ''
              }))
            }}
          />
        </div>
      </div>
    </div>
  );
} 