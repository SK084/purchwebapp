import mongoose, { Document, Schema } from 'mongoose'

// Interface for a plain transporter object (what we get from API)
export interface ITransporterBase {
  _id?: mongoose.Types.ObjectId | string
  name: string
  createdAt?: Date
  updatedAt?: Date
}

// Interface for Mongoose document (what we use in the model)
export interface ITransporter extends Document {
  name: string
  createdAt: Date
  updatedAt: Date
} 

const transporterSchema = new Schema<ITransporter>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
)

export const Transporter = mongoose.models.Transporter || mongoose.model<ITransporter>('Transporter', transporterSchema) 