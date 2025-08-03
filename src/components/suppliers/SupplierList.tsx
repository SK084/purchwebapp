'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { PencilIcon, TrashIcon, ChevronUpDownIcon } from '@heroicons/react/24/outline'
import { ISupplier } from '@/models/Supplier'
import { format } from 'date-fns'
import SupplierModal from './SupplierModal'
import DeleteConfirmationModal from '@/components/common/DeleteConfirmationModal'
import SupplierStats from './SupplierStats'
import SupplierFilters from './SupplierFilters'
import SupplierBulkActions from './SupplierBulkActions'
import mongoose from 'mongoose'
import clsx from 'clsx'

interface SortConfig {
  key: string;
  direction: 'asc' | 'desc';
}

interface SearchFilters {
  vendorName: string;
  contactName: string;
  phone: string;
  email: string;
  materialType: string;
  brand: string;
}

interface SupplierListProps {
  suppliers: ISupplier[];
  onEdit?: (supplier: ISupplier) => void;
  onDelete?: (supplier: ISupplier) => void;
  onExport?: (suppliers: ISupplier[]) => void;
  onImport?: (file: File) => Promise<void>;
  onEmailAll?: (suppliers: ISupplier[]) => void;
}

export default function SupplierList({
  suppliers = [],
  onEdit,
  onDelete,
  onExport,
  onImport,
  onEmailAll,
}: SupplierListProps) {
  const router = useRouter()
  const [searchFilters, setSearchFilters] = useState<SearchFilters>({
    vendorName: '',
    contactName: '',
    phone: '',
    email: '',
    materialType: '',
    brand: ''
  })
  const [selectedFilters, setSelectedFilters] = useState<string[]>([])
  const [sortConfig, setSortConfig] = useState<SortConfig>({
    key: 'vendorName',
    direction: 'asc'
  })
  const [selectedSupplier, setSelectedSupplier] = useState<ISupplier | null>(null)
  const [supplierToDelete, setSupplierToDelete] = useState<ISupplier | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [activeFilters, setActiveFilters] = useState<Record<string, string[]>>({})
  const [selectedSuppliers, setSelectedSuppliers] = useState<ISupplier[]>([])
  const [viewMode, setViewMode] = useState<'card' | 'list'>('card')

  // Filter suppliers based on search terms
  const filteredSuppliers = useMemo(() => {
    return suppliers.filter(supplier => {
      const primaryContact = supplier.contactPersons?.[0] || {};
      
      const matchVendorName = supplier.vendorName?.toLowerCase().includes(searchFilters.vendorName.toLowerCase()) || !searchFilters.vendorName;
      const matchContactName = primaryContact.name?.toLowerCase().includes(searchFilters.contactName.toLowerCase()) || !searchFilters.contactName;
      const matchPhone = primaryContact.phone?.toLowerCase().includes(searchFilters.phone.toLowerCase()) || !searchFilters.phone;
      const matchEmail = primaryContact.email?.toLowerCase().includes(searchFilters.email.toLowerCase()) || !searchFilters.email;
      
      // Material type search
      const matchMaterialType = !searchFilters.materialType || (
        supplier.typeOfMaterialSupply?.some(type => 
          type.toLowerCase().includes(searchFilters.materialType.toLowerCase())
        )
      );

      // Brand search
      const matchBrand = !searchFilters.brand || (
        supplier.authorizedBrands?.some(brand => 
          brand.toLowerCase().includes(searchFilters.brand.toLowerCase())
        )
      );

      return matchVendorName && matchContactName && matchPhone && matchEmail && matchMaterialType && matchBrand;
    });
  }, [searchFilters, suppliers]);

  // Sort suppliers
  const sortedSuppliers = useMemo(() => {
    const sorted = [...filteredSuppliers];
    if (sortConfig.key) {
      sorted.sort((a, b) => {
        let aValue: string | undefined;
        let bValue: string | undefined;

        if (sortConfig.key === 'contactPersonName') {
          aValue = a.contactPersons?.[0]?.name;
          bValue = b.contactPersons?.[0]?.name;
        } else if (sortConfig.key === 'contactPersonEmail') {
          aValue = a.contactPersons?.[0]?.email;
          bValue = b.contactPersons?.[0]?.email;
        } else if (sortConfig.key === 'contactPersonPhone') {
          aValue = a.contactPersons?.[0]?.phone;
          bValue = b.contactPersons?.[0]?.phone;
        } else {
          aValue = (a as any)[sortConfig.key]?.toString();
          bValue = (b as any)[sortConfig.key]?.toString();
        }

        if (!aValue) return sortConfig.direction === 'asc' ? 1 : -1;
        if (!bValue) return sortConfig.direction === 'asc' ? -1 : 1;

        return sortConfig.direction === 'asc'
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
    });
    }
    return sorted;
  }, [filteredSuppliers, sortConfig]);

  const handleSort = (key: string) => {
    setSortConfig(current => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const getSortIcon = (key: string) => {
    if (sortConfig.key !== key) return null;
    return sortConfig.direction === 'asc' ? '↑' : '↓';
  };

  const handleView = (supplier: ISupplier) => {
    setSelectedSupplier(supplier)
  }

  const handleCloseModal = () => {
    setSelectedSupplier(null)
  }

  const handleEdit = (id: mongoose.Types.ObjectId | string | undefined) => {
    if (id) {
      router.push(`/suppliers/${id.toString()}/edit`)
    }
  }

  const handleDeleteClick = (supplier: ISupplier) => {
    setSupplierToDelete(supplier)
  }

  const handleDeleteConfirm = async () => {
    if (supplierToDelete && onDelete) {
      setIsDeleting(true)
      try {
        await onDelete(supplierToDelete)
      } finally {
        setIsDeleting(false)
        setSupplierToDelete(null)
      }
    }
  }

  const handleFilterChange = (filters: Record<string, string[]>) => {
    setActiveFilters(filters)
  }

  const handleSelectAll = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedSuppliers(event.target.checked ? sortedSuppliers : [])
  }

  const handleSelectSupplier = (
    supplier: ISupplier,
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (event.target.checked) {
      setSelectedSuppliers([...selectedSuppliers, supplier])
    } else {
      setSelectedSuppliers(
        selectedSuppliers.filter((s) => s._id?.toString() !== supplier._id?.toString())
      )
    }
  }

  const handleBulkDelete = async () => {
    if (onDelete && selectedSuppliers.length > 0) {
      setIsDeleting(true)
      try {
        await Promise.all(selectedSuppliers.map((supplier) => onDelete(supplier)))
        setSelectedSuppliers([])
      } finally {
        setIsDeleting(false)
      }
    }
  }

  const handleBulkExport = () => {
    if (onExport) {
      onExport(selectedSuppliers.length > 0 ? selectedSuppliers : sortedSuppliers)
    }
  }

  const handleBulkEmail = () => {
    if (onEmailAll) {
      onEmailAll(selectedSuppliers)
    }
  }

  return (
    <div className="space-y-6">
      {/* Stats Section */}
      <SupplierStats suppliers={sortedSuppliers} />

      {/* Search and Filters Section */}
      <div className="bg-white rounded-lg shadow-sm p-4">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setViewMode(viewMode === 'card' ? 'list' : 'card')}
              className="flex items-center px-3 py-2 rounded-md text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100"
            >
              <ChevronUpDownIcon className="h-5 w-5 mr-2" />
              {viewMode === 'card' ? 'Switch to List View' : 'Switch to Card View'}
            </button>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-4">
          {/* Basic Info Search */}
          <div className="space-y-4">
            <div className="relative">
              <input
                type="text"
                placeholder="Search vendor name..."
                value={searchFilters.vendorName}
                onChange={(e) => setSearchFilters(prev => ({ ...prev, vendorName: e.target.value }))}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
            </div>

            <div className="relative">
              <input
                type="text"
                placeholder="Search contact name..."
                value={searchFilters.contactName}
                onChange={(e) => setSearchFilters(prev => ({ ...prev, contactName: e.target.value }))}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
            </div>
          </div>

          {/* Contact Info Search */}
          <div className="space-y-4">
            <div className="relative">
              <input
                type="text"
                placeholder="Search phone..."
                value={searchFilters.phone}
                onChange={(e) => setSearchFilters(prev => ({ ...prev, phone: e.target.value }))}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
              </div>
        </div>

            <div className="relative">
              <input
                type="text"
                placeholder="Search email..."
                value={searchFilters.email}
                onChange={(e) => setSearchFilters(prev => ({ ...prev, email: e.target.value }))}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
            </div>
          </div>

          {/* Material & Brand Search */}
          <div className="space-y-4">
            <div className="relative">
              <input
                type="text"
                placeholder="Search material types..."
                value={searchFilters.materialType}
                onChange={(e) => setSearchFilters(prev => ({ ...prev, materialType: e.target.value }))}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
            </div>

            <div className="relative">
              <input
                type="text"
                placeholder="Search authorized brands..."
                value={searchFilters.brand}
                onChange={(e) => setSearchFilters(prev => ({ ...prev, brand: e.target.value }))}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Suppliers View */}
      {viewMode === 'card' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {sortedSuppliers.map((supplier) => {
            const primaryContact = supplier.contactPersons?.[0] || {};
            return (
              <div
                key={supplier._id?.toString()}
                className="bg-white rounded-xl shadow-md hover:shadow-xl transition-shadow duration-200 border border-gray-100"
              >
                {/* Card Header */}
                <div className="p-4 border-b border-gray-100">
                  <div className="flex justify-between items-start">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base font-semibold text-gray-900 truncate mb-1">
                        {supplier.vendorName}
                      </h3>
                      {supplier.vendorType && (
                        <p className="text-sm text-gray-600 truncate">
                          {supplier.vendorType}
                        </p>
                      )}
                    </div>
                    {supplier.status && (
                      <span
                        className={clsx(
                          'ml-2 px-3 py-1 rounded-full text-sm font-medium whitespace-nowrap',
                          supplier.status === 'active'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        )}
                      >
                        {supplier.status}
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-4 space-y-3">
                  {/* Contact Info */}
                  <div className="space-y-2">
                    {primaryContact.name && (
                      <p className="text-sm text-gray-600 flex items-center">
                        <svg className="h-4 w-4 mr-2 text-gray-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        <span className="truncate">{primaryContact.name}</span>
                      </p>
                    )}
                    {primaryContact.email && (
                      <p className="text-sm text-gray-600 flex items-center">
                        <svg className="h-4 w-4 mr-2 text-gray-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                        <span className="truncate">{primaryContact.email}</span>
                      </p>
                    )}
                    {primaryContact.phone && (
                      <p className="text-sm text-gray-600 flex items-center">
                        <svg className="h-4 w-4 mr-2 text-gray-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                        </svg>
                        <span className="truncate">{primaryContact.phone}</span>
                      </p>
                    )}
                  </div>

                  {/* Location */}
                  {supplier.city && supplier.state && (
                    <p className="text-sm text-gray-600 flex items-center">
                      <svg className="h-4 w-4 mr-2 text-gray-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <span className="truncate">{[supplier.city, supplier.state].filter(Boolean).join(', ')}</span>
                    </p>
                  )}

                  {/* Material Types */}
                  {supplier.typeOfMaterialSupply && supplier.typeOfMaterialSupply.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-gray-700">Material Types</p>
                      <div className="flex flex-wrap gap-2">
                        {supplier.typeOfMaterialSupply.slice(0, 2).map((type, index) => (
                          <span
                            key={index}
                            className="inline-flex items-center px-2.5 py-1 rounded-full text-sm font-medium bg-indigo-50 text-indigo-700"
                          >
                            {type}
                          </span>
                        ))}
                        {supplier.typeOfMaterialSupply.length > 2 && (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-sm font-medium bg-gray-50 text-gray-600">
                            +{supplier.typeOfMaterialSupply.length - 2}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Authorized Brands */}
                  {supplier.authorizedBrands && supplier.authorizedBrands.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-gray-700">Authorized Brands</p>
                      <div className="flex flex-wrap gap-2">
                        {supplier.authorizedBrands.slice(0, 2).map((brand, index) => (
                          <span
                            key={index}
                            className="inline-flex items-center px-2.5 py-1 rounded-full text-sm font-medium bg-green-50 text-green-700"
                          >
                            {brand}
                          </span>
                        ))}
                        {supplier.authorizedBrands.length > 2 && (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-sm font-medium bg-gray-50 text-gray-600">
                            +{supplier.authorizedBrands.length - 2}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Card Actions */}
                <div className="px-4 py-3 bg-gray-50 rounded-b-xl border-t border-gray-100 flex justify-end space-x-3">
                  <button
                    onClick={() => handleView(supplier)}
                    className="inline-flex items-center px-3 py-1.5 text-sm font-medium rounded-lg text-indigo-700 bg-indigo-50 hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                  >
                    View
                  </button>
                  <button
                    onClick={() => supplier._id && handleEdit(supplier._id)}
                    className="inline-flex items-center px-3 py-1.5 text-sm font-medium rounded-lg text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                  >
                    <PencilIcon className="h-4 w-4 mr-1.5" />
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeleteClick(supplier)}
                    className="inline-flex items-center px-3 py-1.5 text-sm font-medium rounded-lg text-red-700 bg-red-50 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                  >
                    <TrashIcon className="h-4 w-4 mr-1.5" />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white shadow-sm rounded-lg overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Vendor Name
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Contact Person
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Location
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Material Types
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                  </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
              {sortedSuppliers.map((supplier) => {
                const primaryContact = supplier.contactPersons?.[0] || {};
                return (
                  <tr key={supplier._id?.toString()} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div>
                          <div className="text-sm font-medium text-gray-900">{supplier.vendorName}</div>
                          {supplier.vendorType && (
                            <div className="text-sm text-gray-500">{supplier.vendorType}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{primaryContact.name || 'N/A'}</div>
                      {primaryContact.email && (
                        <div className="text-sm text-gray-500">{primaryContact.email}</div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {[supplier.city, supplier.state].filter(Boolean).join(', ') || 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        {supplier.typeOfMaterialSupply?.slice(0, 2).map((type, index) => (
                          <span
                            key={index}
                            className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700"
                          >
                            {type}
                          </span>
                        ))}
                        {(supplier.typeOfMaterialSupply?.length || 0) > 2 && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-50 text-gray-600">
                            +{supplier.typeOfMaterialSupply!.length - 2}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={clsx(
                          'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                          supplier.status === 'active'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        )}
                      >
                        {supplier.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end space-x-2">
                        <button
                          onClick={() => handleView(supplier)}
                          className="text-indigo-600 hover:text-indigo-900"
                        >
                          View
                        </button>
                        <button
                          onClick={() => supplier._id && handleEdit(supplier._id)}
                          className="text-gray-600 hover:text-gray-900"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteClick(supplier)}
                          className="text-red-600 hover:text-red-900"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              </tbody>
            </table>
          </div>
      )}

          {/* Empty State */}
          {sortedSuppliers.length === 0 && (
        <div className="text-center py-8 bg-white rounded-lg shadow-sm">
          <svg
            className="mx-auto h-10 w-10 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
            />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No suppliers found</h3>
          <p className="mt-1 text-sm text-gray-500">
            {Object.values(searchFilters).some(value => value)
              ? 'Try adjusting your search criteria'
              : 'Get started by creating a new supplier'}
          </p>
        </div>
      )}

      {/* View Supplier Modal */}
      {selectedSupplier && (
        <SupplierModal
          supplier={selectedSupplier}
          onClose={handleCloseModal}
        />
      )}

      {/* Delete Confirmation Modal */}
        <DeleteConfirmationModal
          isOpen={!!supplierToDelete}
          onClose={() => setSupplierToDelete(null)}
          onConfirm={handleDeleteConfirm}
          title="Delete Supplier"
        message={`Are you sure you want to delete ${supplierToDelete?.vendorName}? This action cannot be undone.`}
          isDeleting={isDeleting}
        />
    </div>
  );
}