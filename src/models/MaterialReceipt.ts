import mongoose from 'mongoose'
import { IPurchaseOrder } from '@/types/purchase-order'

interface MaterialReceiptItem {
  itemName: string
  quantity: number
  receivedQuantity: number
  pendingQuantity: number
  unit?: string
  notes?: string
}

export interface IMaterialReceipt {
  _id?: mongoose.Types.ObjectId
  purchaseOrder: mongoose.Types.ObjectId | (IPurchaseOrder & { _id: mongoose.Types.ObjectId })
  grnNumber: string
  status: 'Pending' | 'Partial' | 'Completed'
  expectedDate: Date
  actualDeliveryDate?: Date
  items: MaterialReceiptItem[]
  materialDispatch?: mongoose.Types.ObjectId
  qualityCheck?: {
    passed: boolean
    comments?: string
    checkedBy?: mongoose.Types.ObjectId
    checkedAt?: Date
  }
  documents?: {
    name: string
    url: string
    uploadedAt: Date
  }[]
  notes?: string
  createdAt: Date
  updatedAt: Date
}

const materialReceiptItemSchema = new mongoose.Schema<MaterialReceiptItem>({
  itemName: {
    type: String,
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 0,
  },
  receivedQuantity: {
    type: Number,
    required: true,
    default: 0,
    min: 0,
  },
  pendingQuantity: {
    type: Number,
    required: true,
    default: function(this: MaterialReceiptItem) {
      return this.quantity - (this.receivedQuantity || 0)
    },
  },
  unit: String,
  notes: String,
})

const materialReceiptSchema = new mongoose.Schema<IMaterialReceipt>(
  {
    purchaseOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PurchaseOrder',
      required: true,
    },
    grnNumber: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'Partial', 'Completed'],
      required: true,
      default: 'Pending',
    },
    expectedDate: {
      type: Date,
      required: true,
    },
    actualDeliveryDate: {
      type: Date,
    },
    items: [materialReceiptItemSchema],
    materialDispatch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MaterialDispatch',
    },
    qualityCheck: {
      passed: Boolean,
      comments: String,
      checkedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      checkedAt: Date,
    },
    documents: [{
      name: {
        type: String,
        required: true,
      },
      url: {
        type: String,
        required: true,
      },
      uploadedAt: {
        type: Date,
        default: Date.now,
      },
    }],
    notes: String,
  },
  {
    timestamps: true,
    collection: 'receipts', // Explicitly set collection name
  }
)

// Update status based on items' received quantities
materialReceiptSchema.pre('save', function(next) {
  if (!this.items || this.items.length === 0) {
    this.status = 'Pending'
    return next()
  }

  const totalQuantity = this.items.reduce((sum, item) => sum + item.quantity, 0)
  const totalReceived = this.items.reduce((sum, item) => sum + (item.receivedQuantity || 0), 0)

  if (totalReceived === 0) {
    this.status = 'Pending'
  } else if (totalReceived < totalQuantity) {
    this.status = 'Partial'
  } else {
    this.status = 'Completed'
  }
  next()
})

// Calculate pendingQuantity before saving
materialReceiptSchema.pre('save', function(next) {
  if (this.items) {
    this.items.forEach(item => {
      item.pendingQuantity = item.quantity - (item.receivedQuantity || 0)
    })
  }
  next()
})

export const MaterialReceipt = mongoose.models.MaterialReceipt ||
  mongoose.model<IMaterialReceipt>('MaterialReceipt', materialReceiptSchema)