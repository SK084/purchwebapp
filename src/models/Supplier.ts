import mongoose, { Schema, Document, Model } from 'mongoose'

export interface IContactPerson {
  name: string
  email?: string
  phone?: string
  designation?: string
}

export interface IBankDetails {
  accountName?: string
  accountNumber?: string
  bankName?: string
  branchName?: string
  ifscCode?: string
}

export interface ISupplier extends Document {
  name?: string
  address?: string
  city?: string
  state?: string
  country?: string
  vendorName: string
  vendorType?: 'Manufacturer' | 'Distributor' | 'Wholesaler' | 'Retailer' | 'Service Provider'
  contactPersons: IContactPerson[]
  status?: 'active' | 'inactive'
  createdAt: Date
  updatedAt: Date
  fullAddress?: string
  bankDetails?: IBankDetails
  typeOfMaterialSupply?: string[]
  authorizedBrands?: string[]
  terms?: {
    gst?: string;
    incoterms?: string;
    packagingAndForwarding?: string;
    delivery?: string;
    payment?: string;
  };
}

const contactPersonSchema = new Schema<IContactPerson>({
  name: {
    type: String,
    required: [true, 'Contact person name is required'],
    trim: true
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address']
  },
  phone: {
    type: String,
    trim: true
  },
  designation: {
    type: String,
    trim: true
  }
}, { _id: false })

const bankDetailsSchema = new Schema<IBankDetails>({
  accountName: {
    type: String,
    trim: true
  },
  accountNumber: {
    type: String,
    trim: true
  },
  bankName: {
    type: String,
    trim: true
  },
  branchName: {
    type: String,
    trim: true
  },
  ifscCode: {
    type: String,
    trim: true,
    uppercase: true
  }
}, { _id: false })

const supplierSchema = new Schema<ISupplier>(
  {
    name: {
      type: String,
      trim: true,
      sparse: true
    },
    address: {
      type: String,
      trim: true
    },
    city: {
      type: String,
      trim: true
    },
    state: {
      type: String,
      trim: true
    },
    country: {
      type: String,
      trim: true
    },
    vendorName: {
      type: String,
      required: [true, 'Vendor name is required'],
      trim: true
    },
    vendorType: {
      type: String,
      enum: ['Manufacturer', 'Distributor', 'Wholesaler', 'Retailer', 'Service Provider'],
      default: 'Manufacturer'
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active'
    },
    contactPersons: [{
      type: contactPersonSchema,
      required: [true, 'At least one contact person is required']
    }],
    bankDetails: {
      type: bankDetailsSchema
    },
    typeOfMaterialSupply: [{
      type: String
    }],
    authorizedBrands: [{
      type: String
    }]
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
)

// Create indexes for better query performance
supplierSchema.index({ vendorName: 1 }, { unique: true })
supplierSchema.index({ status: 1 })
supplierSchema.index({ city: 1 })
supplierSchema.index({ state: 1 })

// Add virtual for full address
supplierSchema.virtual('fullAddress').get(function(this: ISupplier) {
  const parts = [
    this.address,
    this.city,
    this.state,
    this.country
  ].filter(Boolean)
  return parts.join(', ')
})

const Supplier = mongoose.models.Supplier as Model<ISupplier> || mongoose.model<ISupplier>('Supplier', supplierSchema)

export { Supplier }
export default Supplier
