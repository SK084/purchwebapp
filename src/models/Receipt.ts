import mongoose, { Document } from 'mongoose'
import { IMaterialDispatch } from './MaterialDispatch'

export interface IReceiptItem {
  name: string
  quantity: number
  unit: string
}

export interface IReceipt extends Document {
  _id: mongoose.Types.ObjectId
  grnNumber: string
  materialDispatch: mongoose.Types.ObjectId | IMaterialDispatch
  receivedBy: string
  receivedDate: Date
  items: IReceiptItem[]
  remarks?: string
  createdBy: mongoose.Types.ObjectId
  createdAt: Date
  updatedAt: Date
}

const receiptSchema = new mongoose.Schema({
  grnNumber: {
    type: String,
    required: true
  },
  materialDispatch: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MaterialDispatch',
    required: true
  },
  receivedBy: {
    type: String,
    required: true
  },
  receivedDate: {
    type: Date,
    required: true,
    default: Date.now
  },
  items: [{
    name: {
      type: String,
      required: true
    },
    quantity: {
      type: Number,
      required: true
    },
    unit: {
      type: String,
      required: true
    }
  }],
  remarks: {
    type: String,
    trim: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
})

// Add indexes
receiptSchema.index({ grnNumber: 1 }, { unique: true })
receiptSchema.index({ materialDispatch: 1 })
receiptSchema.index({ receivedDate: -1 })

export const Receipt = mongoose.models.Receipt || mongoose.model<IReceipt>('Receipt', receiptSchema) 