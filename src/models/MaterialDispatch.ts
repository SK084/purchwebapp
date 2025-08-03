import mongoose, { Document } from 'mongoose'
import { IPurchaseOrder } from '../types/purchase-order'

export interface IMaterialDispatch extends Document {
  _id: mongoose.Types.ObjectId
  purchaseOrder: mongoose.Types.ObjectId | IPurchaseOrder
  transporterName?: string
  docketNo?: string
  dispatchDate: Date
  vehicleNo?: string
  driverName?: string
  driverContact?: string
  remarks?: string
  docketDocumentUrl?: string
  docketDocumentFilename?: string
  receiptStatus: string
  createdBy: mongoose.Types.ObjectId
  createdAt: Date
  updatedAt: Date
}

const materialDispatchSchema = new mongoose.Schema({
  purchaseOrder: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PurchaseOrder',
    required: true
  },
  transporterName: {
    type: String,
    trim: true,
    required: false
  },
  // docketNo is intentionally not unique to allow duplicate values
  docketNo: {
    type: String,
    trim: true,
    required: false,
    index: false // Explicitly disable indexing
  },
  dispatchDate: {
    type: Date,
    required: true
  },
  vehicleNo: {
    type: String,
    trim: true,
    required: false
  },
  driverName: {
    type: String,
    trim: true,
    required: false
  },
  driverContact: {
    type: String,
    trim: true,
    required: false
  },
  remarks: {
    type: String,
    trim: true,
    default: ''
  },
  docketDocumentUrl: {
    type: String,
    trim: true
  },
  docketDocumentFilename: {
    type: String,
    trim: true
  },
  receiptStatus: {
    type: String,
    enum: ['pending', 'received', null],
    default: null
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
})

// Add pre-save hook to update PO status when receipt status changes
materialDispatchSchema.pre('save', async function(next) {
  if (this.isModified('receiptStatus') && this.receiptStatus === 'received') {
    const PurchaseOrder = mongoose.model('PurchaseOrder')
    const MaterialDispatch = mongoose.model('MaterialDispatch')
    try {
      const poId = this.purchaseOrder
      const allDispatchesForPo = await MaterialDispatch.find({ purchaseOrder: poId })
      const receivedDispatches = allDispatchesForPo.filter(d => d.receiptStatus === 'received')

      // Check if all dispatches for this PO are now received
      if (receivedDispatches.length === allDispatchesForPo.length) {
        await PurchaseOrder.findByIdAndUpdate(
          poId,
          { status: 'Completed' }
        )
      } else {
        // If not all, but at least one is received, set to In Progress
        await PurchaseOrder.findByIdAndUpdate(
          poId,
          { status: 'In Progress' }
        )
      }
    } catch (error) {
      console.error('Error updating PO status:', error)
    }
  }
  next()
})

// Add indexes - explicitly NOT including docketNo
materialDispatchSchema.index({ purchaseOrder: 1 })
materialDispatchSchema.index({ dispatchDate: -1 })

// Drop any existing unique index on docketNo if it exists
if (mongoose.connection.readyState === 1) { // Only if connected
  const collection = mongoose.connection.db?.collection('materialdispatches')
  collection?.dropIndex('docketNo_1')
    .catch((err: { code?: number }) => {
      // Ignore error if index doesn't exist
      if (err.code !== 27) {
        console.error('Error dropping docketNo index:', err)
      }
    })
}

export const MaterialDispatch = mongoose.models.MaterialDispatch || 
  mongoose.model<IMaterialDispatch>('MaterialDispatch', materialDispatchSchema) 