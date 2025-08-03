'use client'

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { IMaterialDispatch, IMaterialDispatchInput } from "@/types/material-dispatch";
import type { IPurchaseOrder } from "@/types/purchase-order";
import { getVendorNameFromVendor } from "@/utils/typeGuards";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";
import { Types } from "mongoose";
import { DocumentUpload } from "@/components/common/DocumentUpload";
import { SearchableDropdown } from "@/components/common/SearchableDropdown";
import { format } from "date-fns";
import { useEffect, useState } from "react";
import TransporterSelect from "@/components/TransporterSelect";

// Import Option interface from SearchableDropdown
interface Option {
  value: string;
  vendor: string;
  poNumber: string;
  amount: string;
  paymentStatus: 'Paid' | 'Partial' | 'Pending';
  materialName: string;
}

const materialDispatchSchema = z.object({
  purchaseOrder: z.string().min(1, "Purchase Order is required"),
  transporterName: z.string().optional(),
  docketNo: z.string().optional(),
  dispatchDate: z.date({
    required_error: "Dispatch date is required",
  }),
  vehicleNo: z.string().optional(),
  driverName: z.string().optional(),
  driverContact: z.string().max(15, "Contact number too long").optional(),
  remarks: z.string().optional(),
  docketDocument: z.any().optional(),
  removeDocketDocument: z.boolean().optional(),
});

type MaterialDispatchFormData = z.infer<typeof materialDispatchSchema>;

interface MaterialDispatchFormProps {
  initialData?: Partial<IMaterialDispatch & { docketDocumentUrl?: string; docketDocumentFilename?: string }>;
  purchaseOrders: IPurchaseOrder[];
  onSubmit: (data: IMaterialDispatchInput & { removeDocketDocument?: boolean }) => void;
  isLoading?: boolean;
}

interface DocumentUploadProps {
  onFileChange: (file: File | null) => void;
  accept?: string;
  disabled?: boolean;
  maxSizeMB?: number;
  initialFileName?: string;
  initialFileUrl?: string;
  onRemoveInitial?: () => void;
}

interface TransporterSelectProps {
  value?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  error?: string;
}

