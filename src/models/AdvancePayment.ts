import mongoose, { Document } from 'mongoose'
import { IPurchaseOrder } from '@/types/purchase-order'

export interface IAdvancePayment extends Document {
  purchaseOrder: mongoose.Types.ObjectId | IPurchaseOrder
  advancePaidAmount: number
  paymentDate: Date
  remarks?: string
  createdAt: Date
  updatedAt: Date
}

const advancePaymentSchema = new mongoose.Schema<IAdvancePayment>(
  {
    purchaseOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PurchaseOrder',
      required: true,
    },
    advancePaidAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    remarks: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
)

// Add validation to ensure advancePaidAmount doesn't exceed PO's advanceAmount
advancePaymentSchema.pre<IAdvancePayment>('save', async function(this: IAdvancePayment, next: mongoose.CallbackWithoutResultAndOptionalError) {
  const purchaseOrder = await mongoose.model<IPurchaseOrder>('PurchaseOrder').findById(this.purchaseOrder)
  if (!purchaseOrder) {
    throw new Error('Purchase Order not found')
  }
  
  if (this.advancePaidAmount > purchaseOrder.advanceAmount) {
    throw new Error('Advance paid amount cannot exceed the advance amount specified in the Purchase Order')
  }
  
  next()
})

export const AdvancePayment = mongoose.models.AdvancePayment || mongoose.model<IAdvancePayment>('AdvancePayment', advancePaymentSchema) 