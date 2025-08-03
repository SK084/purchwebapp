import { IItem } from '@/models/Item'

export interface ItemGroupFormState {
  tempId: string
  _id?: string
  name: string
  suppliers: SupplierFormState[]
  isExpanded?: boolean
}

export interface SupplierFormState {
  tempId: string
  _id?: string
  name: string
  vendorName: string
  items: ItemFormState[]
  address?: string
  city?: string
  state?: string
  country?: string
  typeOfMaterialSupply: string[]
  authorizedBrands: string[]
  isExpanded?: boolean
}

export interface ItemFormState {
  tempId: string
  _id?: string
  name: string
  make?: string
  brand?: string
  unit?: string
  rate?: number
  discount?: number
  quantity?: number
  description?: string
}

export interface Document {
  id?: string
  fileName: string
  fileType: string
  fileUrl?: string
}

export interface Arc {
  _id?: string
  itemGroups: ItemGroupFormState[]
  arcDate: string
  season: string
  documents?: string[]
  createdAt?: Date
  updatedAt?: Date
}

export interface ArcFormData {
  itemGroups: ItemGroupFormState[]
  arcDate: string
  season: string
  documents: File[]
}