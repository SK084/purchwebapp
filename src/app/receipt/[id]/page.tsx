'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useSearchParams } from 'next/navigation';
import { Receipt } from '@/types/receipt';
import { toast } from 'react-hot-toast';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import Link from 'next/link';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';

export default function ViewReceiptPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setIsLoading(false);
      setError('Receipt ID is missing.');
      return;
    }

    const fetchReceipt = async () => {
      try {
        setIsLoading(true);
        const response = await fetch(`/api/receipts/${id}`);
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.details || 'Failed to fetch receipt');
        }
        const data: Receipt = await response.json();
        setReceipt(data);
      } catch (err) {
        console.error('Error fetching receipt:', err);
        setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
        toast.error('Failed to load receipt details.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchReceipt();
  }, [id]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error || !receipt) {
    const returnUrl = searchParams.get('returnTo') || '/receipt';
    return (
      <div className="max-w-2xl mx-auto p-6 bg-white shadow rounded-lg mt-8 text-center">
        <h1 className="text-2xl font-bold mb-4 text-red-600">Error</h1>
        <p className="text-gray-700">{error || 'Receipt not found or could not be loaded.'}</p>
        <Link href={returnUrl} className="mt-4 inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-800">
          <ArrowLeftIcon className="mr-2 h-5 w-5" /> Back
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white shadow rounded-lg mt-8">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <Link
            href={searchParams.get('returnTo') || '/receipt'}
            className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 mb-2"
          >
            <ArrowLeftIcon className="mr-2 h-5 w-5" /> Back
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Receipt Details</h1>
          <p className="mt-1 text-sm text-gray-500">
            Receipt No: {receipt.receiptNo}
          </p>
        </div>
        <span className={`px-3 py-1 inline-flex text-sm leading-5 font-semibold rounded-full ${
            receipt.status === 'Completed' ? 'bg-green-100 text-green-800' :
            receipt.status === 'Partial' ? 'bg-blue-100 text-blue-800' :
            'bg-yellow-100 text-yellow-800'
          }`}>
          {receipt.status}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h2 className="text-lg font-medium text-gray-900 mb-4">Receipt Information</h2>
          <dl className="space-y-4">
            <div>
              <dt className="text-sm font-medium text-gray-500">Vendor</dt>
              <dd className="mt-1 text-sm text-gray-900">{receipt.vendor.vendorName}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Total Amount</dt>
              <dd className="mt-1 text-sm text-gray-900">₹{receipt.totalAmount.toLocaleString('en-IN')}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Receipt Date</dt>
              <dd className="mt-1 text-sm text-gray-900">{new Date(receipt.receiptDate).toLocaleDateString('en-GB')}</dd>
            </div>
            {receipt.dispatchId && (
              <div>
                <dt className="text-sm font-medium text-gray-500">Related Dispatch ID</dt>
                <dd className="mt-1 text-sm text-gray-900">{receipt.dispatchId}</dd>
              </div>
            )}
            {receipt.notes && (
              <div>
                <dt className="text-sm font-medium text-gray-500">Notes</dt>
                <dd className="mt-1 text-sm text-gray-900">{receipt.notes}</dd>
              </div>
            )}
          </dl>
        </div>

        <div>
          <h2 className="text-lg font-medium text-gray-900 mb-4">Materials Received</h2>
          {receipt.materials && receipt.materials.length > 0 ? (
            <ul className="space-y-2">
              {receipt.materials.map((item, idx) => (
                <li key={idx} className="text-sm text-gray-900">
                  {item.name}: {item.quantity} {item.unit}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-500">No materials listed.</p>
          )}

          {receipt.qualityCheck && (
            <div className="mt-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Quality Check</h3>
              <dl className="space-y-4">
                <div>
                  <dt className="text-sm font-medium text-gray-500">Status</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {receipt.qualityCheck.passed ? 'Passed' : 'Failed'}
                  </dd>
                </div>
                {receipt.qualityCheck.comments && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Comments</dt>
                    <dd className="mt-1 text-sm text-gray-900">{receipt.qualityCheck.comments}</dd>
                  </div>
                )}
                {receipt.qualityCheck.checkedBy && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Checked By</dt>
                    <dd className="mt-1 text-sm text-gray-900">{receipt.qualityCheck.checkedBy}</dd>
                  </div>
                )}
                {receipt.qualityCheck.checkedAt && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Checked At</dt>
                    <dd className="mt-1 text-sm text-gray-900">{new Date(receipt.qualityCheck.checkedAt).toLocaleString()}</dd>
                  </div>
                )}
              </dl>
            </div>
          )}
        </div>
      </div>
    </div>
  );
} 