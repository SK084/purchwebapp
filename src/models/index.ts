import mongoose from 'mongoose'
import Supplier from './Supplier'
import { PurchaseOrder } from './PurchaseOrder'
import { User } from './User'
import { Payment } from './Payment'

// Export all models
export { Supplier, PurchaseOrder, User, Payment }

// Export mongoose for convenience
export { default as mongoose } from 'mongoose'
