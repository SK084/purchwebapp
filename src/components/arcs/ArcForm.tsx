'use client'

import { useState, useEffect, useRef } from 'react'
import { IARC } from '@/models/Arc'
import { format } from 'date-fns'
import { DocumentIcon, PlusIcon, TrashIcon, DocumentTextIcon, XMarkIcon } from '@heroicons/react/24/outline'
import SearchableItemDropdown from '../common/SearchableItemDropdown'
import toast from 'react-hot-toast'

// Material group options
const materialGroups = [
  'Mill Equipment',
  'Boiler Equipment',
  'Power Generation',
  'Process Equipment',
  'Material Handling',
  'Electrical & Instrumentation',
  'Consumables',
  'Spare Parts',
  'Others'
]

interface ItemDetails {
  materialName: string;
  brandName?: string; // Made brandName optional to match IARC interface
  uom: string;
  quantity: number;
  unitPrice: number;
  discountPercentage: number;
}

interface SupplierDetails {
  supplierName: string;
  items: ItemDetails[];
  terms?: {
    gst?: string;
    incoterms?: string;
    packagingAndForwarding?: string;
    delivery?: string;
    payment?: string;
  };
}

interface ArcFormProps {
  arc?: IARC;
  onSubmit: (data: Partial<IARC>) => Promise<void>;
  onCancel: () => void;
}

interface FormDataType {
  materialGroup: string;
  suppliers: SupplierDetails[];
  validFrom: string;
  validTo: string;
  status: 'active' | 'expired';
  attachmentName: string;
  attachmentUrl?: string;
}

interface SupplierOption {
  _id: string;
  vendorName: string;
}

const emptyItem: ItemDetails = {
  materialName: '',
  brandName: '',
  uom: '',
  quantity: 1,
  unitPrice: 0,
  discountPercentage: 0
}

const emptySupplier: SupplierDetails = {
  supplierName: '',
  items: [{ ...emptyItem }],
  terms: {
    gst: '',
    incoterms: '',
    packagingAndForwarding: '',
    delivery: '',
    payment: ''
  }
}

