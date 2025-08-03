import { Types } from 'mongoose'

export interface ISupplier {
  _id?: Types.ObjectId
  vendorName: string
  vendorCode: string
  vendorType: string
  contactPerson: string
  email: string
  phone: string
  address: string
  city: string
  state: string
  country: string
  pincode: string
  gstin: string
  createdAt: Date
  updatedAt: Date
  typeOfMaterialSupply?: string[]
  authorizedBrands?: string[]
}
