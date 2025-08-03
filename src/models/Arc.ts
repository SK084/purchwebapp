import mongoose from 'mongoose'
import { CallbackError } from 'mongoose'
import { ItemGroupFormState } from '@/types/arc'

interface ItemDetails {
  materialName: string
  brandName?: string
  uom: string
  quantity: number
  unitPrice: number
  discountPercentage: number
}

interface SupplierDetails {
  supplierName: string
  items: ItemDetails[]
  contactPerson?: string | null
  phone?: string | null
  city?: string | null
  terms?: {
    gst?: string
    incoterms?: string
    packagingAndForwarding?: string
    delivery?: string
    payment?: string
  }
}

export interface IARC {
  _id?: string
  itemGroups: ItemGroupFormState[]
  arcDate: string
  season: string
  documents?: string[]
  createdAt: Date
  updatedAt: Date
  serialNo?: number
  materialGroup: string
  suppliers: SupplierDetails[]
  validFrom: Date
  validTo: Date
  attachmentUrl?: string
  attachmentName?: string
  status: 'active' | 'expired'
}

const itemDetailsSchema = new mongoose.Schema({
  materialName: {
    type: String,
    required: true,
  },
  brandName: {
    type: String,
    required: false,
    default: '',
  },
  uom: {
    type: String,
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
  },
  unitPrice: {
    type: Number,
    required: true,
  },
  discountPercentage: {
    type: Number,
    required: true,
    default: 0,
  },
}, { strict: false })

const supplierDetailsSchema = new mongoose.Schema({
  supplier: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Supplier',
    required: false
  },
  supplierName: {
    type: String,
    required: true,
  },
  items: {
    type: [itemDetailsSchema],
    required: true,
  },
  contactPerson: {
    type: String,
  },
  phone: {
    type: String,
  },
  city: {
    type: String,
  },
  terms: {
    gst: {
      type: String,
      default: '',
    },
    incoterms: {
      type: String,
      default: '',
    },
    packagingAndForwarding: {
      type: String,
      default: '',
    },
    delivery: {
      type: String,
      default: '',
    },
    payment: {
      type: String,
      default: '',
    },
  },
}, {
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
  strict: false
})

// Add virtual for supplier details with better error handling
supplierDetailsSchema.virtual('supplierInfo', {
  ref: 'Supplier',
  localField: 'supplier',
  foreignField: '_id',
  justOne: true
})

// Add a pre-find middleware to handle supplier population errors
supplierDetailsSchema.pre('find', function(next) {
  this.populate({
    path: 'supplier',
    select: 'name vendorName city contactPersons',
    options: { lean: true }
  })
  next()
})

const arcSchema = new mongoose.Schema(
  {
    serialNo: {
      type: Number,
      unique: true,
    },
    materialGroup: {
      type: String,
      required: true,
    },
    itemGroups: [{
      _id: String,
      tempId: String,
      name: String,
      suppliers: [{
        _id: String,
        tempId: String,
        name: String,
        vendorName: String,
        items: [{
          _id: String,
          tempId: String,
          name: String,
          make: String,
          brand: String,
          unit: String,
          rate: Number,
          discount: Number,
          quantity: Number,
          description: String,
        }],
        address: String,
        city: String,
        state: String,
        country: String,
        typeOfMaterialSupply: [String],
        authorizedBrands: [String],
        isExpanded: Boolean,
      }],
      isExpanded: Boolean,
    }],
    arcDate: String,
    season: String,
    documents: [String],
    suppliers: {
      type: [supplierDetailsSchema],
      required: true,
    },
    validFrom: {
      type: Date,
      required: true,
    },
    validTo: {
      type: Date,
      required: true,
    },
    attachmentUrl: {
      type: String,
    },
    attachmentName: {
      type: String,
    },
    status: {
      type: String,
      enum: ['active', 'expired'],
      default: 'active',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
)

// Add a pre-save hook to generate serialNo
arcSchema.pre('save', async function(next) {
  if (this.isNew && !this.serialNo) {
    try {
      console.log('Generating new serialNo for ARC...')
      const lastArc = await mongoose.model('Arc').findOne().sort({ serialNo: -1 })
      console.log('Last ARC found:', lastArc ? `serialNo: ${lastArc.serialNo}` : 'No previous ARCs')
      this.serialNo = lastArc ? (lastArc.serialNo + 1) : 1
      console.log('Generated new serialNo:', this.serialNo)
      next()
    } catch (error) {
      console.error('Error in pre-save hook:', error)
      next(error as CallbackError)
    }
  } else {
    next()
  }
})

// Add error handling middleware
arcSchema.post('save', function(error: any, doc: any, next: any) {
  if (error) {
    console.error('Error in post-save middleware:', {
      name: error.name,
      code: error.code,
      message: error.message,
      stack: error.stack
    })
  }
  
  if (error?.name === 'MongoServerError' && error?.code === 11000) {
    next(new Error('A duplicate serial number was detected. Please try again.'))
  } else {
    next(error)
  }
})

// Add middleware to log all operations
arcSchema.pre('find', function() {
  console.log('Executing find operation on Arc model')
})

arcSchema.post('find', function(docs) {
  console.log('Find operation completed. Found documents:', docs ? docs.length : 0)
})

arcSchema.pre('findOne', function() {
  console.log('Executing findOne operation on Arc model')
})

arcSchema.post('findOne', function(doc) {
  console.log('FindOne operation completed. Found document:', doc ? 'Yes' : 'No')
})

// Delete any existing model to ensure schema changes are applied
let Arc: mongoose.Model<any>;
try {
  Arc = mongoose.model('Arc')
  mongoose.deleteModel('Arc')
} catch {
  // Model doesn't exist yet
}

Arc = mongoose.model('Arc', arcSchema)

export default Arc 