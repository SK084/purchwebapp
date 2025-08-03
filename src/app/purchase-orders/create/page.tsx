'use client'

import { useState, useEffect, Fragment } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'react-hot-toast'

interface Vendor {
  _id: string
  name: string
  email: string
  address: string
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

interface Supplier {
  _id: string
  vendorName: string
  email: string
  address: string
}

interface FormData {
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

const UNITS = [
  { value: 'pcs', label: 'PCS' },
  { value: 'kg', label: 'KG' },
  { value: 'm', label: 'M' },
  { value: 'l', label: 'L' },
  { value: 'mt', label: 'MT' },
  { value: 'box', label: 'BOX' },
  { value: 'lot', label: 'LOT' }
]

const DIVISIONS = [
  { value: 'sugar', label: 'Sugar' },
  { value: 'sugar_beet', label: 'Sugar Beet' },
  { value: 'power', label: 'Power' }
]

const PRIORITIES = [
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' }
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

const GST_SLABS = [
  { value: 5, label: '5%' },
  { value: 12, label: '12%' },
  { value: 18, label: '18%' },
  { value: 28, label: '28%' }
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
    const newBaseAmount = value === '' ? 0 : Number(value);
    onUpdate(index, 'baseAmount', newBaseAmount);
    onUpdate(index, 'totalAmount', calculateTotal(material.quantity, newBaseAmount, material.gstPercentage));
  };

  const handleGstChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    const newGstPercentage = Number(value);
    onUpdate(index, 'gstPercentage', newGstPercentage);
    onUpdate(index, 'totalAmount', calculateTotal(material.quantity, material.baseAmount, newGstPercentage));
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    onUpdate(index, 'name', value);
    onUpdate(index, 'description', value); // Use name as description
  };

