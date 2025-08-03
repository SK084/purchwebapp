'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'react-hot-toast'
import Link from 'next/link'

interface Supplier {
  _id: string
  name: string
  email: string
}

interface Material {
  name: string
  description: string
  quantity: number
  unit: string
  baseAmount: number
  gstPercentage: number
  totalAmount: number
}

interface PurchaseOrderData {
  poNo: string
  customPoNo: string
  poDate: string
  vendor: string
  division: string
  priority: string
  incoterms: string
  deliveryDate: string
  deliveryPeriod: {
    value: number
    unit: 'days' | 'weeks'
  }
  materials: Material[]
  qty: number
  unit: string
  baseAmount: number
  gstPercentage: number
  amountWithGst: number
  totalWithGst: number
  advancePercentage: number
  advanceAmount: number
  paymentTerm: string
  calculationType: 'basic' | 'total'
  notificationSettings: {
    emailNotifications: boolean
    notifyVendor: boolean
    additionalEmails: string[]
  }
}

interface PurchaseOrder {
  _id: string
  poNo: string
  poDate: string
  vendor: {
    _id: string
    name: string
    email: string
  }
  status: 'Draft' | 'Pending' | 'Approved' | 'Rejected' | 'Completed'
  deliveryDate: string
  qty: number
  unit: string
  amountWithGst: number
  advanceAmount: number
  advancePercentage: number
  paymentTerm: string
  division: string
  materials: Material[]
}

const DIVISIONS = [
  { value: 'sugar', label: 'Sugar' },
  { value: 'power', label: 'Power' },
  { value: 'sugar-beet', label: 'Sugar Beet' }
]

const PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' }
]

const PAYMENT_TERMS = [
  { value: '100_against_pi', label: '100% Against PI' },
  { value: '100_against_delivery', label: '100% Against Delivery' },
  { value: '100_against_pi_15_days_pdc', label: '100% Against PI 15 Days PDC' },
  { value: '100_against_pi_30_days_pdc', label: '100% Against PI 30 Days PDC' },
  { value: '100_against_pi_45_days_pdc', label: '100% Against PI 45 Days PDC' },
  { value: '100_against_pi_60_days_pdc', label: '100% Against PI 60 Days PDC' },
  { value: 'balance_against_pi', label: 'Balance Against PI' },
  { value: 'balance_against_pi_10_pbg', label: 'Balance Against PI Subject To Submission of cheque 10% PBG of Basic Value' },
  { value: 'balance_against_pi_10_pdc', label: 'Balance Against PI Subject To Submission of cheque 10% PDC of Basic Value' }
]

const UNITS = [
  { value: 'pcs', label: 'PCS' },
  { value: 'kg', label: 'KG' },
  { value: 'm', label: 'M' },
  { value: 'l', label: 'L' },
  { value: 'mt', label: 'MT' },
  { value: 'box', label: 'BOX' },
  { value: 'lot', label: 'LOT' }
]

const GST_SLABS = [
  { value: 5, label: '5%' },
  { value: 12, label: '12%' },
  { value: 18, label: '18%' },
  { value: 28, label: '28%' }
]

const incotermsOptions = [
  { value: 'FOB', label: 'FOB (Free on Board)' },
  { value: 'CIF', label: 'CIF (Cost, Insurance and Freight)' },
  { value: 'EXW', label: 'EXW (Ex Works)' },
  { value: 'FCA', label: 'FCA (Free Carrier)' },
  { value: 'CPT', label: 'CPT (Carriage Paid To)' },
  { value: 'CIP', label: 'CIP (Carriage and Insurance Paid To)' },
  { value: 'DAP', label: 'DAP (Delivered at Place)' },
  { value: 'DPU', label: 'DPU (Delivered at Place Unloaded)' },
  { value: 'DDP', label: 'DDP (Delivered Duty Paid)' }
]

interface MaterialRowProps {
  material: Material
  index: number
  onUpdate: (index: number, field: keyof Material, value: string | number) => void
  onRemove: (index: number) => void
}

