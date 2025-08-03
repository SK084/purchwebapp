'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { format } from 'date-fns'
import { IMaterialDispatch } from '@/types/material-dispatch'
import { IPurchaseOrder } from '@/types/purchase-order'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'

const receiptSchema = z.object({
  grnNumber: z.string().min(1, 'GRN number is required'),
  receivedBy: z.string().min(1, 'Received by is required'),
  receivedDate: z.string().min(1, 'Received date is required'),
  items: z.array(z.object({
    materialId: z.string().min(1, 'Material ID is required'),
    name: z.string().min(1, 'Material name is required'),
    receivedQuantity: z.number().min(0, 'Quantity must be 0 or greater'),
    unit: z.string().min(1, 'Unit is required'),
    remarks: z.string().optional()
  }))
})

type FormData = z.infer<typeof receiptSchema>

interface ReceiptFormProps {
  dispatch: IMaterialDispatch
  userName: string
  onSubmit: (data: FormData) => void
  isLoading?: boolean
  initialData?: {
    grnNumber: string
    receivedBy: string
    receivedDate: string
    items: {
      materialId: string
      name: string
      receivedQuantity: number
      unit: string
      remarks?: string
    }[]
  }
}

export function ReceiptForm({ dispatch, userName, onSubmit, isLoading = false, initialData }: ReceiptFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm<FormData>({
    resolver: zodResolver(receiptSchema),
    defaultValues: initialData
  })

  useEffect(() => {
    if (!initialData && dispatch) {
      // Only auto-generate data if we're not editing
      const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
      const grnNumber = `GRN-${dispatch.docketNo}-${format(new Date(), 'yyyyMMdd')}-${randomSuffix}`;
      
      // Pre-populate form with dispatch data
      const poDetails = typeof dispatch.purchaseOrder === 'object' ? dispatch.purchaseOrder as IPurchaseOrder : null;
      const items = poDetails?.materials?.map(material => ({
        materialId: material.name,
        name: material.name,
        receivedQuantity: material.quantity,
        unit: material.unit,
        remarks: ''
      })) || []

      reset({
        grnNumber,
        receivedBy: userName,
        receivedDate: format(new Date(), 'yyyy-MM-dd'),
        items
      })
    }
  }, [dispatch, reset, userName, initialData])

  const onFormSubmit = (data: FormData) => {
    onSubmit(data)
  }

  return (
    <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div>
          <Label>GRN Number</Label>
          <Input
            {...register('grnNumber')}
            readOnly
            className="bg-gray-50"
          />
          {errors.grnNumber && (
            <p className="mt-1 text-sm text-red-600">{errors.grnNumber.message}</p>
          )}
        </div>

        <div>
          <Label>Received By</Label>
          <Input
            {...register('receivedBy')}
            defaultValue={userName}
            readOnly
            className="bg-gray-50"
          />
          {errors.receivedBy && (
            <p className="mt-1 text-sm text-red-600">{errors.receivedBy.message}</p>
          )}
        </div>

        <div>
          <Label>Received Date</Label>
          <Input
            type="date"
            {...register('receivedDate')}
          />
          {errors.receivedDate && (
            <p className="mt-1 text-sm text-red-600">{errors.receivedDate.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <Label>Materials</Label>
        {(() => {
          const poDetails = typeof dispatch.purchaseOrder === 'object' ? dispatch.purchaseOrder as IPurchaseOrder : null;
          return poDetails?.materials?.map((material, index) => (
            <div key={material.name} className="grid grid-cols-1 gap-4 p-4 border rounded-lg md:grid-cols-3">
              <input
                type="hidden"
                {...register(`items.${index}.materialId`)}
                value={material.name}
              />
              
              <div>
                <Label>Material Name</Label>
                <Input
                  {...register(`items.${index}.name`)}
                  defaultValue={material.name}
                  readOnly
                  className="bg-gray-50"
                />
              </div>

              <div>
                <Label>Received Quantity</Label>
                <Input
                  type="number"
                  {...register(`items.${index}.receivedQuantity`, {
                    valueAsNumber: true
                  })}
                  defaultValue={material.quantity}
                />
                {errors.items?.[index]?.receivedQuantity && (
                  <p className="mt-1 text-sm text-red-600">{errors.items[index]?.receivedQuantity?.message}</p>
                )}
              </div>

              <div>
                <Label>Unit</Label>
                <Input
                  {...register(`items.${index}.unit`)}
                  defaultValue={material.unit}
                  readOnly
                  className="bg-gray-50"
                />
              </div>

              <div className="md:col-span-3">
                <Label>Remarks</Label>
                <Input
                  {...register(`items.${index}.remarks`)}
                  placeholder="Add any remarks about this material (optional)"
                />
              </div>
            </div>
          )) || null;
        })()}
      </div>

      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={isLoading}
          className="bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          {isLoading ? 'Creating Receipt...' : 'Create Receipt'}
        </Button>
      </div>
    </form>
  )
} 