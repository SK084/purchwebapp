import { Types } from 'mongoose'
import type { ISupplier } from '@/models/Supplier'
import { IUser } from './user'

export interface IMaterial {
  name: string
  description: string
  quantity: number
  unit: string
  baseAmount: number
  gstPercentage: number
  totalAmount: number
}

export interface IDeliveryPeriod {
  value: number
  unit: string
}

export type PurchaseOrderStatus = 'Draft' | 'Pending' | 'Approved' | 'Rejected' | 'Completed'
export type PaymentStatus = 'Paid' | 'Partial' | 'Pending'

export interface IPurchaseOrder {
  _id: Types.ObjectId
  poNo: string
  customPoNo?: string
  poDate: Date
  vendor: Types.ObjectId | ISupplier
  status: PurchaseOrderStatus
  createdBy: Types.ObjectId | IUser
  createdAt: Date
  updatedAt: Date
  lastModifiedBy?: Types.ObjectId | IUser
  lastModifiedAt?: Date
  deliveryDate: Date
  deliveryPeriod: IDeliveryPeriod
  division: 'sugar' | 'sugar_beet' | 'power'
  priority: 'high' | 'medium' | 'low'
  incoterms: string
  qty: number
  unit: 'pcs' | 'kg' | 'm' | 'l' | 'mt' | 'box' | 'lot'
  amountWithGst: number
  advanceAmount?: number
  advancePercentage?: number
  paymentTerm: 
    | '100_against_pi'
    | '100_against_delivery'
    | '100_against_pi_15_days_pdc'
    | '100_against_pi_30_days_pdc'
    | '100_against_pi_45_days_pdc'
    | '100_against_pi_60_days_pdc'
    | 'balance_against_pi'
    | 'balance_against_pi_10_pbg'
    | 'balance_against_pi_10_pdc'
  calculationType: 'basic' | 'total'
  materials: IMaterial[]
  notificationSettings?: {
    emailNotifications: boolean
    notifyVendor: boolean
    additionalEmails?: string[]
  }
  paymentStatus?: PaymentStatus
  totalPaid?: number
  balanceAmount?: number
} 