export default function ArcForm({ arc, onSubmit, onCancel }: ArcFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [supplierOptions, setSupplierOptions] = useState<SupplierOption[]>([])
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [formData, setFormData] = useState<FormDataType>({
    materialGroup: arc?.materialGroup || '',
    suppliers: arc?.suppliers?.map(supplier => ({
      ...supplier,
      items: supplier.items.map(item => ({
        ...item,
        materialName: item.materialName || '',
        brandName: item.brandName || '',
        uom: item.uom || '',
        quantity: item.quantity || 0,
        unitPrice: item.unitPrice || 0,
        discountPercentage: item.discountPercentage || 0,
      })),
      terms: supplier.terms ? { ...supplier.terms } : emptySupplier.terms, // Deep copy terms
    })) || [{ ...emptySupplier }],
    validFrom: arc?.validFrom ? format(new Date(arc.validFrom), 'dd-MM-yyyy') : format(new Date(), 'dd-MM-yyyy'),
    validTo: arc?.validTo ? format(new Date(arc.validTo), 'dd-MM-yyyy') : format(new Date(), 'dd-MM-yyyy'),
    status: arc?.status || 'active',
    attachmentName: arc?.attachmentName || '',
    attachmentUrl: arc?.attachmentUrl || ''
  })
  const [isDropdownOpen, setIsDropdownOpen] = useState<string | null>(null)

  useEffect(() => {
    console.log('ArcForm - formData state:', formData);
  }, [formData]);

  useEffect(() => {
    const fetchSuppliers = async () => {
      try {
        const response = await fetch('/api/suppliers')
        if (!response.ok) {
          throw new Error('Failed to fetch suppliers')
        }
        const data = await response.json()
        setSupplierOptions(data.map((supplier: any) => ({
            _id: supplier._id,
          vendorName: supplier.vendorName
        })))
      } catch (error) {
        console.error('Error fetching suppliers:', error)
      }
    }

    fetchSuppliers()
  }, [])

  const handleAddSupplier = () => {
    setFormData(prev => {
      // Get the first supplier's terms if available
      const firstSupplierTerms = prev.suppliers[0]?.terms || {
        gst: '',
        incoterms: '',
        packagingAndForwarding: '',
        delivery: '',
        payment: ''
      };

      // Get the first supplier's items
      const firstSupplierItems = prev.suppliers[0]?.items || [];

      // Create new supplier with copied items and terms
      const newSupplier: SupplierDetails = {
        supplierName: '',
        items: firstSupplierItems.map(item => ({
          materialName: item.materialName,
          brandName: '', // Empty brand name for new supplier
          uom: item.uom,
          quantity: item.quantity,
          unitPrice: 0, // Default price to 0
          discountPercentage: 0 // Default discount to 0
        })),
        terms: { ...firstSupplierTerms } // Copy terms from first supplier
      };

      return {
        ...prev,
        suppliers: [...prev.suppliers, newSupplier]
      };
    });
  };

  const handleRemoveSupplier = (supplierIndex: number) => {
    setFormData(prev => ({
      ...prev,
      suppliers: prev.suppliers.filter((_, index) => index !== supplierIndex)
    }))
  }

  const handleAddItem = (supplierIndex: number) => {
    setFormData(prev => {
      // Get the first supplier's corresponding item if it exists
      const firstSupplierItem = prev.suppliers[0]?.items[prev.suppliers[supplierIndex].items.length];
      
      // Create new item, copying from first supplier's item if available
      const newItem: ItemDetails = firstSupplierItem ? {
        materialName: firstSupplierItem.materialName,
        brandName: '', // Empty brand name for new item
        uom: firstSupplierItem.uom,
        quantity: firstSupplierItem.quantity,
        unitPrice: 0, // Default price to 0
        discountPercentage: 0 // Default discount to 0
      } : { ...emptyItem };

      return {
        ...prev,
        suppliers: prev.suppliers.map((supplier, index) => {
          if (index === supplierIndex) {
            return {
              ...supplier,
              items: [...supplier.items, newItem]
            };
          }
          return supplier;
        })
      };
    });
  };

  const handleRemoveItem = (supplierIndex: number, itemIndex: number) => {
    setFormData(prev => ({
      ...prev,
      suppliers: prev.suppliers.map((supplier, index) => {
        if (index === supplierIndex) {
          return {
            ...supplier,
            items: supplier.items.filter((_, idx) => idx !== itemIndex)
          }
        }
        return supplier
      })
    }))
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setSelectedFile(file)
      setFormData(prev => ({
        ...prev,
        attachmentName: file.name
      }))
    }
  }

  const handleRemoveFile = () => {
    setSelectedFile(null)
    setFormData(prev => ({
      ...prev,
      attachmentName: '',
      attachmentUrl: ''
    }))
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      let attachmentUrl = '';

      // Handle file upload if there's a new file
      if (selectedFile) {
        const formData = new FormData();
        formData.append('file', selectedFile);

        try {
          const uploadResponse = await fetch('/api/uploads/arcs', {
            method: 'POST',
            body: formData,
          });

          if (!uploadResponse.ok) {
            const errorData = await uploadResponse.json();
            throw new Error(errorData.message || 'Failed to upload file');
          }

          const uploadData = await uploadResponse.json();
          attachmentUrl = uploadData.url;
        } catch (uploadError) {
          console.error('File upload error:', uploadError);
          toast.error('Failed to upload file. Please try again.');
          setIsSubmitting(false);
          return;
        }
      }

      // Safely convert dates
      let validFromDate, validToDate;
      try {
        // Assuming dates are in DD-MM-YYYY format
        const [fromDay, fromMonth, fromYear] = formData.validFrom.split('-');
        const [toDay, toMonth, toYear] = formData.validTo.split('-');
        
        validFromDate = new Date(Number(fromYear), Number(fromMonth) - 1, Number(fromDay));
        validToDate = new Date(Number(toYear), Number(toMonth) - 1, Number(toDay));

        // Validate dates
        if (isNaN(validFromDate.getTime()) || isNaN(validToDate.getTime())) {
          throw new Error('Invalid date format');
        }
      } catch (dateError) {
        console.error('Date conversion error:', dateError);
        toast.error('Invalid date format. Please check the dates.');
        setIsSubmitting(false);
        return;
      }

      // Prepare data for submission
      const submitData: Partial<IARC> = {
        ...formData,
        attachmentUrl: attachmentUrl || arc?.attachmentUrl || '',
        validFrom: validFromDate,
        validTo: validToDate,
      };

      // Validate required fields
      if (!submitData.materialGroup) {
        toast.error('Please select a material group');
        setIsSubmitting(false);
        return;
      }

      if (!submitData.suppliers || submitData.suppliers.length === 0) {
        toast.error('Please add at least one supplier');
        setIsSubmitting(false);
        return;
      }

      // Validate each supplier has required fields
      for (const supplier of submitData.suppliers) {
        if (!supplier.supplierName) {
          toast.error('Please select a supplier name for all suppliers');
          setIsSubmitting(false);
          return;
        }
      }

      await onSubmit(submitData);
      toast.success('ARC saved successfully');
    } catch (error) {
      console.error('Error submitting form:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to save ARC');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow divide-y divide-gray-200">
      {/* Header Section */}
      <div className="px-6 py-4 bg-gray-50 rounded-t-lg">
        <div className="flex flex-wrap gap-4 items-start">
          {/* Material Group */}
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Material Group <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.materialGroup}
              onChange={(e) => setFormData(prev => ({ ...prev, materialGroup: e.target.value }))}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              required
            >
              <option value="">Select Material Group</option>
              {materialGroups.map((group) => (
                <option key={group} value={group}>{group}</option>
              ))}
            </select>
          </div>

          {/* Date Range */}
          <div className="flex gap-4">
            <div className="w-[180px]">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Valid From <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={formData.validFrom.split('-').reverse().join('-')}
                onChange={(e) => {
                  const date = new Date(e.target.value)
                  setFormData(prev => ({
                    ...prev,
                    validFrom: format(date, 'dd-MM-yyyy')
                  }))
                }}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                required
              />
            </div>

            <div className="w-[180px]">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Valid To <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={formData.validTo.split('-').reverse().join('-')}
                onChange={(e) => {
                  const date = new Date(e.target.value)
                  setFormData(prev => ({
                    ...prev,
                    validTo: format(date, 'dd-MM-yyyy')
                  }))
                }}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                required
              />
            </div>
          </div>

          {/* Attachment */}
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Attachment
            </label>
            <div className="flex items-center space-x-2">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                accept=".pdf,.doc,.docx,.xls,.xlsx"
              />
              {selectedFile || formData.attachmentUrl ? (
                <div className="flex items-center space-x-2 text-sm text-gray-600 border rounded-md px-3 py-1.5">
                  <DocumentTextIcon className="h-5 w-5" />
                  <span className="truncate max-w-[150px]">
                    {selectedFile?.name || formData.attachmentName}
                  </span>
                  <button
                    type="button"
                    onClick={handleRemoveFile}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <XMarkIcon className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center px-3 py-1.5 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  <DocumentIcon className="h-5 w-5 mr-2" />
                  Upload File
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Suppliers Section */}
      <div className="p-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-medium text-gray-900">Suppliers & Items</h2>
          <button
            type="button"
            onClick={handleAddSupplier}
            className="inline-flex items-center px-3 py-1.5 border border-indigo-600 text-indigo-600 hover:bg-indigo-50 rounded-md text-sm font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
          >
            <PlusIcon className="h-4 w-4 mr-1.5" />
            Add Supplier
          </button>
        </div>

        <div className="space-y-4">
          {formData.suppliers.map((supplier, supplierIndex) => (
            <div key={supplierIndex} className="border border-gray-200 rounded-lg overflow-hidden">
              {/* Supplier Header */}
              <div className="bg-gray-50 px-4 py-3 flex items-center space-x-4">
                <span className="text-sm font-medium text-gray-500 w-24">Supplier {supplierIndex + 1}</span>
                <select
                  value={supplier.supplierName}
                  onChange={(e) => {
                    const newSuppliers = [...formData.suppliers]
                    newSuppliers[supplierIndex].supplierName = e.target.value
                    setFormData(prev => ({ ...prev, suppliers: newSuppliers }))
                  }}
                  className="flex-1 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                  required
                >
                  <option value="">Select Supplier</option>
                  {supplierOptions.map((option) => (
                    <option key={option._id} value={option.vendorName}>
                      {option.vendorName}
                    </option>
                  ))}
                </select>
                {formData.suppliers.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveSupplier(supplierIndex)}
                    className="text-gray-400 hover:text-red-500 p-1"
                  >
                    <TrashIcon className="h-5 w-5" />
                  </button>
                )}
              </div>

              {/* Terms Section */}
              <div className="px-4 py-3 border-t border-gray-200">
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">GST</label>
                    <input
                      type="text"
                      value={supplier.terms?.gst || ''}
                      onChange={(e) => {
                        const newSuppliers = [...formData.suppliers];
                        const supplierToUpdate = { ...newSuppliers[supplierIndex] };
                        const newTerms = { ...supplierToUpdate.terms, gst: e.target.value };
                        supplierToUpdate.terms = newTerms;
                        newSuppliers[supplierIndex] = supplierToUpdate;
                        setFormData(prev => ({ ...prev, suppliers: newSuppliers }));
                      }}
                      className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                      placeholder="GST terms"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Incoterms</label>
                    <input
                      type="text"
                      value={supplier.terms?.incoterms || ''}
                      onChange={(e) => {
                        const newSuppliers = [...formData.suppliers];
                        const supplierToUpdate = { ...newSuppliers[supplierIndex] };
                        const newTerms = { ...supplierToUpdate.terms, incoterms: e.target.value };
                        supplierToUpdate.terms = newTerms;
                        newSuppliers[supplierIndex] = supplierToUpdate;
                        setFormData(prev => ({ ...prev, suppliers: newSuppliers }));
                      }}
                      className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                      placeholder="Incoterms"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">P & F</label>
                    <input
                      type="text"
                      value={supplier.terms?.packagingAndForwarding || ''}
                      onChange={(e) => {
                        const newSuppliers = [...formData.suppliers];
                        const supplierToUpdate = { ...newSuppliers[supplierIndex] };
                        const newTerms = { ...supplierToUpdate.terms, packagingAndForwarding: e.target.value };
                        supplierToUpdate.terms = newTerms;
                        newSuppliers[supplierIndex] = supplierToUpdate;
                        setFormData(prev => ({ ...prev, suppliers: newSuppliers }));
                      }}
                      className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                      placeholder="P&F terms"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Delivery</label>
                    <input
                      type="text"
                      value={supplier.terms?.delivery || ''}
                      onChange={(e) => {
                        const newSuppliers = [...formData.suppliers];
                        const supplierToUpdate = { ...newSuppliers[supplierIndex] };
                        const newTerms = { ...supplierToUpdate.terms, delivery: e.target.value };
                        supplierToUpdate.terms = newTerms;
                        newSuppliers[supplierIndex] = supplierToUpdate;
                        setFormData(prev => ({ ...prev, suppliers: newSuppliers }));
                      }}
                      className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                      placeholder="Delivery terms"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Payment</label>
                    <input
                      type="text"
                      value={supplier.terms?.payment || ''}
                      onChange={(e) => {
                        const newSuppliers = [...formData.suppliers];
                        const supplierToUpdate = { ...newSuppliers[supplierIndex] };
                        const newTerms = { ...supplierToUpdate.terms, payment: e.target.value };
                        supplierToUpdate.terms = newTerms;
                        newSuppliers[supplierIndex] = supplierToUpdate;
                        setFormData(prev => ({ ...prev, suppliers: newSuppliers }));
                      }}
                      className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                      placeholder="Payment terms"
                    />
                  </div>
                </div>
              </div>

              {/* Items Table */}
              <div className="px-4 py-3 border-t border-gray-200">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Material</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Brand</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">UOM</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Qty</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Unit Price</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Discount %</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                        <th className="px-3 py-2"></th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {supplier.items.map((item, itemIndex) => (
                        <tr key={itemIndex} className="hover:bg-gray-50">
                          <td className="px-3 py-2 whitespace-nowrap">
                            <SearchableItemDropdown
                              value={item.materialName}
                              onChange={(materialName, unit) => {
                                const newSuppliers = [...formData.suppliers]
                                newSuppliers[supplierIndex].items[itemIndex].materialName = materialName
                                newSuppliers[supplierIndex].items[itemIndex].uom = unit
                                setFormData(prev => ({ ...prev, suppliers: newSuppliers }))
                              }}
                              className="min-w-[200px]"
                              noValidation
                              onAddItem={() => handleAddItem(supplierIndex)} // Pass the handleAddItem function
                            />
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap">
                            <input
                              type="text"
                              value={item.brandName}
                              onChange={(e) => {
                                const newSuppliers = [...formData.suppliers]
                                newSuppliers[supplierIndex].items[itemIndex].brandName = e.target.value
                                setFormData(prev => ({ ...prev, suppliers: newSuppliers }))
                              }}
                              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                              placeholder="Brand"
                            />
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap">
                            <input
                              type="text"
                              value={item.uom}
                              onChange={(e) => {
                                const newSuppliers = [...formData.suppliers]
                                newSuppliers[supplierIndex].items[itemIndex].uom = e.target.value
                                setFormData(prev => ({ ...prev, suppliers: newSuppliers }))
                              }}
                              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                              placeholder="UOM"
                              required
                            />
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap">
                            <input
                              type="number"
                              value={item.quantity}
                              onChange={(e) => {
                                const newSuppliers = [...formData.suppliers]
                                newSuppliers[supplierIndex].items[itemIndex].quantity = Number(e.target.value)
                                setFormData(prev => ({ ...prev, suppliers: newSuppliers }))
                              }}
                              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                              min="1"
                              required
                            />
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap">
                            <input
                              type="number"
                              value={item.unitPrice}
                              onChange={(e) => {
                                const newSuppliers = [...formData.suppliers]
                                newSuppliers[supplierIndex].items[itemIndex].unitPrice = Number(e.target.value)
                                setFormData(prev => ({ ...prev, suppliers: newSuppliers }))
                              }}
                              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                              min="0"
                              step="0.01"
                              required
                            />
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap">
                            <input
                              type="number"
                              value={item.discountPercentage}
                              onChange={(e) => {
                                const newSuppliers = [...formData.suppliers]
                                newSuppliers[supplierIndex].items[itemIndex].discountPercentage = Number(e.target.value)
                                setFormData(prev => ({ ...prev, suppliers: newSuppliers }))
                              }}
                              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                              min="0"
                              max="100"
                              step="0.01"
                            />
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-500">
                            {(item.quantity * item.unitPrice * (1 - item.discountPercentage / 100)).toFixed(2)}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(supplierIndex, itemIndex)}
                              className="text-gray-400 hover:text-red-500 p-1"
                              disabled={supplier.items.length === 1}
                            >
                              <TrashIcon className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => handleAddItem(supplierIndex)}
                    className="inline-flex items-center px-3 py-1.5 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                  >
                    <PlusIcon className="h-4 w-4 mr-1.5" />
                    Add Item
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Form Actions */}
      <div className="px-6 py-4 bg-gray-50 flex justify-end space-x-3">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
        >
          {isSubmitting ? 'Saving...' : 'Save'}
        </button>
      </div>
    </form>
  )
}
