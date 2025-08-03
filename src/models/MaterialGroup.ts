import mongoose from 'mongoose'

export interface IMaterialGroup {
  _id?: string
  name: string
  category: string
  createdAt?: Date
  updatedAt?: Date
}

const materialGroupSchema = new mongoose.Schema<IMaterialGroup>(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true
    }
  },
  {
    timestamps: true,
    collection: 'materialgroups'
  }
)

// Create compound index for unique names within categories
materialGroupSchema.index({ name: 1, category: 1 }, { unique: true })

export const MaterialGroup = mongoose.models.MaterialGroup || mongoose.model<IMaterialGroup>('MaterialGroup', materialGroupSchema) 