  return (
    <div className="grid grid-cols-12 gap-4 items-start p-4 bg-white rounded-lg border border-gray-200 hover:border-blue-500 transition-colors duration-200">
      <div className="col-span-3">
        <label className="block text-sm font-medium text-gray-700 mb-1">Material Name</label>
        <input
          type="text"
          value={material.name}
          onChange={handleNameChange}
          className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
          placeholder="Enter material name"
          required
        />
      </div>
      <div className="col-span-2">
        <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
        <input
          type="number"
          value={material.quantity || ''}
          onChange={handleQuantityChange}
          className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
          min="0"
          step="0.01"
          required
        />
      </div>
      <div className="col-span-2">
        <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
        <select
          value={material.unit}
          onChange={(e) => onUpdate(index, 'unit', e.target.value)}
          className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
          required
        >
          {UNITS.map((unit) => (
            <option key={unit.value} value={unit.value}>
              {unit.label}
            </option>
          ))}
        </select>
      </div>
      <div className="col-span-2">
        <label className="block text-sm font-medium text-gray-700 mb-1">Rate</label>
        <div className="relative">
          <span className="absolute left-3 top-2 text-gray-500">₹</span>
          <input
            type="number"
            value={material.baseAmount || ''}
            onChange={handleBaseAmountChange}
            className="w-full pl-8 pr-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
            min="0"
            step="0.01"
            required
          />
        </div>
      </div>
      <div className="col-span-2">
        <label className="block text-sm font-medium text-gray-700 mb-1">GST %</label>
        <select
          value={material.gstPercentage || 18}
          onChange={handleGstChange}
          className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
          required
        >
          {GST_SLABS.map((slab) => (
            <option key={slab.value} value={slab.value}>
              {slab.label}
            </option>
          ))}
        </select>
      </div>
      <div className="col-span-1 flex items-center mt-6">
        <button
          onClick={() => onRemove(index)}
          className="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-full transition-colors duration-200"
          type="button"
          title="Remove material"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default function CreatePurchaseOrder() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [emailInput, setEmailInput] = useState('')
  
  const [formData, setFormData] = useState<FormData>({
    poNo: '',
    customPoNo: '',
    poDate: new Date().toISOString().split('T')[0],
    vendor: '',
    division: 'sugar',
    priority: 'medium',
    incoterms: 'FOB',
    deliveryDate: new Date().toISOString().split('T')[0],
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
    qty: 1,
    unit: 'pcs',
    baseAmount: 0,
    gstPercentage: 18,
    amountWithGst: 0,
    totalWithGst: 0,
    advancePercentage: 0,
    advanceAmount: 0,
    paymentTerm: '100_against_pi',
    calculationType: 'basic',
    notificationSettings: {
      emailNotifications: true,
      notifyVendor: true,
      additionalEmails: []
    }
  })

  useEffect(() => {
    fetchSuppliers()
    generateNextPoNo()
  }, [])

  const fetchSuppliers = async () => {
    try {
      const response = await fetch('/api/suppliers')
      if (!response.ok) throw new Error('Failed to fetch suppliers')
      const data = await response.json()
      setSuppliers(data)
    } catch (error) {
      console.error('Error loading suppliers:', error)
      toast.error('Error loading suppliers. Please try again later.')
    }
  }

  const calculateMaterialTotal = (material: Material) => {
    const baseTotal = material.quantity * material.baseAmount
    const gstAmount = (baseTotal * material.gstPercentage) / 100
    return baseTotal + gstAmount
  }

  const calculateBaseAmount = (totalAmount: number, gstPercentage: number) => {
    return totalAmount / (1 + (gstPercentage / 100))
  }

  const handleMaterialChange = (index: number, field: keyof Material, value: string | number) => {
    const updatedMaterials = [...formData.materials]
    const material = { ...updatedMaterials[index] }

    switch (field) {
      case 'name':
      case 'description':
      case 'unit':
        material[field] = value as string
        break
      case 'quantity':
        material[field] = Number(value)
        if (formData.calculationType === 'basic') {
          material.totalAmount = calculateMaterialTotal(material)
        } else {
          material.baseAmount = calculateBaseAmount(material.totalAmount, material.gstPercentage)
        }
        break
      case 'baseAmount':
        material[field] = Number(value)
        if (formData.calculationType === 'basic') {
          material.totalAmount = calculateMaterialTotal(material)
        }
        break
      case 'gstPercentage':
        material[field] = Number(value)
        if (formData.calculationType === 'basic') {
          material.totalAmount = calculateMaterialTotal(material)
        } else {
          material.baseAmount = calculateBaseAmount(material.totalAmount, material.gstPercentage)
        }
        break
      case 'totalAmount':
        material[field] = Number(value)
        if (formData.calculationType === 'total') {
          material.baseAmount = calculateBaseAmount(Number(value), material.gstPercentage)
        }
        break
    }

    updatedMaterials[index] = material
    setFormData(prev => ({
      ...prev,
      materials: updatedMaterials
    }))
  }

  const handleCalculationTypeChange = (type: 'basic' | 'total') => {
    const updatedMaterials = formData.materials.map(material => {
      if (type === 'total') {
        // When switching to total calculation, calculate base amount from total
        return {
          ...material,
          baseAmount: calculateBaseAmount(material.totalAmount, material.gstPercentage)
        }
      } else {
        // When switching to basic calculation, calculate total from base amount
        return {
          ...material,
          totalAmount: calculateMaterialTotal(material)
        }
      }
    })

    setFormData(prev => ({
      ...prev,
      calculationType: type,
      materials: updatedMaterials
    }))
  }

  const addMaterial = () => {
    setFormData(prev => ({
      ...prev,
      materials: [
        ...prev.materials,
        {
          name: '',
          description: '',
          quantity: 1,
          unit: 'pcs',
          baseAmount: 0,
          gstPercentage: 18,
          totalAmount: 0
        }
      ]
    }))
  }

  const removeMaterial = (index: number) => {
    if (formData.materials.length > 1) {
      setFormData(prev => ({
        ...prev,
        materials: prev.materials.filter((_, i) => i !== index)
      }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      // Validate required fields
      const requiredFields = {
        poNo: formData.poNo,
        vendor: formData.vendor,
        division: formData.division,
        priority: formData.priority,
        deliveryDate: formData.deliveryDate,
        'deliveryPeriod.value': formData.deliveryPeriod.value,
        'deliveryPeriod.unit': formData.deliveryPeriod.unit,
        paymentTerm: formData.paymentTerm,
        calculationType: formData.calculationType,
        unit: formData.unit,
        qty: formData.qty,
        advancePercentage: formData.advancePercentage
      }

      const missingFields = Object.entries(requiredFields)
        .filter(([key, value]) => {
          // Special handling for numeric fields
          if (key === 'advancePercentage' || key === 'qty' || key === 'deliveryPeriod.value') {
            return typeof value !== 'number';
          }
          // For other fields, check if they are empty strings or null/undefined
          return !value || (typeof value === 'string' && value.trim() === '');
        })
        .map(([key]) => key)

      if (missingFields.length > 0 || formData.materials.length === 0) {
        throw new Error(`Please fill in all required fields: ${missingFields.join(', ')}`)
      }

      // Validate materials
      const invalidMaterials = formData.materials.filter(m => 
        !m.name || !m.quantity || !m.unit || 
        m.baseAmount === undefined || m.gstPercentage === undefined
      )

      if (invalidMaterials.length > 0) {
        throw new Error('Please fill in all material fields')
      }

      // Calculate totals and prepare materials
      const { materials, totals } = formData.materials.reduce((acc, m) => {
        const baseTotal = m.quantity * m.baseAmount
        const gstAmount = (baseTotal * m.gstPercentage) / 100
        const totalWithGst = baseTotal + gstAmount

        acc.totals.baseTotal += baseTotal
        acc.totals.total += totalWithGst

        acc.materials.push({
          name: m.name.trim(),
          description: m.name.trim(), // Use name as description
          quantity: Number(m.quantity),
          unit: m.unit,
          baseAmount: Number(m.baseAmount),
          gstPercentage: Number(m.gstPercentage),
          totalAmount: Number(totalWithGst.toFixed(2))
        })

        return acc
      }, { 
        materials: [], 
        totals: { baseTotal: 0, total: 0 } 
      } as { 
        materials: any[], 
        totals: { baseTotal: number, total: number } 
      })

      // Validate totals
      if (totals.baseTotal <= 0) {
        throw new Error('Total base amount must be greater than 0')
      }

      if (totals.total <= 0) {
        throw new Error('Total amount with GST must be greater than 0')
      }

      // Calculate advance amount
      const advancePercentage = Number(formData.advancePercentage) || 0
      const advanceAmount = advancePercentage > 0 
        ? Number((totals.baseTotal * advancePercentage / 100).toFixed(2))
        : 0

      // Validate advance amount
      if (advanceAmount < 0) {
        throw new Error('Advance amount cannot be negative')
      }

      if (advanceAmount > totals.total) {
        throw new Error('Advance amount cannot be greater than total amount')
      }

      const purchaseOrderData = {
        poNo: formData.poNo.trim(),
        customPoNo: formData.customPoNo?.trim() || '',
        poDate: formData.poDate,
        vendor: formData.vendor.trim(),
        division: formData.division.trim(),
        priority: formData.priority.trim(),
        incoterms: formData.incoterms || 'FOB',
        deliveryDate: formData.deliveryDate,
        deliveryPeriod: {
          value: Number(formData.deliveryPeriod.value),
          unit: formData.deliveryPeriod.unit
        },
        materials,
        qty: Number(formData.qty),
        unit: formData.unit,
        amountWithGst: Number(totals.total.toFixed(2)),
        advanceAmount,
        advancePercentage,
        paymentTerm: formData.paymentTerm,
        calculationType: formData.calculationType,
        notificationSettings: formData.notificationSettings,
        status: 'Draft'
      }

      console.log('Submitting purchase order data:', purchaseOrderData)

      const response = await fetch('/api/purchase-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(purchaseOrderData)
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.details || errorData.error || 'Failed to create purchase order')
      }

      toast.success('Purchase order created successfully')
      router.push('/purchase-orders')
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to create purchase order'
      toast.error(message)
      console.error('Create PO error:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const generateNextPoNo = async () => {
    try {
      const response = await fetch('/api/purchase-orders/latest')
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.details || errorData.error || 'Failed to fetch latest PO number')
      }
      
        const data = await response.json()
        const lastPoNo = data.lastPoNo || 'PO-0000'
      
      // Extract the number part, defaulting to 0 if not found
      let currentNumber = 0
      const matches = lastPoNo.match(/PO-(\d+)/)
      if (matches && matches[1]) {
        currentNumber = parseInt(matches[1], 10)
      }
      
      // Increment and format the new number
      const nextNumber = currentNumber + 1
      const nextPoNo = `PO-${nextNumber.toString().padStart(4, '0')}`
      
        setFormData(prev => ({ ...prev, poNo: nextPoNo }))
    } catch (error) {
      console.error('Error generating PO number:', error)
      // Generate a new PO number starting from 1
      const nextPoNo = 'PO-0001'
      toast.error('Failed to fetch latest PO number. Using ' + nextPoNo)
      setFormData(prev => ({ ...prev, poNo: nextPoNo }))
    }
  }

  const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  const handleEmailKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      const email = emailInput.trim()
      if (email && isValidEmail(email)) {
        if (!formData.notificationSettings.additionalEmails.includes(email)) {
          setFormData(prev => ({
            ...prev,
            notificationSettings: {
              ...prev.notificationSettings,
              additionalEmails: [...prev.notificationSettings.additionalEmails, email]
            }
          }))
        }
        setEmailInput('')
      }
    }
  }

