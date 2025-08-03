import mongoose from 'mongoose'
import { IPurchaseOrder } from '@/types/purchase-order'

const materialSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 0
  },
  unit: {
    type: String,
    enum: ['pcs', 'kg', 'm', 'l', 'mt', 'box', 'lot'],
    required: true
  },
  baseAmount: {
    type: Number,
    required: true,
    min: 0
  },
  gstPercentage: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  totalAmount: {
    type: Number,
    required: true,
    min: 0
  }
}, { _id: false })

const notificationSettingsSchema = new mongoose.Schema({
  emailNotifications: {
    type: Boolean,
    default: true
  },
  notifyVendor: {
    type: Boolean,
    default: true
  },
  additionalEmails: {
    type: [String],
    default: undefined
  }
}, { _id: false })

const purchaseOrderSchema = new mongoose.Schema({
  poNo: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  customPoNo: {
    type: String,
    trim: true,
    default: '',
    index: false,
    required: false
  },
  poDate: {
    type: Date,
    required: true
  },
  vendor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Supplier',
    required: true
  },
  status: {
    type: String,
    enum: ['Draft', 'Pending', 'Approved', 'Rejected', 'Completed'],
    default: 'Draft'
  },
  statusHistory: [{
    status: {
      type: String,
      enum: ['Draft', 'Pending', 'Approved', 'Rejected', 'Completed'],
      required: true
    },
    changedBy: {
      type: String,
      required: true
    },
    changedAt: {
      type: Date,
      required: true,
      default: Date.now
    },
    comment: {
      type: String,
      trim: true
    }
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  deliveryDate: {
    type: Date,
    required: true
  },
  deliveryPeriod: {
    value: {
      type: Number,
      required: true
    },
    unit: {
      type: String,
      enum: ['days', 'weeks'],
      required: true
    }
  },
  division: {
    type: String,
    enum: ['sugar', 'sugar_beet', 'power'],
    required: true
  },
  priority: {
    type: String,
    enum: ['high', 'medium', 'low'],
    required: true
  },
  incoterms: {
    type: String,
    required: true,
    enum: ['FOB', 'CIF', 'EXW', 'FCA', 'CPT', 'CIP', 'DAP', 'DPU', 'DDP'],
    default: 'FOB'
  },
  qty: {
    type: Number,
    required: true
  },
  unit: {
    type: String,
    enum: ['pcs', 'kg', 'm', 'l', 'mt', 'box', 'lot'],
    required: true
  },
  amountWithGst: {
    type: Number,
    required: true
  },
  advanceAmount: {
    type: Number,
    required: false,
    default: 0
  },
  advancePercentage: {
    type: Number,
    required: false,
    default: 0
  },
  paymentTerm: {
    type: String,
    enum: [
      '100_against_pi',
      '100_against_delivery',
      '100_against_pi_15_days_pdc',
      '100_against_pi_30_days_pdc',
      '100_against_pi_45_days_pdc',
      '100_against_pi_60_days_pdc',
      'balance_against_pi',
      'balance_against_pi_10_pbg',
      'balance_against_pi_10_pdc'
    ],
    required: true
  },
  calculationType: {
    type: String,
    enum: ['basic', 'total'],
    required: true
  },
  materials: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      trim: true
    },
    quantity: {
      type: Number,
      required: true,
      min: 0
    },
    unit: {
      type: String,
      enum: ['pcs', 'kg', 'm', 'l', 'mt', 'box', 'lot'],
      required: true
    },
    baseAmount: {
      type: Number,
      required: true,
      min: 0
    },
    gstPercentage: {
      type: Number,
    required: true,
      min: 0,
      max: 100
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0
    }
  }],
  notificationSettings: {
    type: notificationSettingsSchema,
    required: false
  }
}, {
  timestamps: true
})

// Remove the duplicate index for poNo since it's already defined in the schema
purchaseOrderSchema.index({ vendor: 1 })
purchaseOrderSchema.index({ status: 1 })
purchaseOrderSchema.index({ poDate: -1 })

export const PurchaseOrder = mongoose.models.PurchaseOrder || 
  mongoose.model<IPurchaseOrder>('PurchaseOrder', purchaseOrderSchema) 