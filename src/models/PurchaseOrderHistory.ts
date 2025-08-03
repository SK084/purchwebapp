import mongoose from 'mongoose'
import { IPurchaseOrder } from '@/types/purchase-order'
import { IUser } from './User'

export interface IPurchaseOrderHistory extends mongoose.Document {
  _id: mongoose.Types.ObjectId
  purchaseOrder: mongoose.Types.ObjectId | (IPurchaseOrder & { _id: mongoose.Types.ObjectId })
  previousStatus?: 'Draft' | 'Pending' | 'Approved' | 'Rejected' | 'Completed'
  newStatus: 'Draft' | 'Pending' | 'Approved' | 'Rejected' | 'Completed'
  comment?: string
  changedBy: mongoose.Types.ObjectId | IUser
  changedAt: Date
}

const purchaseOrderHistorySchema = new mongoose.Schema<IPurchaseOrderHistory>(
  {
    purchaseOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PurchaseOrder',
      required: true,
    },
    previousStatus: {
      type: String,
      enum: ['Draft', 'Pending', 'Approved', 'Rejected', 'Completed'],
    },
    newStatus: {
      type: String,
      enum: ['Draft', 'Pending', 'Approved', 'Rejected', 'Completed'],
      required: true,
    },
    comment: {
      type: String,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: { createdAt: 'changedAt', updatedAt: false },
  }
)

export const PurchaseOrderHistory = mongoose.models.PurchaseOrderHistory || 
  mongoose.model<IPurchaseOrderHistory>('PurchaseOrderHistory', purchaseOrderHistorySchema) 