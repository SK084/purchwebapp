import mongoose, { Schema, Document } from 'mongoose'

export interface IMaterialType extends Document {
  category: string
  items: string[]
}

const materialTypeSchema = new Schema<IMaterialType>(
  {
    category: {
      type: String,
      required: [true, 'Category name is required'],
      unique: true,
      trim: true
    },
    items: [{
      type: String,
      required: true,
      trim: true
    }]
  },
  {
    timestamps: true
  }
)

// Create indexes for better query performance
materialTypeSchema.index({ category: 1 })

const MaterialType = mongoose.models.MaterialType || mongoose.model<IMaterialType>('MaterialType', materialTypeSchema)

export default MaterialType 