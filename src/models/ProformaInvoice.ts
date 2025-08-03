import mongoose, { Schema, Document } from 'mongoose'

export interface IProformaInvoice extends Document {
  purchaseOrder: mongoose.Types.ObjectId
  invoiceNumber: string
  invoiceNo?: string // Add invoiceNo field for frontend compatibility
  cpiNumber: string
  invoiceDate: Date
  amount: number
  receivedDate: Date
  dueDate: Date
  status: 'pending' | 'partial' | 'paid'
  remarks?: string
  documentPath?: string
  createdAt: Date
  updatedAt: Date
}

const proformaInvoiceSchema = new Schema<IProformaInvoice>({
  purchaseOrder: {
    type: Schema.Types.ObjectId,
    ref: 'PurchaseOrder',
    required: [true, 'Purchase order is required'],
  },
  invoiceNumber: {
    type: String,
    required: [true, 'Invoice number is required'],
    trim: true,
    minlength: [1, 'Invoice number cannot be empty'],
    default: function() {
      return `IPI-DEFAULT-${Date.now()}`;
    }
  },
  invoiceNo: {
    type: String,
    trim: true,
    default: function() {
      // Default to the same value as invoiceNumber if not provided
      return this.invoiceNumber || `IPI-DEFAULT-${Date.now()}`;
    }
  },
  cpiNumber: {
    type: String,
    required: [true, 'Vendor CPI number is required'],
    trim: true,
    minlength: [1, 'Vendor CPI number cannot be empty'],
    default: function() {
      return `CPI-DEFAULT-${Date.now()}`;
    }
  },
  invoiceDate: {
    type: Date,
    required: [true, 'Invoice date is required'],
    default: Date.now
  },
  amount: {
    type: Number,
    required: [true, 'Amount is required'],
    min: [0, 'Amount must be greater than 0'],
    default: 0
  },
  receivedDate: {
    type: Date,
    required: [true, 'Received date is required'],
    default: Date.now
  },
  dueDate: {
    type: Date,
    required: [true, 'Due date is required'],
    default: function() {
      const date = new Date();
      date.setDate(date.getDate() + 30); // Default to 30 days from now
      return date;
    }
  },
  status: {
    type: String,
    enum: ['pending', 'partial', 'paid'],
    default: 'pending',
  },
  documentPath: {
    type: String,
    trim: true,
  },
  remarks: {
    type: String,
    trim: true,
  },
}, {
  timestamps: true,
})

// Define non-unique indexes for performance
proformaInvoiceSchema.index({ purchaseOrder: 1 })
proformaInvoiceSchema.index({ invoiceNumber: 1 }, { unique: false }) // Explicitly set to non-unique
proformaInvoiceSchema.index({ invoiceNo: 1 }, { unique: false }) // Add index for invoiceNo
proformaInvoiceSchema.index({ cpiNumber: 1 }, { unique: false }) // Add index for cpiNumber
proformaInvoiceSchema.index({ status: 1 })
proformaInvoiceSchema.index({ dueDate: 1 })
proformaInvoiceSchema.index({ invoiceDate: 1 }) // Add index for invoice date

// Pre-save hook to ensure both invoiceNumber and invoiceNo are consistent
proformaInvoiceSchema.pre('save', function(next) {
  // If invoiceNumber exists but invoiceNo doesn't, copy the value
  if (this.invoiceNumber && (!this.invoiceNo || this.invoiceNo === '')) {
    this.invoiceNo = this.invoiceNumber;
  }
  
  // If invoiceNo exists but invoiceNumber doesn't, copy the value
  if (this.invoiceNo && (!this.invoiceNumber || this.invoiceNumber === '')) {
    this.invoiceNumber = this.invoiceNo;
  }
  
  // Ensure we have at least one value
  if (!this.invoiceNumber || this.invoiceNumber === '') {
    const defaultInvoice = `IPI-SAVE-${Date.now()}`;
    this.invoiceNumber = defaultInvoice;
    this.invoiceNo = defaultInvoice;
  }
  
  next();
});

// Create and export the model
export const ProformaInvoice = mongoose.models.ProformaInvoice || mongoose.model<IProformaInvoice>('ProformaInvoice', proformaInvoiceSchema) 