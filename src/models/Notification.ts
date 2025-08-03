import mongoose, { Schema, Document } from 'mongoose'

export interface INotification extends Document {
  type: string
  title: string
  message: string
  recipient: mongoose.Types.ObjectId
  read: boolean
  metadata?: Record<string, any>
  createdAt: Date
  updatedAt: Date
}

const notificationSchema = new Schema({
  type: {
    type: String,
    required: true,
    enum: ['purchase_order_created', 'purchase_order_updated', 'purchase_order_deleted', 'payment_created', 'payment_updated', 'material_dispatch_created', 'material_dispatch_updated']
  },
  title: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  recipient: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  read: {
    type: Boolean,
    default: false
  },
  metadata: {
    type: Schema.Types.Mixed,
    default: {}
  }
}, {
  timestamps: true
})

// Create indexes for better query performance
notificationSchema.index({ recipient: 1, read: 1 })
notificationSchema.index({ createdAt: -1 })

export const Notification = mongoose.models.Notification || mongoose.model<INotification>('Notification', notificationSchema) 