const MaterialRow = ({ material, index, onUpdate, onRemove }: MaterialRowProps) => {
  const calculateTotal = (quantity: number, baseAmount: number, gstPercentage: number) => {
    const baseTotal = quantity * baseAmount;
    const gstAmount = (baseTotal * gstPercentage) / 100;
    return Number((baseTotal + gstAmount).toFixed(2));
  };

  const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const newQuantity = value === '' ? 0 : Number(value);
    onUpdate(index, 'quantity', newQuantity);
    onUpdate(index, 'totalAmount', calculateTotal(newQuantity, material.baseAmount, material.gstPercentage));
  };

  const handleBaseAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const newBaseAmount = value === '' ? 0 : Number(Number(value).toFixed(2));
    onUpdate(index, 'baseAmount', newBaseAmount);
    onUpdate(index, 'totalAmount', calculateTotal(material.quantity, newBaseAmount, material.gstPercentage));
  };

  const handleBaseAmountIncrement = (increment: boolean) => {
    const step = 0.01;
    const newBaseAmount = increment 
      ? Number((material.baseAmount + step).toFixed(2))
      : Number((material.baseAmount - step).toFixed(2));
    
    if (newBaseAmount >= 0) {
      onUpdate(index, 'baseAmount', newBaseAmount);
      onUpdate(index, 'totalAmount', calculateTotal(material.quantity, newBaseAmount, material.gstPercentage));
    }
  };

  const handleGstChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    const newGstPercentage = value === '' ? 0 : Number(value);
    onUpdate(index, 'gstPercentage', newGstPercentage);
    onUpdate(index, 'totalAmount', calculateTotal(material.quantity, material.baseAmount, newGstPercentage));
  };

  return (
    <tr key={index} className="hover:bg-gray-50">
      <td className="px-3 py-2 whitespace-nowrap border-r border-gray-200">
        <input
          type="text"
          value={material.name}
          onChange={(e) => onUpdate(index, 'name', e.target.value)}
          className="w-full px-2 py-1 border-0 focus:ring-0 focus:outline-none bg-transparent"
          placeholder="Enter material name"
        />
      </td>
      <td className="px-3 py-2 whitespace-nowrap border-r border-gray-200">
        <input
          type="number"
          min="0"
          value={material.quantity}
          onChange={handleQuantityChange}
          className="w-full px-2 py-1 border-0 focus:ring-0 focus:outline-none bg-transparent text-right"
        />
      </td>
      <td className="px-3 py-2 whitespace-nowrap border-r border-gray-200">
        <select
          value={material.unit}
          onChange={(e) => onUpdate(index, 'unit', e.target.value)}
          className="w-[76px] pl-2 pr-2 py-1 border-0 focus:ring-0 focus:outline-none bg-transparent text-left"
        >
          <option value="">Select</option>
          {UNITS.map((unit) => (
            <option key={unit.value} value={unit.value}>
              {unit.value.toUpperCase()}
            </option>
          ))}
        </select>
      </td>
      <td className="px-3 py-2 whitespace-nowrap border-r border-gray-200">
        <div className="flex items-center">
          <div className="relative flex-1">
            <input
              type="number"
              min="0"
              value={material.baseAmount.toFixed(2)}
              onChange={handleBaseAmountChange}
              className="w-full px-2 py-1 border-0 focus:ring-0 focus:outline-none bg-transparent text-right"
            />
            <div className="absolute inset-y-0 right-0 flex flex-col border-l border-gray-200">
              <button
                type="button"
                onClick={() => handleBaseAmountIncrement(true)}
                className="flex-1 px-1 hover:bg-gray-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 rounded-tr-md"
              >
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => handleBaseAmountIncrement(false)}
                className="flex-1 px-1 hover:bg-gray-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 rounded-br-md border-t border-gray-200"
              >
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </td>
      <td className="px-3 py-2 whitespace-nowrap border-r border-gray-200">
        <select
          value={material.gstPercentage}
          onChange={handleGstChange}
          className="w-[66px] pl-2 pr-2 py-1 border-0 focus:ring-0 focus:outline-none bg-transparent text-left"
        >
          {GST_SLABS.map((slab) => (
            <option key={slab.value} value={slab.value}>
              {slab.value}%
            </option>
          ))}
        </select>
      </td>
      <td className="px-3 py-2 whitespace-nowrap border-r border-gray-200">
        <input
          type="number"
          min="0"
          step="0.01"
          value={material.totalAmount.toFixed(2)}
          readOnly
          className="w-full px-2 py-1 border-0 focus:ring-0 focus:outline-none bg-transparent text-right bg-gray-50"
        />
      </td>
      <td className="px-3 py-2 whitespace-nowrap text-center">
        <button
          type="button"
          onClick={() => onRemove(index)}
          className="text-red-600 hover:text-red-900 focus:outline-none"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        </button>
      </td>
    </tr>
  );
};

