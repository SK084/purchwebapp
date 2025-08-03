import { Types } from 'mongoose'
import { IPurchaseOrder } from './purchase-order'
import { IUser } from './user'
import { Document } from 'mongoose'
import mongoose from 'mongoose'

export interface PopulatedPurchaseOrder {
  _id: mongoose.Types.ObjectId
  poNo: string
  customPoNo?: string
  poDate: Date | string
  vendor: {
    _id: mongoose.Types.ObjectId
    vendorName: string
    address?: string
    city?: string
    state?: string
    country?: string
  }
  status: string
  amountWithGst: number
  materials: Array<{
    name: string
    description: string
    quantity: number
    unit: string
    baseAmount: number
    gstPercentage: number
    totalAmount: number
  }>
  division: string
  unit: string
  qty: number
}

export interface IMaterialDispatch extends Document {
  _id: mongoose.Types.ObjectId
  purchaseOrder: mongoose.Types.ObjectId | PopulatedPurchaseOrder
  transporterName?: string
  docketNo?: string
  dispatchDate: Date | string
  vehicleNo?: string
  driverName?: string
  driverContact?: string
  remarks?: string
  docketDocumentUrl?: string
  docketDocumentFilename?: string
  receiptStatus?: 'pending' | 'received' | null
  createdBy: mongoose.Types.ObjectId | IUser
  createdAt: Date
  updatedAt: Date
}

export interface IMaterialDispatchInput {
  purchaseOrder: string
  transporterName?: string
  docketNo?: string
  dispatchDate: string
  vehicleNo?: string
  driverName?: string
  driverContact?: string
  remarks?: string
  docketDocument?: File | null
} 