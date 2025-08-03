import mongoose, { Schema, Document } from 'mongoose'

// Interface for Invoice items
export interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

// Interface for Invoice document
export interface IInvoice extends Document {
  _id: mongoose.Types.ObjectId;
  invoiceNumber: string;
  issueDate: Date;
  dueDate: Date;
  clientName: string;
  clientEmail: string;
  clientAddress: string;
  items: InvoiceItem[];
  subtotal: number;
  tax: number;
  total: number;
  totalAmount: number;  // Total amount to be paid
  paidAmount: number;   // Amount already paid
  status: 'draft' | 'sent' | 'paid' | 'partially_paid' | 'overdue';
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const InvoiceSchema = new Schema<IInvoice>({
  invoiceNumber: {
    type: String,
    required: [true, 'Invoice number is required'],
    unique: true,
  },
  issueDate: {
    type: Date,
    required: [true, 'Issue date is required'],
    default: Date.now,
  },
  dueDate: {
    type: Date,
    required: [true, 'Due date is required'],
  },
  clientName: {
    type: String,
    required: [true, 'Client name is required'],
    trim: true,
  },
  clientEmail: {
    type: String,
    required: [true, 'Client email is required'],
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
  },
  clientAddress: {
    type: String,
    required: [true, 'Client address is required'],
    trim: true,
  },
  items: [{
    description: {
      type: String,
      required: [true, 'Item description is required'],
      trim: true,
    },
    quantity: {
      type: Number,
      required: [true, 'Item quantity is required'],
      min: [0, 'Quantity cannot be negative'],
    },
    unitPrice: {
      type: Number,
      required: [true, 'Unit price is required'],
      min: [0, 'Unit price cannot be negative'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0, 'Amount cannot be negative'],
    },
  }],
  subtotal: {
    type: Number,
    required: [true, 'Subtotal is required'],
    min: [0, 'Subtotal cannot be negative'],
  },
  tax: {
    type: Number,
    required: [true, 'Tax is required'],
    min: [0, 'Tax cannot be negative'],
  },
  total: {
    type: Number,
    required: [true, 'Total is required'],
    min: [0, 'Total cannot be negative'],
  },
  totalAmount: {
    type: Number,
    required: [true, 'Total amount is required'],
    min: [0, 'Total amount cannot be negative'],
  },
  paidAmount: {
    type: Number,
    required: true,
    default: 0,
    min: [0, 'Paid amount cannot be negative'],
  },
  status: {
    type: String,
    required: [true, 'Status is required'],
    enum: ['draft', 'sent', 'paid', 'partially_paid', 'overdue'],
    default: 'draft',
  },
  notes: {
    type: String,
    trim: true,
  },
}, {
  timestamps: true,
});

// Add middleware to calculate totals before saving
InvoiceSchema.pre('save', function(next) {
  // Calculate subtotal
  this.subtotal = this.items.reduce((acc: number, item: InvoiceItem) => acc + item.amount, 0);
  
  // Calculate total with tax
  this.total = this.subtotal + this.tax;
  
  next();
});

// Add index for better query performance
InvoiceSchema.index({ invoiceNumber: 1 });

// MongoDB collection name
export const INVOICE_COLLECTION = 'invoices';

// Helper functions for Invoice operations
export class InvoiceModel {
  static calculateTotal(items: InvoiceItem[]): number {
    return items.reduce((sum, item) => {
      const amount = item.quantity * item.unitPrice;
      return sum + amount;
    }, 0);
  }

  static generateInvoiceNumber(): string {
    const timestamp = Date.now().toString();
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `INV-${timestamp}-${random}`;
  }
}

// Create and export the model
export const Invoice = mongoose.models.Invoice || mongoose.model<IInvoice>('Invoice', InvoiceSchema);