export default function EditPurchaseOrder({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [emailInput, setEmailInput] = useState('')
  
  const [formData, setFormData] = useState<PurchaseOrderData>({
    poNo: '',
    customPoNo: '',
    poDate: new Date().toISOString().split('T')[0],
    vendor: '',
    division: '',
    priority: 'medium',
    incoterms: 'FOB',
    deliveryDate: '',
    deliveryPeriod: {
      value: 30,
      unit: 'days'
    },
    materials: [{
      name: '',
      description: '',
      quantity: 1,
      unit: 'pcs',
      baseAmount: 0,
      gstPercentage: 18,
      totalAmount: 0
    }],
    qty: 0,
    unit: 'pcs',
    baseAmount: 0,
    gstPercentage: 18,
    amountWithGst: 0,
    totalWithGst: 0,
    advancePercentage: 0,
    advanceAmount: 0,
    paymentTerm: '',
    calculationType: 'basic',
    notificationSettings: {
      emailNotifications: true,
      notifyVendor: true,
      additionalEmails: []
    }
  })

  useEffect(() => {
    fetchPurchaseOrder()
    fetchSuppliers()
  }, [params.id])

  const fetchPurchaseOrder = async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/purchase-orders/${params.id}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        cache: 'no-store'
      })
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || `Failed to fetch purchase order: ${response.status}`)
      }

      const data = await response.json()
      console.log('Purchase Order Data:', data)
      
      if (!data || typeof data !== 'object') {
        throw new Error('Invalid purchase order data received')
      }

      // First fetch all suppliers
      await fetchSuppliers()

      // Ensure materials is an array and has the correct structure
      const materials: Material[] = Array.isArray(data.materials) 
        ? data.materials.map((m: any) => ({
            name: m.name || '',
            description: m.description || '',
            quantity: m.quantity || 1,
            unit: m.unit || 'pcs',
            baseAmount: m.baseAmount || 0,
            gstPercentage: m.gstPercentage || 18,
            totalAmount: m.totalAmount || 0
          }))
        : [{
            name: '',
            description: '',
            quantity: 1,
            unit: 'pcs',
            baseAmount: 0,
            gstPercentage: 18,
            totalAmount: 0
          }]

      // Set the vendor ID and name from the PO data
      const vendorId = data.vendor?._id || '';
      const vendorName = data.vendor?.vendorName || data.vendor?.name || '';
      
      // If we have vendor data but it's not in suppliers list, add it
      if (vendorId && vendorName && !suppliers.some(s => s._id === vendorId)) {
        setSuppliers(prev => {
          // Check if the vendor already exists in the current list
          if (prev.some(s => s._id === vendorId)) {
            return prev;
          }
          return [...prev, { 
            _id: vendorId, 
            name: vendorName,
            email: data.vendor?.email || '' 
          }];
        });
      }
      
      setFormData({
        poNo: data.poNo,
        customPoNo: data.customPoNo || '',
        poDate: new Date(data.poDate).toISOString().split('T')[0],
        vendor: vendorId,
        division: data.division,
        priority: data.priority || 'medium',
        incoterms: data.incoterms || 'FOB',
        deliveryDate: new Date(data.deliveryDate).toISOString().split('T')[0],
        deliveryPeriod: {
          value: data.deliveryDays || 30,
          unit: data.deliveryUnit || 'days'
        },
        materials,
        qty: data.qty || 0,
        unit: data.unit || 'pcs',
        baseAmount: data.baseAmount || 0,
        gstPercentage: data.gstPercentage || 18,
        amountWithGst: data.amountWithGst || 0,
        totalWithGst: data.totalWithGst || 0,
        advancePercentage: data.advancePercentage || 0,
        advanceAmount: data.advanceAmount || 0,
        paymentTerm: data.paymentTerm || '',
        calculationType: data.calculationType || 'basic',
        notificationSettings: {
          emailNotifications: data.notificationSettings?.emailNotifications ?? true,
          notifyVendor: data.notificationSettings?.notifyVendor ?? true,
          additionalEmails: data.notificationSettings?.additionalEmails || []
        }
      });
    } catch (error) {
      console.error('Error loading purchase order:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to load purchase order')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchSuppliers = async () => {
    try {
      const response = await fetch('/api/suppliers', {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error('Failed to fetch suppliers');
      }

      const data = await response.json();
      // Remove any potential duplicates based on _id
      const uniqueSuppliers = data.reduce((acc: Supplier[], current: Supplier) => {
        const exists = acc.some(supplier => supplier._id === current._id);
        if (!exists) {
          acc.push(current);
        }
        return acc;
      }, []);
      setSuppliers(uniqueSuppliers);
    } catch (error) {
      console.error('Error fetching suppliers:', error);
      toast.error('Failed to load suppliers');
    }
  };

  const calculateOrderSummary = () => {
    const totals = formData.materials.reduce((acc, material) => {
      const baseAmount = Number((material.quantity * material.baseAmount).toFixed(2));
      const gstAmount = Number((baseAmount * material.gstPercentage / 100).toFixed(2));
      const totalAmount = Number((baseAmount + gstAmount).toFixed(2));
      
      acc.baseAmount += baseAmount;
      acc.gstAmount += gstAmount;
      acc.totalAmount += totalAmount;
      return acc;
    }, { baseAmount: 0, gstAmount: 0, totalAmount: 0 });

    setFormData(prev => ({
      ...prev,
      baseAmount: Number(totals.baseAmount.toFixed(2)),
      amountWithGst: Number(totals.totalAmount.toFixed(2))
    }));
  };

  const handleCalculationTypeChange = (type: 'basic' | 'total') => {
    setFormData(prev => {
      const updatedMaterials = prev.materials.map(material => {
        if (type === 'total') {
          // When switching to total calculation, calculate base amount from total
          const totalAmount = Number(material.totalAmount);
          const gstAmount = (totalAmount * Number(material.gstPercentage)) / (100 + Number(material.gstPercentage));
          return {
            ...material,
            baseAmount: Number((totalAmount - gstAmount).toFixed(2))
          };
        } else {
          // When switching to basic calculation, calculate total from base amount
          const baseTotal = Number(material.quantity) * Number(material.baseAmount);
          const gstAmount = (baseTotal * Number(material.gstPercentage)) / 100;
          return {
            ...material,
            totalAmount: Number((baseTotal + gstAmount).toFixed(2))
          };
        }
      });

      return {
        ...prev,
        calculationType: type,
        materials: updatedMaterials
      };
    });
  };

  const handleMaterialChange = (index: number, field: keyof Material, value: string | number) => {
    setFormData(prev => {
      const newMaterials = [...prev.materials];
      const material = { ...newMaterials[index] };
      
      // Update the changed field with proper type handling
      if (field === 'name' || field === 'description' || field === 'unit') {
        material[field] = value as string;
      } else {
        material[field] = Number(value);
      }

      // Calculate totals based on calculation type
      if (prev.calculationType === 'basic') {
        // When calculating from rate
        if (field === 'quantity' || field === 'baseAmount' || field === 'gstPercentage') {
          const baseTotal = Number(material.quantity) * Number(material.baseAmount);
          const gstAmount = (baseTotal * Number(material.gstPercentage)) / 100;
          material.totalAmount = Number((baseTotal + gstAmount).toFixed(2));
        }
      } else {
        // When calculating from total amount
        if (field === 'totalAmount' || field === 'gstPercentage') {
          const totalAmount = Number(material.totalAmount);
          const gstAmount = (totalAmount * Number(material.gstPercentage)) / (100 + Number(material.gstPercentage));
          material.baseAmount = Number((totalAmount - gstAmount).toFixed(2));
        }
      }

      newMaterials[index] = material;

      // Calculate order summary
      const totals = newMaterials.reduce((acc, m) => {
        const baseAmount = Number(m.quantity) * Number(m.baseAmount);
        const gstAmount = (baseAmount * Number(m.gstPercentage)) / 100;
        const totalAmount = Number((baseAmount + gstAmount).toFixed(2));
        
        return {
          baseAmount: Number((acc.baseAmount + baseAmount).toFixed(2)),
          gstAmount: Number((acc.gstAmount + gstAmount).toFixed(2)),
          totalAmount: Number((acc.totalAmount + totalAmount).toFixed(2))
        };
      }, { baseAmount: 0, gstAmount: 0, totalAmount: 0 });

      // Calculate advance amount based on base amount
      const advanceAmount = Number(((totals.baseAmount * prev.advancePercentage) / 100).toFixed(2));

      // Update form data with new totals
      return {
        ...prev,
        materials: newMaterials,
        baseAmount: totals.baseAmount,
        amountWithGst: totals.totalAmount,
        advanceAmount: advanceAmount
      };
    });
  };

  useEffect(() => {
    calculateOrderSummary();
  }, [formData.materials]);

  const handleEmailKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      const email = emailInput.trim()
      if (email && isValidEmail(email)) {
        if (!formData.notificationSettings.additionalEmails.includes(email)) {
          setFormData({
            ...formData,
            notificationSettings: {
              ...formData.notificationSettings,
              additionalEmails: [...formData.notificationSettings.additionalEmails, email]
            }
          })
        }
        setEmailInput('')
      }
    }
  }

  const handleEmailBlur = () => {
    const email = emailInput.trim()
    if (email && isValidEmail(email)) {
      if (!formData.notificationSettings.additionalEmails.includes(email)) {
        setFormData({
          ...formData,
          notificationSettings: {
            ...formData.notificationSettings,
            additionalEmails: [...formData.notificationSettings.additionalEmails, email]
          }
        })
      }
      setEmailInput('')
    }
  }

  const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  const removeEmail = (index: number) => {
    setFormData({
      ...formData,
      notificationSettings: {
        ...formData.notificationSettings,
        additionalEmails: formData.notificationSettings.additionalEmails.filter((_, i) => i !== index)
      }
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      // Calculate totals
      const totals = formData.materials.reduce((acc, material) => {
        const baseAmount = Number(material.quantity) * Number(material.baseAmount);
        acc.baseTotal += baseAmount;
        acc.total += material.totalAmount;
        return acc;
      }, { baseTotal: 0, total: 0 })

      // Calculate advance amount based on base amount
      const advanceAmount = Number(((totals.baseTotal * formData.advancePercentage) / 100).toFixed(2));

      const purchaseOrderData: PurchaseOrderData = {
        poNo: formData.poNo,
        customPoNo: formData.customPoNo,
        poDate: formData.poDate,
        vendor: formData.vendor.trim(),
        division: formData.division.trim(),
        priority: formData.priority,
        incoterms: formData.incoterms,
        deliveryDate: formData.deliveryDate,
        deliveryPeriod: formData.deliveryPeriod,
        materials: formData.materials.map(m => ({
          name: m.name.trim(),
          description: m.description.trim() || m.name.trim(),
          quantity: Number(m.quantity),
          unit: m.unit,
          baseAmount: Number(m.baseAmount),
          gstPercentage: Number(m.gstPercentage),
          totalAmount: Number(m.totalAmount)
        })),
        qty: formData.qty,
        unit: formData.unit,
        baseAmount: formData.baseAmount,
        gstPercentage: formData.gstPercentage,
        amountWithGst: formData.amountWithGst,
        totalWithGst: formData.totalWithGst,
        advanceAmount,
        advancePercentage: Number(formData.advancePercentage),
        paymentTerm: formData.paymentTerm,
        calculationType: formData.calculationType,
        notificationSettings: formData.notificationSettings
      }

      const apiResponse = await fetch(`/api/purchase-orders/${params.id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(purchaseOrderData)
      })

      if (!apiResponse.ok) {
        const errorData = await apiResponse.json()
        throw new Error(errorData.details || errorData.error || 'Failed to update purchase order')
      }

      toast.success('Purchase order updated successfully')
      router.push('/purchase-orders')
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to update purchase order'
      toast.error(message)
      console.error('Update PO error:', error)
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-center items-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Edit Purchase Order</h1>
          <p className="mt-2 text-sm text-gray-600">Update the details below to modify the purchase order</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <h2 className="text-lg font-semibold text-gray-900 border-b pb-3 mb-4">Basic Information</h2>
            
            {/* Vendor - Full Width */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700">
                Vendor <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.vendor}
                onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                required
              >
                <option value="">Select Vendor</option>
                {suppliers.map((supplier) => (
                  <option key={`supplier-${supplier._id}`} value={supplier._id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
              {formData.vendor && (
                <p className="mt-1 text-sm text-gray-500">
                  Current vendor: {suppliers.find(s => s._id === formData.vendor)?.name || 'Not found'}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* PO Number */}
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  PO Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.poNo}
                  readOnly
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 bg-gray-50"
                />
              </div>

              {/* Custom PO Number */}
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Custom PO Number
                </label>
                <input
                  type="text"
                  value={formData.customPoNo}
                  onChange={(e) => setFormData({ ...formData, customPoNo: e.target.value })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                  placeholder="Enter custom PO number (optional)"
                />
              </div>

              {/* PO Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  PO Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={formData.poDate}
                  onChange={(e) => setFormData({ ...formData, poDate: e.target.value })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                  required
                />
              </div>

              {/* Division */}
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Division <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.division}
                  onChange={(e) => setFormData({ ...formData, division: e.target.value })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                  required
                >
                  <option value="">Select Division</option>
                  {DIVISIONS.map((division) => (
                    <option key={division.value} value={division.value}>
                      {division.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
              {/* Priority */}
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Priority <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                  required
                >
                  <option value="">Select Priority</option>
                  {PRIORITIES.map((priority) => (
                    <option key={priority.value} value={priority.value}>
                      {priority.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Delivery Time */}
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Delivery Time <span className="text-red-500">*</span>
                </label>
                <div className="mt-1 flex space-x-2">
                  <div className="flex-1">
                    <input
                      type="number"
                      min="1"
                      value={formData.deliveryPeriod.value}
                      onChange={(e) => setFormData({
                        ...formData,
                        deliveryPeriod: {
                          ...formData.deliveryPeriod,
                          value: Number(e.target.value)
                        }
                      })}
                      className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                      placeholder="Enter period"
                    />
                  </div>
                  <div className="w-32">
                    <select
                      value={formData.deliveryPeriod.unit}
                      onChange={(e) => setFormData({
                        ...formData,
                        deliveryPeriod: {
                          ...formData.deliveryPeriod,
                          unit: e.target.value as 'days' | 'weeks'
                        }
                      })}
                      className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                    >
                      <option value="days">Days</option>
                      <option value="weeks">Weeks</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Delivery Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Delivery Date <span className="text-gray-500">(Auto-calculated)</span>
                </label>
                <input
                  type="date"
                  value={formData.deliveryDate}
                  readOnly
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 bg-gray-50"
                />
                <p className="mt-1 text-xs text-gray-500">
                  This date is automatically calculated based on PO Date and Delivery Time
                </p>
              </div>

              {/* Advance Payment (%) */}
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Advance Payment (%)
                </label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <input
                    type="number"
                    value={formData.advancePercentage}
                    onChange={(e) => setFormData({ ...formData, advancePercentage: Number(e.target.value) })}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                    min="0"
                    max="100"
                    step="0.01"
                  />
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                    <span className="text-gray-500 sm:text-sm">%</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
              {/* Payment Terms */}
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Payment Terms <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.paymentTerm}
                  onChange={(e) => setFormData({ ...formData, paymentTerm: e.target.value })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                  required
                >
                  <option value="">Select Payment Term</option>
                  {PAYMENT_TERMS.map((term) => (
                    <option key={term.value} value={term.value}>
                      {term.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Incoterms */}
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Incoterms <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.incoterms}
                  onChange={(e) => setFormData({ ...formData, incoterms: e.target.value })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                  required
                >
                  <option value="">Select Incoterms</option>
                  {incotermsOptions.map((term) => (
                    <option key={term.value} value={term.value}>
                      {term.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Materials Section */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-lg font-medium text-gray-900">Materials</h3>
                <p className="mt-1 text-sm text-gray-500">Add materials to your purchase order</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center space-x-4 bg-gray-50 p-2 rounded-md">
                  <label className="inline-flex items-center">
                    <input
                      type="radio"
                      className="form-radio h-4 w-4 text-indigo-600"
                      checked={formData.calculationType === 'basic'}
                      onChange={() => handleCalculationTypeChange('basic')}
                    />
                    <span className="ml-2">Calculate from Rate</span>
                  </label>
                  <label className="inline-flex items-center">
                    <input
                      type="radio"
                      className="form-radio h-4 w-4 text-indigo-600"
                      checked={formData.calculationType === 'total'}
                      onChange={() => handleCalculationTypeChange('total')}
                    />
                    <span className="ml-2">Calculate from Total Amount</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full border border-gray-300">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-gray-300 px-2 py-1 text-left text-sm font-semibold text-gray-700">Material Name</th>
                    <th className="border border-gray-300 px-2 py-1 text-left text-sm font-semibold text-gray-700">Quantity</th>
                    <th className="border border-gray-300 px-2 py-1 text-left text-sm font-semibold text-gray-700 w-16">Unit</th>
                    <th className="border border-gray-300 px-2 py-1 text-left text-sm font-semibold text-gray-700 w-24">GST %</th>
                    {formData.calculationType === 'basic' ? (
                      <>
                        <th className="border border-gray-300 px-2 py-1 text-right text-sm font-semibold text-gray-700">Rate</th>
                        <th className="border border-gray-300 px-2 py-1 text-right text-sm font-semibold text-gray-700">Total Amount</th>
                      </>
                    ) : (
                      <>
                        <th className="border border-gray-300 px-2 py-1 text-right text-sm font-semibold text-gray-700">Total Amount</th>
                        <th className="border border-gray-300 px-2 py-1 text-right text-sm font-semibold text-gray-700">Rate</th>
                      </>
                    )}
                    <th className="border border-gray-300 px-2 py-1 text-center text-sm font-semibold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {formData.materials.map((material, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="border border-gray-300 px-2 py-1">
                        <input
                          type="text"
                          value={material.name}
                          onChange={(e) => handleMaterialChange(index, 'name', e.target.value)}
                          className="w-full border-0 focus:ring-0 focus:outline-none"
                          placeholder="Enter material name"
                        />
                      </td>
                      <td className="border border-gray-300 px-2 py-1">
                        <input
                          type="number"
                          min="0"
                          value={material.quantity}
                          onChange={(e) => handleMaterialChange(index, 'quantity', Number(e.target.value))}
                          className="w-full border-0 focus:ring-0 focus:outline-none"
                        />
                      </td>
                      <td className="border border-gray-300 px-2 py-1">
                        <select
                          value={material.unit}
                          onChange={(e) => handleMaterialChange(index, 'unit', e.target.value)}
                          className="w-24 min-w-[80px] px-2 py-1 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white text-sm"
                        >
                          <option value="">Select Unit</option>
                          {UNITS.map((unit) => (
                            <option key={unit.value} value={unit.value}>
                              {unit.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="border border-gray-300 px-2 py-1 w-24">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.01"
                          value={material.gstPercentage}
                          onChange={(e) => handleMaterialChange(index, 'gstPercentage', Number(e.target.value))}
                          className="w-full border-0 focus:ring-0 focus:outline-none text-right"
                        />
                      </td>
                      {formData.calculationType === 'basic' ? (
                        <>
                          <td className="border border-gray-300 px-2 py-1">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={material.baseAmount}
                              onChange={(e) => handleMaterialChange(index, 'baseAmount', Number(e.target.value))}
                              className="w-full border-0 focus:ring-0 focus:outline-none text-right"
                            />
                          </td>
                          <td className="border border-gray-300 px-2 py-1">
                            <input
                              type="number"
                              value={Number(material.totalAmount).toFixed(2)}
                              readOnly
                              className="w-full border-0 bg-gray-50 text-right"
                            />
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="border border-gray-300 px-2 py-1">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={material.totalAmount}
                              onChange={(e) => handleMaterialChange(index, 'totalAmount', Number(e.target.value))}
                              className="w-full border-0 focus:ring-0 focus:outline-none text-right"
                            />
                          </td>
                          <td className="border border-gray-300 px-2 py-1">
                            <input
                              type="number"
                              value={Number(material.baseAmount).toFixed(2)}
                              readOnly
                              className="w-full border-0 bg-gray-50 text-right"
                            />
                          </td>
                        </>
                      )}
                      <td className="border border-gray-300 px-2 py-1 text-center">
                        <button
                          type="button"
                          onClick={() => {
                      const newMaterials = [...formData.materials]
                      newMaterials.splice(index, 1)
                      setFormData({ ...formData, materials: newMaterials })
                          }}
                          className="text-red-600 hover:text-red-900"
                        >
                          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Order Summary */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <h2 className="text-lg font-semibold text-gray-900 border-b pb-3 mb-4">Order Summary</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Total Base Amount */}
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Total Base Amount
                </label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <span className="text-gray-500 sm:text-sm">₹</span>
                  </div>
                  <input
                    type="number"
                    value={formData.baseAmount.toFixed(2)}
                    readOnly
                    className="block w-full pl-7 pr-12 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 bg-gray-50"
                  />
                </div>
              </div>

              {/* Total GST Amount */}
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Total GST Amount
                </label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <span className="text-gray-500 sm:text-sm">₹</span>
                  </div>
                  <input
                    type="number"
                    value={(formData.amountWithGst - formData.baseAmount).toFixed(2)}
                    readOnly
                    className="block w-full pl-7 pr-12 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 bg-gray-50"
                  />
                </div>
              </div>

              {/* Total Amount with GST */}
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Total Amount with GST
                </label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <span className="text-gray-500 sm:text-sm">₹</span>
                  </div>
                  <input
                    type="number"
                    value={formData.amountWithGst.toFixed(2)}
                    readOnly
                    className="block w-full pl-7 pr-12 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 bg-gray-50"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Notification Settings */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <h2 className="text-lg font-semibold text-gray-900 border-b pb-3 mb-4">Notification Settings</h2>
            <div className="space-y-4">
              <div className="flex items-center space-x-6">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.notificationSettings.emailNotifications}
                    onChange={(e) => setFormData({
                      ...formData,
                      notificationSettings: {
                        ...formData.notificationSettings,
                        emailNotifications: e.target.checked
                      }
                    })}
                    className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <label className="ml-2 text-sm text-gray-700">
                    Enable Email Notifications
                  </label>
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.notificationSettings.notifyVendor}
                    onChange={(e) => setFormData({
                      ...formData,
                      notificationSettings: {
                        ...formData.notificationSettings,
                        notifyVendor: e.target.checked
                      }
                    })}
                    className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <label className="ml-2 text-sm text-gray-700">
                    Notify Vendor
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Additional Email Addresses
                </label>
                <div className="mt-1">
                  <div className="flex space-x-2">
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      onKeyDown={handleEmailKeyDown}
                      onBlur={handleEmailBlur}
                      className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                      placeholder="Enter email address and press Enter"
                    />
                  </div>
                  {formData.notificationSettings.additionalEmails.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {formData.notificationSettings.additionalEmails.map((email, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800"
                        >
                          {email}
                          <button
                            type="button"
                            onClick={() => removeEmail(index)}
                            className="ml-1.5 inline-flex items-center justify-center h-4 w-4 rounded-full text-indigo-400 hover:bg-indigo-200 hover:text-indigo-500 focus:outline-none focus:bg-indigo-500 focus:text-white"
                          >
                            <span className="sr-only">Remove email</span>
                            <svg className="h-2 w-2" stroke="currentColor" fill="none" viewBox="0 0 8 8">
                              <path strokeLinecap="round" strokeWidth="1.5" d="M1 1l6 6m0-6L1 7" />
                            </svg>
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end space-x-4">
            <Link
              href="/purchase-orders"
              className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
} 