import mongoose, { Schema, Document } from 'mongoose'

export interface IPayment extends Document {
  _id: mongoose.Types.ObjectId;
  purchaseOrderId: mongoose.Types.ObjectId | { _id: mongoose.Types.ObjectId; poNo: string; customPoNo?: string; poDate: Date; advancePercentage: number; amountWithGst: number; };
  vendorId: mongoose.Types.ObjectId | { _id: mongoose.Types.ObjectId; name: string; vendorName?: string; };
  paymentType: 'advance' | 'partial' | 'final';
  amount: number;
  balanceAmount: number;
  status: 'pending' | 'paid';
  paymentDate: Date;
  paymentMethod: 'bank_transfer' | 'cheque' | 'cash' | 'upi';
  referenceNumber?: string;
  remarks?: string;
  proformaInvoiceId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema = new Schema<IPayment>({
  purchaseOrderId: {
    type: Schema.Types.ObjectId,
    ref: 'PurchaseOrder',
    required: true
  },
  vendorId: {
    type: Schema.Types.ObjectId,
    ref: 'Supplier',
    required: true
  },
  paymentType: {
    type: String,
    enum: ['advance', 'partial', 'final'],
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  balanceAmount: {
    type: Number,
    required: true,
    min: 0
  },
  status: {
    type: String,
    enum: ['pending', 'paid'],
    default: 'paid',
    required: true
  },
  paymentDate: {
    type: Date,
    required: true
  },
  paymentMethod: {
    type: String,
    required: true,
    enum: ['bank_transfer', 'cheque', 'cash', 'upi']
  },
  referenceNumber: {
    type: String
  },
  remarks: {
    type: String
  },
  proformaInvoiceId: {
    type: Schema.Types.ObjectId,
    ref: 'ProformaInvoice'
  }
}, {
  timestamps: true
})

// Add index for faster queries
PaymentSchema.index({ purchaseOrderId: 1, status: 1 })
PaymentSchema.index({ vendorId: 1 })
PaymentSchema.index({ proformaInvoiceId: 1 })

// Add validation for payment amount based on payment type
PaymentSchema.pre('save', async function(next) {
  try {
    const purchaseOrder = await mongoose.model('PurchaseOrder').findById(this.purchaseOrderId)
    if (!purchaseOrder) {
      throw new Error('Purchase order not found')
    }

    // Calculate total base amount and advance amount
    const totalBaseAmount = purchaseOrder.materials?.reduce((sum: number, m: { quantity: number; baseAmount: number }) => {
      const quantity = Number(m.quantity) || 0;
      const baseAmount = Number(m.baseAmount) || 0;
      return sum + (quantity * baseAmount);
    }, 0) || 0;
    const advancePercentage = Number(purchaseOrder.advancePercentage) || 0;
    const advanceAmount = Math.round((totalBaseAmount * advancePercentage) / 100);

    // Calculate total paid amount excluding current payment if it's an update
    const existingPayments = await mongoose.model('Payment')
      .find({
        purchaseOrderId: this.purchaseOrderId,
        status: 'paid',
        _id: { $ne: this._id }
      })
    const totalPaid = existingPayments.reduce((sum, p) => sum + (p.amount || 0), 0)

    // Log the values for debugging
    console.log('Payment validation amounts:', {
      totalBaseAmount,
      advancePercentage,
      advanceAmount,
      paymentAmount: this.amount,
      totalPaid,
      purchaseOrderAmount: purchaseOrder.amountWithGst
    })

    // Validate based on payment type
    if (this.paymentType === 'advance') {
      // For advance payments, check if the amount exceeds the calculated advance amount
      if (this.amount > advanceAmount) {
        console.error('Advance payment validation failed:', {
          amount: this.amount,
          advanceAmount,
          totalBaseAmount,
          advancePercentage
        })
        throw new Error('Advance payment amount exceeds allowed limit')
      }
    } else {
      // For other payment types, check if the amount exceeds the remaining balance
      const remainingAmount = purchaseOrder.amountWithGst - totalPaid
      if (this.amount > remainingAmount) {
        console.error('Payment amount validation failed:', {
          amount: this.amount,
          remainingAmount,
          totalPaid,
          purchaseOrderAmount: purchaseOrder.amountWithGst
        })
        throw new Error('Payment amount exceeds remaining balance')
      }
    }

    next()
  } catch (error) {
    next(error as Error)
  }
})

export const Payment = mongoose.models.Payment || mongoose.model<IPayment>('Payment', PaymentSchema) 