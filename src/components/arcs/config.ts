import { materialCategories } from '@/data/materialTypes'
import { brandCategories } from '@/data/brandTypes'

export const materialTypes = materialCategories.flatMap(category => category.items)
export const brands = brandCategories.flatMap(category => category.items)

export const defaultSupplier = {
  tempId: '',
  name: '',
  vendorName: '',
  typeOfMaterialSupply: [] as string[],
  authorizedBrands: [] as string[],
  items: [],
  address: '',
  city: '',
  state: '',
  country: ''
}

export const defaultItem = {
  tempId: '',
  name: '',
  make: '',
  brand: '',
  unit: '',
  rate: 0,
  discount: 0,
  quantity: 1,
  description: ''
}
