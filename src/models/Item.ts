import mongoose, { Schema, Document, Model } from 'mongoose'

export interface IItem extends Document {
  itemName: string
  itemUnit: string
  createdAt: Date
  updatedAt: Date
}

const itemSchema = new Schema<IItem>(
  {
    itemName: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      unique: true
    },
    itemUnit: {
      type: String,
      required: [true, 'Item unit is required'],
      trim: true
    }
  },
  {
    timestamps: true
  }
)

const Item = mongoose.models.Item as Model<IItem> || mongoose.model<IItem>('Item', itemSchema)

export { Item }
export default Item 