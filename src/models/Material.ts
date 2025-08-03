import mongoose from 'mongoose'
import { IMaterialGroup } from './MaterialGroup'

export interface IMaterial {
  _id?: string
  name: string
  materialGroup: IMaterialGroup['_id']
  createdAt: Date
  updatedAt: Date
}

const materialSchema = new mongoose.Schema<IMaterial>(
  {
    name: {
      type: String,
      required: [true, 'Material name is required'],
      trim: true
    },
    materialGroup: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MaterialGroup',
      required: [true, 'Material group is required']
    }
  },
  {
    timestamps: true
  }
)

// Create a compound unique index on name and materialGroup
materialSchema.index({ name: 1, materialGroup: 1 }, { unique: true })

// Check if the model exists before creating a new one
const Material = mongoose.models.Material || mongoose.model<IMaterial>('Material', materialSchema)

export default Material 