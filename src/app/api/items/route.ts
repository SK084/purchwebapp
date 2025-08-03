import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { Item } from '@/models/Item'
import mongoose from 'mongoose'

export async function GET(request: Request) {
  try {
    await dbConnect()

    const { searchParams } = new URL(request.url)
    const query = searchParams.get('query')
    const filter: any = {}

    if (query) {
      filter.itemName = { $regex: query, $options: 'i' }
    }

    const items = await Item.find(filter)
      .select('itemName itemUnit')
      .sort({ itemName: 1 })
      .lean()
      .exec()

    return NextResponse.json(items)
  } catch (error: any) {
    console.error('Error in GET /api/items:', error)
    return NextResponse.json(
      { error: 'Failed to fetch items' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    await dbConnect()
    
    const body = await request.json()

    if (!body.itemName?.trim() || !body.itemUnit?.trim()) {
      return NextResponse.json(
        { error: 'Item name and unit are required' },
        { status: 400 }
      )
    }

    const itemData = {
      itemName: body.itemName.trim(),
      itemUnit: body.itemUnit.trim()
    }

    try {
      const newItem = await Item.create(itemData)
      return NextResponse.json(newItem, { status: 201 })
    } catch (error) {
      if (error instanceof mongoose.Error.ValidationError) {
        return NextResponse.json(
          { error: 'Validation error', details: Object.values(error.errors).map(err => err.message) },
          { status: 400 }
        )
      }
      
      if (error instanceof Error && 'code' in error && error.code === 11000) {
        return NextResponse.json(
          { error: 'An item with this name already exists' },
          { status: 409 }
        )
      }
      
      throw error
    }
  } catch (error: any) {
    console.error('Error in POST /api/items:', error)
    return NextResponse.json(
      { error: 'Failed to create item' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { id, ...updateData } = body

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { error: 'Invalid item ID' },
        { status: 400 }
      )
    }

    await dbConnect()

    const item = await Item.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    )

    if (!item) {
      return NextResponse.json(
        { error: 'Item not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(item)
  } catch (error: any) {
    console.error('Error in PUT /api/items:', error)
    return NextResponse.json(
      { error: 'Failed to update item' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const id = request.nextUrl.searchParams.get('id')
    if (!id || !mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { error: 'Invalid item ID' },
        { status: 400 }
      )
    }

    await dbConnect()

    const item = await Item.findByIdAndDelete(id)
    if (!item) {
      return NextResponse.json(
        { error: 'Item not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ message: 'Item deleted successfully' })
  } catch (error: any) {
    console.error('Error in DELETE /api/items:', error)
    return NextResponse.json(
      { error: 'Failed to delete item' },
      { status: 500 }
    )
  }
} 