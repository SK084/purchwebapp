export interface ISupplier {
  _id: string
  vendorName?: string
  name: string
  address: string
  city?: string
  state?: string
  country?: string
  gstin?: string
  email?: string
  phone?: string
  status: string
}

export interface PurchaseOrder {
  _id: string
  poNo: string
  customPoNo?: string
  poDate: string
  vendor: {
    _id: string
    name?: string
    vendorName?: string
  }
  materials: {
    name: string
    description: string
    quantity: number
    unit: string
    baseAmount: number
    gstPercentage: number
    totalAmount: number
  }[]
  amountWithGst: number
  advanceAmount: number
  advancePercentage: number
  advancePaid?: number
  advancePending?: number
  totalBaseAmount?: number
  totalPaid?: number
  proformaInvoiceAmount?: number
  status: string
  materialDispatchStatus?: 'pending' | 'partial' | 'complete'
}

export interface ProformaInvoice {
  _id: string
  invoiceNumber: string
  amount: number
  purchaseOrderId: string
  status: 'pending' | 'partial' | 'paid'
}

export interface Payment {
  _id: string
  purchaseOrderId: {
    _id: string
    poNo: string
    customPoNo?: string
  }
  vendorId: {
    _id: string
    name: string
  }
  paymentType: 'advance' | 'partial' | 'final'
  amount: number
  balanceAmount: number
  paymentDate: string
  status: 'pending' | 'partial' | 'paid'
  paymentMethod?: string
  referenceNumber?: string
  remarks?: string
}

export type PaymentStatus = 'pending' | 'partial' | 'paid'
export type PaymentType = 'advance' | 'partial' | 'final'
export type MaterialDispatchStatus = 'pending' | 'partial' | 'complete'

export interface FormData {
  amount: number
  paymentDate: string
  paymentMethod: 'bank_transfer' | 'cheque' | 'cash' | 'upi'
  referenceNumber?: string
  remarks?: string
} 