  const handleEmailBlur = () => {
    const email = emailInput.trim()
    if (email && isValidEmail(email)) {
      if (!formData.notificationSettings.additionalEmails.includes(email)) {
        setFormData(prev => ({
          ...prev,
          notificationSettings: {
            ...prev.notificationSettings,
            additionalEmails: [...prev.notificationSettings.additionalEmails, email]
          }
        }))
      }
      setEmailInput('')
    }
  }

  const removeEmail = (index: number) => {
    setFormData(prev => ({
      ...prev,
      notificationSettings: {
        ...prev.notificationSettings,
        additionalEmails: prev.notificationSettings.additionalEmails.filter((_, i) => i !== index)
      }
    }))
  }

  const paymentTerms = [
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

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Create Purchase Order</h1>
          <p className="mt-2 text-sm text-gray-600">Fill in the details below to create a new purchase order</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 bg-white shadow rounded-lg p-6">
          {/* Vendor Name - Full Width */}
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Vendor Name <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.vendor}
              onChange={(e) => {
                const selectedSupplier = suppliers.find(s => s._id === e.target.value)
                setFormData({ ...formData, vendor: e.target.value })
              }}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 bg-white text-black"
              required
            >
              <option value="" className="text-black">Select Vendor</option>
              {suppliers && suppliers.length > 0 ? (
                suppliers.map((supplier) => (
                  <option 
                    key={supplier._id} 
                    value={supplier._id} 
                    className="text-black"
                  >
                    {supplier.vendorName.trim()}
                  </option>
                ))
              ) : (
                <option value="" disabled className="text-black">
                  {suppliers === null ? 'Loading vendors...' : 'No vendors available'}
                </option>
              )}
            </select>
          </div>

