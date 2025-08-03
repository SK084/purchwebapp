'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { toast } from 'react-hot-toast';
import Link from 'next/link';
import { ChevronLeftIcon, PrinterIcon } from '@heroicons/react/24/outline';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import { IMaterialDispatch } from '@/types/material-dispatch';
import { DispatchReportView } from '@/components/reports/DispatchReportView'; 
import { PurchaseOrderStatus } from '@/types/purchase-order';

interface IVendor {
  _id: string;
  vendorName: string;
}

export default function MaterialDispatchReportPage() {
  const router = useRouter();
  const { data: session, status: authStatus } = useSession();
  const [dispatches, setDispatches] = useState<IMaterialDispatch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [vendors, setVendors] = useState<IVendor[]>([]);
  const [selectedVendor, setSelectedVendor] = useState<string>('');
  const [transporterName, setTransporterName] = useState<string>('');
  const [poNumberFilter, setPoNumberFilter] = useState<string>('');
  const [selectedPoStatus, setSelectedPoStatus] = useState<string>('');

  const poStatuses: PurchaseOrderStatus[] = ['Draft', 'Pending', 'Approved', 'Rejected', 'Completed'];

  const fetchVendors = useCallback(async () => {
    try {
      const response = await fetch('/api/suppliers');
      if (!response.ok) {
        throw new Error('Failed to fetch vendors');
      }
      const data = await response.json();
      setVendors(data);
    } catch (err) {
      console.error("Failed to fetch vendors:", err);
      toast.error('Could not load vendors for filtering.');
      setVendors([]);
    }
  }, []);

  const fetchDispatches = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    if (selectedVendor) params.append('vendorId', selectedVendor);
    if (transporterName) params.append('transporterName', transporterName.trim());
    if (poNumberFilter) params.append('poNumber', poNumberFilter.trim());
    if (selectedPoStatus) params.append('poStatus', selectedPoStatus);

    const apiUrl = `/api/reports/dispatches?${params.toString()}`;

    try {
      const response = await fetch(apiUrl, {
        headers: { 'Cache-Control': 'no-cache' },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || errorData.message || 'Failed to fetch dispatch report data');
      }
      const data = await response.json();
      setDispatches(data);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
      setError(errorMessage);
      toast.error(`Failed to load report: ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  }, [startDate, endDate, selectedVendor, transporterName, poNumberFilter, selectedPoStatus]);

  useEffect(() => {
    if (authStatus === 'authenticated') {
      fetchDispatches();
      fetchVendors();
    } else if (authStatus === 'unauthenticated') {
      toast.error('Please log in to view reports.');
      router.push('/auth/signin');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps 
  }, [authStatus, router]);

  const handlePrint = () => {
    window.print();
  };

  if (authStatus === 'loading' || (isLoading && dispatches.length === 0 && !error)) {
    return (
      <div className="flex justify-center items-center min-h-[calc(100vh-200px)]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-6 sm:py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col sm:flex-row justify-between items-center gap-4 print:hidden">
          <div>
            <Link
              href="/reports"
              className="flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-800 mb-2"
            >
              <ChevronLeftIcon className="mr-2 h-5 w-5" />
              Back to Reports
            </Link>
            <h1 className="text-2xl font-semibold text-gray-900">Material Dispatch Report</h1>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-x-1.5 rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <PrinterIcon className="-ml-0.5 h-5 w-5" aria-hidden="true" />
              Print Report
            </button>
          </div>
        </div>

        <div className="mb-6 p-4 bg-white shadow rounded-lg print:hidden">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 items-end">
            <div>
              <label htmlFor="startDate" className="block text-sm font-medium text-gray-700">
                Start Date
              </label>
              <input
                type="date"
                id="startDate"
                name="startDate"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
              />
            </div>
            <div>
              <label htmlFor="endDate" className="block text-sm font-medium text-gray-700">
                End Date
              </label>
              <input
                type="date"
                id="endDate"
                name="endDate"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
              />
            </div>
            <div>
              <label htmlFor="vendor" className="block text-sm font-medium text-gray-700">
                Vendor
              </label>
              <select
                id="vendor"
                name="vendor"
                value={selectedVendor}
                onChange={(e) => setSelectedVendor(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
              >
                <option value="">All Vendors</option>
                {vendors.map((vendor) => (
                  <option key={vendor._id} value={vendor._id}>
                    {vendor.vendorName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="transporterName" className="block text-sm font-medium text-gray-700">
                Transporter
              </label>
              <input
                type="text"
                id="transporterName"
                name="transporterName"
                value={transporterName}
                onChange={(e) => setTransporterName(e.target.value)}
                placeholder="Enter transporter name"
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
              />
            </div>
            <div>
              <label htmlFor="poNumberFilter" className="block text-sm font-medium text-gray-700">
                PO Number
              </label>
              <input
                type="text"
                id="poNumberFilter"
                name="poNumberFilter"
                value={poNumberFilter}
                onChange={(e) => setPoNumberFilter(e.target.value)}
                placeholder="Enter PO number"
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
              />
            </div>
            <div>
              <label htmlFor="poStatus" className="block text-sm font-medium text-gray-700">
                PO Status
              </label>
              <select
                id="poStatus"
                name="poStatus"
                value={selectedPoStatus}
                onChange={(e) => setSelectedPoStatus(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
              >
                <option value="">All Statuses</option>
                {poStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
            <div></div>
            <div>
              <button
                onClick={() => fetchDispatches()}
                disabled={isLoading}
                className="w-full items-center justify-center rounded-md bg-green-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-green-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 disabled:opacity-50"
              >
                {isLoading ? <LoadingSpinner size="sm" /> : 'Apply Filters'}
              </button>
            </div>
          </div>
        </div>

        {isLoading && dispatches.length === 0 && error && (
           <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md my-4">
            <p className="font-bold">Error loading initial report:</p>
            <p>{error}</p>
          </div>
        )}
        {isLoading && dispatches.length > 0 && (
          <div className="text-center py-4">
            <LoadingSpinner size="md" /> <p>Refreshing data...</p>
          </div>
        )}
        {!isLoading && error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md my-4">
            <p className="font-bold">Error loading report:</p>
            <p>{error}</p>
            <button onClick={() => fetchDispatches()} className="mt-2 text-sm text-red-600 hover:underline">Try again</button>
          </div>
        )}
        {!isLoading && !error && (
          <DispatchReportView dispatches={dispatches} />
        )}
        {!isLoading && !error && dispatches.length === 0 && (
            <div className="text-center py-10 bg-white shadow sm:rounded-lg mt-4">
                 <p className="text-lg text-gray-500">No dispatch data found for the selected criteria.</p>
            </div>
        )}
      </div>
    </div>
  );
} 