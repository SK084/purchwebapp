import { NextResponse } from 'next/server'
import dbConnect from '@/lib/dbConnect'
import Item from '@/models/Item'

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await dbConnect()
    
    const body = await request.json()
    
    // First get the current item
    const currentItem = await Item.findById(params.id)
    if (!currentItem) {
      return NextResponse.json(
        { error: 'Item not found' },
        { status: 404 }
      )
    }

    // Only check for duplicates if the name is being changed
    if (body.itemName && body.itemName !== currentItem.itemName) {
      const existingItem = await Item.findOne({
        _id: { $ne: params.id },
        itemName: body.itemName
      })
      
      if (existingItem) {
        return NextResponse.json(
          { error: 'An item with this name already exists' },
          { status: 409 }
        )
      }
    }
    
    const updatedItem = await Item.findByIdAndUpdate(
      params.id,
      body,
      { new: true, runValidators: true }
    )
    
    return NextResponse.json(updatedItem)
  } catch (error) {
    console.error('Error in PUT /api/items/[id]:', error)
    return NextResponse.json(
      { error: 'Failed to update item' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await dbConnect()
    
    const item = await Item.findByIdAndDelete(params.id)
    
    if (!item) {
      return NextResponse.json(
        { error: 'Item not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({ message: 'Item deleted successfully' })
  } catch (error) {
    console.error('Error in DELETE /api/items/[id]:', error)
    return NextResponse.json(
      { error: 'Failed to delete item' },
      { status: 500 }
    )
  }
} 