          {/* Basic Information */}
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
                onChange={(e) => {
                  const selectedDivision = e.target.value.trim()
                  setFormData({ ...formData, division: selectedDivision })
                }}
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
                Delivery Time
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="0"
                  value={formData.deliveryPeriod.value}
                  onChange={(e) => {
                    const value = Number(e.target.value)
                    const poDate = new Date(formData.poDate)
                    if (isNaN(poDate.getTime())) {
                      toast.error('Please select a valid PO Date first')
                      return
                    }
                    
                    const deliveryDate = new Date(poDate)
                    if (formData.deliveryPeriod.unit === 'weeks') {
                      deliveryDate.setDate(deliveryDate.getDate() + (value * 7))
                    } else {
                      deliveryDate.setDate(deliveryDate.getDate() + value)
                    }
                    
                    if (!isNaN(deliveryDate.getTime())) {
                      setFormData({
                        ...formData,
                        deliveryPeriod: {
                          value: value,
                          unit: formData.deliveryPeriod.unit
                        },
                        deliveryDate: deliveryDate.toISOString().split('T')[0]
                      })
                    }
                  }}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                />
                <select
                  value={formData.deliveryPeriod.unit}
                  onChange={(e) => {
                    const unit = e.target.value as 'days' | 'weeks'
                    const poDate = new Date(formData.poDate)
                    if (isNaN(poDate.getTime())) {
                      toast.error('Please select a valid PO Date first')
                      return
                    }
                    
                    const deliveryDate = new Date(poDate)
                    if (unit === 'weeks') {
                      deliveryDate.setDate(deliveryDate.getDate() + (formData.deliveryPeriod.value * 7))
                    } else {
                      deliveryDate.setDate(deliveryDate.getDate() + formData.deliveryPeriod.value)
                    }
                    
                    if (!isNaN(deliveryDate.getTime())) {
                      setFormData({
                        ...formData,
                        deliveryPeriod: {
                          value: formData.deliveryPeriod.value,
                          unit: unit
                        },
                        deliveryDate: deliveryDate.toISOString().split('T')[0]
                      })
                    }
                  }}
                  className="mt-1 block w-24 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                >
                  <option value="days">Days</option>
                  <option value="weeks">Weeks</option>
                </select>
              </div>
            </div>

