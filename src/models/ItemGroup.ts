import mongoose from 'mongoose'

export interface IItemGroup {
  _id?: string
  name: string
  suppliers: mongoose.Types.ObjectId[]
  createdAt: Date
  updatedAt: Date
}

const itemGroupSchema = new mongoose.Schema<IItemGroup>(
  {
    name: {
      type: String,
      required: [true, 'Item group name is required'],
      unique: true,
      trim: true
    },
    suppliers: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier'
    }]
  },
  {
    timestamps: true
  }
)

// Check if the model exists before creating a new one
const ItemGroup = mongoose.models.ItemGroup || mongoose.model<IItemGroup>('ItemGroup', itemGroupSchema)

export default ItemGroup 