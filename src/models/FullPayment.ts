import mongoose from 'mongoose'
import { IPurchaseOrder } from '@/types/purchase-order'

export interface IFullPayment {
  _id?: mongoose.Types.ObjectId
  purchaseOrder: mongoose.Types.ObjectId | IPurchaseOrder
  totalAmount: number
  paidAmount: number
  status: 'Pending' | 'Partial' | 'Completed'
  transactions?: {
    amount: number
    date: Date
    referenceNo: string
    notes?: string
    paymentType: 'advance' | 'partial' | 'final'
  }[]
  createdAt: Date
  updatedAt: Date
}

const fullPaymentSchema = new mongoose.Schema<IFullPayment>(
  {
    purchaseOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PurchaseOrder',
      required: true,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    paidAmount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ['Pending', 'Partial', 'Completed'],
      required: true,
      default: 'Pending',
    },
    transactions: [{
      amount: {
        type: Number,
        required: true,
        min: 0,
      },
      date: {
        type: Date,
        required: true,
      },
      referenceNo: {
        type: String,
        required: true,
      },
      notes: String,
      paymentType: {
        type: String,
        enum: ['advance', 'partial', 'final'],
        required: true,
      },
    }],
  },
  {
    timestamps: true,
  }
)

// Update status based on paid amount
fullPaymentSchema.pre('save', function(next) {
  if (this.paidAmount === 0) {
    this.status = 'Pending'
  } else if (this.paidAmount < this.totalAmount) {
    this.status = 'Partial'
  } else {
    this.status = 'Completed'
  }
  next()
})

export const FullPayment = mongoose.models.FullPayment ||
  mongoose.model<IFullPayment>('FullPayment', fullPaymentSchema) 