            {/* Delivery Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Delivery Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={formData.deliveryDate}
                onChange={(e) => {
                  const date = new Date(e.target.value)
                  if (!isNaN(date.getTime())) {
                    setFormData({ ...formData, deliveryDate: e.target.value })
                  }
                }}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                required
              />
            </div>

            {/* Advance Payment (%) */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Advance Payment (%)
              </label>
              <div className="flex items-center">
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={formData.advancePercentage}
                  onChange={(e) => setFormData({ ...formData, advancePercentage: Number(e.target.value) })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                />
                <span className="ml-2 mt-1 text-gray-500">%</span>
              </div>
            </div>

            {/* Payment Terms */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Payment Terms
              </label>
              <select
                value={formData.paymentTerm}
                onChange={(e) => setFormData({ ...formData, paymentTerm: e.target.value })}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
              >
                <option value="">Select Payment Term</option>
                {paymentTerms.map((term) => (
                  <option key={term.value} value={term.value}>
                    {term.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Incoterms */}
            <div>
              <label htmlFor="incoterms" className="block text-sm font-medium text-gray-700">
                Incoterms
              </label>
              <select
                id="incoterms"
                name="incoterms"
                value={formData.incoterms}
                onChange={(e) => setFormData({ ...formData, incoterms: e.target.value })}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              >
                {incotermsOptions.map((term) => (
                  <option key={term.value} value={term.value}>
                    {term.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Materials List Section */}
          <div className="bg-white p-6 rounded-lg shadow">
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
                <button
                  type="button"
                  onClick={addMaterial}
                  className="px-3 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center gap-1.5 transition-colors duration-200 text-sm"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                  </svg>
                  Add Material
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-gray-300 px-2 py-1 text-left text-sm font-semibold text-gray-700">Material Name</th>
                    <th className="border border-gray-300 px-2 py-1 text-left text-sm font-semibold text-gray-700">Quantity</th>
                    <th className="border border-gray-300 px-2 py-1 text-left text-sm font-semibold text-gray-700 w-16">Unit</th>
                    <th className="border border-gray-300 px-2 py-1 text-left text-sm font-semibold text-gray-700 w-24">GST %</th>
                    {formData.calculationType === 'basic' ? (
                      <>
                        <th className="border border-gray-300 px-2 py-1 text-right text-sm font-semibold text-gray-700">Rate</th>
                        <th className="border border-gray-300 px-2 py-1 text-right text-sm font-semibold text-gray-700">Total Amount With GST</th>
                      </>
                    ) : (
                      <>
                        <th className="border border-gray-300 px-2 py-1 text-right text-sm font-semibold text-gray-700">Total Amount With GST</th>
                        <th className="border border-gray-300 px-2 py-1 text-right text-sm font-semibold text-gray-700">Rate</th>
                      </>
                    )}
                    <th className="border border-gray-300 px-2 py-1 text-center text-sm font-semibold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {formData.materials.map((material, index) => (
                    <Fragment key={`material-${index}`}>
                      <tr className="hover:bg-gray-50">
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
                            onClick={() => removeMaterial(index)}
                            className="text-red-600 hover:text-red-800 hover:bg-red-50 p-1 rounded-md transition-colors duration-200"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                            </svg>
                          </button>
                        </td>
                      </tr>
                      {material.name && (
                        <tr>
                          <td colSpan={7} className="px-2 py-1 text-sm text-gray-600 bg-gray-50">
                            {material.name}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Order Summary */}
          <div className="bg-gray-50 p-4 rounded-md mt-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Order Summary</h2>
            <div className="grid grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-gray-500">Total Rate Amount</p>
                <p className="text-lg font-medium text-gray-900">
                  ₹{formData.materials.reduce((sum, m) => sum + (m.quantity * m.baseAmount), 0).toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Total GST Amount</p>
                <p className="text-lg font-medium text-gray-900">
                  ₹{formData.materials.reduce((sum, m) => sum + ((m.quantity * m.baseAmount * m.gstPercentage) / 100), 0).toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Amount with GST</p>
                <p className="text-lg font-medium text-gray-900">
                  ₹{formData.materials.reduce((sum, m) => sum + m.totalAmount, 0).toFixed(2)}
                </p>
              </div>
              {formData.advancePercentage > 0 && (
                <div>
                  <p className="text-sm text-gray-500">Advance Amount</p>
                  <p className="text-lg font-medium text-gray-900">
                    ₹{(() => {
                      const baseTotal = formData.materials.reduce((sum, m) => sum + (m.quantity * m.baseAmount), 0)
                      const baseAdvance = (baseTotal * formData.advancePercentage) / 100
                      return baseAdvance.toFixed(2)
                    })()} ({formData.advancePercentage}%)
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Notification Settings */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Notification Settings</h2>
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
                    className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                  />
                  <label className="ml-2 block text-sm text-gray-900">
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
                    className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                  />
                  <label className="ml-2 block text-sm text-gray-900">
                    Notify Vendor
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Additional Email Addresses
                </label>
                <div className="mt-1">
                  <div className="flex flex-wrap gap-2 p-2 border rounded-md min-h-[42px] bg-white">
                    {formData.notificationSettings.additionalEmails.map((email, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-1 bg-gray-100 px-2 py-1 rounded-md text-sm"
                      >
                        <span>{email}</span>
                        <button
                          type="button"
                          onClick={() => removeEmail(index)}
                          className="text-gray-500 hover:text-gray-700"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                          </svg>
                        </button>
                      </div>
                    ))}
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      onKeyDown={handleEmailKeyDown}
                      onBlur={handleEmailBlur}
                      className="flex-1 min-w-[200px] border-0 focus:ring-0 p-0 text-sm bg-transparent"
                      placeholder="Type email and press Enter or comma"
                    />
                  </div>
                  <p className="mt-1 text-sm text-gray-500">
                    Press Enter or comma to add an email address
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Submit Buttons */}
          <div className="flex justify-end space-x-3 pt-6 border-t">
            <button
              type="button"
              onClick={() => router.push('/purchase-orders')}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-md hover:bg-indigo-700 disabled:opacity-50"
            >
              {isLoading ? 'Creating...' : 'Create Purchase Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
} 