export function MaterialDispatchForm({
  initialData,
  purchaseOrders,
  onSubmit,
  isLoading = false,
}: MaterialDispatchFormProps) {
  const [initialPOSet, setInitialPOSet] = useState(false);

  console.log('MaterialDispatchForm: initialData', initialData);
  console.log('MaterialDispatchForm: purchaseOrders', purchaseOrders);

  const {
    register,
    handleSubmit,
    formState: { errors },
    control,
    setValue,
    watch,
  } = useForm<MaterialDispatchFormData>({
    resolver: zodResolver(materialDispatchSchema),
    defaultValues: {
      purchaseOrder: (initialData?.purchaseOrder && typeof initialData.purchaseOrder === 'object' && '_id' in initialData.purchaseOrder) 
        ? initialData.purchaseOrder._id.toString() 
        : (typeof initialData?.purchaseOrder === 'string' ? initialData.purchaseOrder : ''),
      transporterName: initialData?.transporterName || "",
      docketNo: initialData?.docketNo || "",
      dispatchDate: initialData?.dispatchDate ? new Date(initialData.dispatchDate) : new Date(),
      vehicleNo: initialData?.vehicleNo || "",
      driverName: initialData?.driverName || "",
      driverContact: initialData?.driverContact || "",
      remarks: initialData?.remarks || "",
      docketDocument: null,
      removeDocketDocument: false,
    },
  });

  const purchaseOrder = watch('purchaseOrder');

  console.log('MaterialDispatchForm: watched purchaseOrder', purchaseOrder);

  const formatPurchaseOrderOption = (po: IPurchaseOrder): Option => {
    // Get vendor name, handling both string and object vendor types
    const vendorName = typeof po.vendor === 'object' && po.vendor && 'vendorName' in po.vendor 
      ? String(po.vendor.vendorName)
      : typeof po.vendor === 'string' ? po.vendor : 'Unknown Vendor';
    
    // Format amount with Indian currency format
    const amount = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(po.amountWithGst);

    // Get material name from the first material
    const materialName = Array.isArray(po.materials) && po.materials.length > 0
      ? po.materials[0].name
      : 'N/A';

    // Format PO date
    const poDateFormatted = format(new Date(po.poDate), 'dd/MM/yyyy');
    
    // Create PO number display with custom PO if available
    const poNumber = po.customPoNo 
      ? `${po.poNo} (${po.customPoNo}) - ${poDateFormatted}`
      : `${po.poNo} - ${poDateFormatted}`;

    return {
      value: po._id.toString(),
      vendor: vendorName,
      poNumber: poNumber,
      amount,
      paymentStatus: po.paymentStatus || 'Pending',
      materialName
    };
  };

  const dropdownOptions = purchaseOrders.map(formatPurchaseOrderOption);

  console.log('MaterialDispatchForm: dropdownOptions', dropdownOptions);

  // Set initial purchase order when component mounts or initialData changes
  useEffect(() => {
    if (initialData?.purchaseOrder && purchaseOrders.length > 0 && !initialPOSet) {
      let poId: string | undefined;

      // Handle string ID
      if (typeof initialData.purchaseOrder === 'string') {
        poId = initialData.purchaseOrder;
      } 
      // Handle populated purchase order object
      else if (typeof initialData.purchaseOrder === 'object') {
        poId = ('_id' in initialData.purchaseOrder) 
          ? initialData.purchaseOrder._id.toString()
          : initialData.purchaseOrder.toString(); // Fallback for safety, though it should have _id
      }

      if (poId) {
        console.log('MaterialDispatchForm useEffect: Derived poId', poId);
        console.log('MaterialDispatchForm useEffect: purchaseOrders.some result', purchaseOrders.some(po => po._id.toString() === poId));
      }

      if (poId && purchaseOrders.some(po => po._id.toString() === poId)) {
        console.log('Setting initial purchase order ID (from useEffect):', poId);
        setValue('purchaseOrder', poId);
        setInitialPOSet(true); // Mark as set
      }
    }

    // Set initial dispatch date if available
    if (initialData?.dispatchDate) {
      console.log('Setting initial dispatch date:', initialData.dispatchDate);
      setValue('dispatchDate', new Date(initialData.dispatchDate));
    }

  }, [initialData, purchaseOrders, setValue, initialPOSet]); // Add initialPOSet to dependencies

  const handleFormSubmit = (formDataFromHook: MaterialDispatchFormData) => {
    const submitData: IMaterialDispatchInput & { removeDocketDocument?: boolean } = {
      purchaseOrder: formDataFromHook.purchaseOrder,
      transporterName: formDataFromHook.transporterName || '',
      docketNo: formDataFromHook.docketNo || '',
      dispatchDate: formDataFromHook.dispatchDate.toISOString(),
      vehicleNo: formDataFromHook.vehicleNo,
      driverName: formDataFromHook.driverName,
      driverContact: formDataFromHook.driverContact,
      remarks: formDataFromHook.remarks,
      docketDocument: formDataFromHook.docketDocument,
      removeDocketDocument: formDataFromHook.removeDocketDocument,
    };
    onSubmit(submitData);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-8">
      {/* New Full-Width PO & Vendor Information Section */}
      <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">PO & Vendor Information</h2>
        <div className="grid grid-cols-1 gap-6">
          {/* Purchase Order field moved here */}
          <div>
            <Label htmlFor="purchaseOrder">Purchase Order</Label>
            <SearchableDropdown
              options={dropdownOptions}
              value={purchaseOrder}
              onChange={(value) => setValue('purchaseOrder', value)}
              placeholder="Search purchase orders..."
              disabled={isLoading}
              error={errors.purchaseOrder?.message}
            />
          </div>
          
          {/* Display selected PO details */}
          {purchaseOrder && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2 bg-gray-50 p-4 rounded-md">
              {/* Vendor Information */}
              <div>
                <h3 className="text-sm font-medium text-gray-500">Vendor</h3>
                <p className="text-base text-gray-900 mt-1">
                  {dropdownOptions.find(opt => opt.value === purchaseOrder)?.vendor || 'N/A'}
                </p>
              </div>
              
              {/* Material Information */}
              <div>
                <h3 className="text-sm font-medium text-gray-500">Material</h3>
                <p className="text-base text-gray-900 mt-1">
                  {dropdownOptions.find(opt => opt.value === purchaseOrder)?.materialName || 'N/A'}
                </p>
              </div>
              
              {/* Amount Information */}
              <div>
                <h3 className="text-sm font-medium text-gray-500">Amount</h3>
                <p className="text-base text-gray-900 mt-1">
                  {dropdownOptions.find(opt => opt.value === purchaseOrder)?.amount || 'N/A'}
                </p>
              </div>
              
              {/* Payment Status */}
              <div>
                <h3 className="text-sm font-medium text-gray-500">Payment Status</h3>
                <p className={`text-base mt-1 ${
                  dropdownOptions.find(opt => opt.value === purchaseOrder)?.paymentStatus === 'Paid' 
                    ? 'text-green-600 font-medium' 
                    : dropdownOptions.find(opt => opt.value === purchaseOrder)?.paymentStatus === 'Partial'
                    ? 'text-yellow-600 font-medium'
                    : 'text-red-600 font-medium'
                }`}>
                  {dropdownOptions.find(opt => opt.value === purchaseOrder)?.paymentStatus || 'N/A'}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Existing two-column layout for the rest of the form */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-8">
          {/* Section for Dispatch Date, Docket Number, Upload Docket */}
          <div className="bg-white p-6 rounded-lg border border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Dispatch Details</h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <Label htmlFor="dispatchDate">Dispatch Date</Label>
                <DatePicker
                  control={control}
                  name="dispatchDate"
                  disabled={isLoading}
                  placeholder="Select dispatch date"
                />
                {errors.dispatchDate && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.dispatchDate.message}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="docketNo">Docket Number</Label>
                <Input
                  id="docketNo"
                  type="text"
                  {...register("docketNo")}
                  disabled={isLoading}
                />
                {errors.docketNo && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.docketNo.message}
                  </p>
                )}
              </div>
              <div className="col-span-1 md:col-span-2">
                <Label htmlFor="docketDocument">Upload Docket Document</Label>
                <DocumentUpload
                  onFileChange={(file) => setValue('docketDocument', file)}
                  accept=".pdf,.jpg,.jpeg,.png"
                  disabled={isLoading}
                  initialFileName={initialData?.docketDocumentFilename}
                  initialFileUrl={initialData?.docketDocumentUrl}
                  onRemoveInitial={() => setValue('removeDocketDocument', true)}
                />
                {errors.docketDocument && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.docketDocument.message?.toString()}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Section for Transporter, Vehicle, Driver */}
          <div className="bg-white p-6 rounded-lg border border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Transport Details</h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <Label htmlFor="transporterName">Transporter Name</Label>
                <TransporterSelect
                  value={watch('transporterName')}
                  onChange={(value) => setValue('transporterName', value)}
                  disabled={isLoading}
                  error={errors.transporterName?.message}
                />
              </div>
              <div>
                <Label htmlFor="vehicleNo">Vehicle Number</Label>
                <Input
                  id="vehicleNo"
                  type="text"
                  {...register("vehicleNo")}
                  disabled={isLoading}
                />
                {errors.vehicleNo && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.vehicleNo.message}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="driverName">Driver Name</Label>
                <Input
                  id="driverName"
                  type="text"
                  {...register("driverName")}
                  disabled={isLoading}
                />
                {errors.driverName && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.driverName.message}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="driverContact">Driver Contact</Label>
                <Input
                  id="driverContact"
                  type="text"
                  {...register("driverContact")}
                  disabled={isLoading}
                />
                {errors.driverContact && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.driverContact.message}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Section for Remarks */}
        <div className="lg:col-span-1">
          <div className="bg-white p-6 rounded-lg border border-gray-200 h-full flex flex-col">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Remarks</h2>
            <textarea
              id="remarks"
              {...register("remarks")}
              rows={6}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm flex-grow"
              disabled={isLoading}
            ></textarea>
            {errors.remarks && (
              <p className="text-red-500 text-sm mt-1">
                {errors.remarks.message}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Submit button */}
      <div className="mt-8 flex justify-end">
        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Updating..." : "Update Dispatch"}
        </Button>
      </div>
    </form>
  );
} 