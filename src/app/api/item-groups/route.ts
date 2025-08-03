import { NextRequest, NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/mongodb'
import ItemGroup from '@/models/ItemGroup'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const query = searchParams.get('query')
    
    await connectToDatabase()
    
    let itemGroups
    if (query) {
      itemGroups = await ItemGroup.find({
        name: { $regex: query, $options: 'i' }
      })
      .populate('suppliers')
      .sort({ name: 1 })
    } else {
      itemGroups = await ItemGroup.find()
        .populate('suppliers')
        .sort({ name: 1 })
    }
    
    return NextResponse.json(itemGroups)
  } catch (error) {
    console.error('Error fetching item groups:', error)
    return NextResponse.json(
      { error: 'Failed to fetch item groups' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    if (!body.name || typeof body.name !== 'string') {
      return NextResponse.json(
        { error: 'Item group name is required and must be a string' },
        { status: 400 }
      )
    }

    console.log('Connecting to database...')
    await connectToDatabase()
    console.log('Database connected.')
    
    // Check if an item group with this name already exists
    const existingGroup = await ItemGroup.findOne({ name: body.name })
    if (existingGroup) {
      return NextResponse.json(
        { error: 'An item group with this name already exists' },
        { status: 409 }
      )
    }
    
    const itemGroup = await ItemGroup.create(body)
    return NextResponse.json(itemGroup, { status: 201 })
  } catch (error) {
    console.error('Error creating item group:', error)
    const errorMessage = error instanceof Error ? error.message : 'Failed to create item group'
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...updateData } = body
    
    await connectToDatabase()
    
    const itemGroup = await ItemGroup.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    ).populate('suppliers')
    
    if (!itemGroup) {
      return NextResponse.json(
        { error: 'Item group not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json(itemGroup)
  } catch (error) {
    console.error('Error updating item group:', error)
    return NextResponse.json(
      { error: 'Failed to update item group' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get('id')
    if (!id) {
      return NextResponse.json(
        { error: 'Item group ID is required' },
        { status: 400 }
      )
    }
    
    await connectToDatabase()
    
    const itemGroup = await ItemGroup.findByIdAndDelete(id)
    if (!itemGroup) {
      return NextResponse.json(
        { error: 'Item group not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({ message: 'Item group deleted successfully' })
  } catch (error) {
    console.error('Error deleting item group:', error)
    return NextResponse.json(
      { error: 'Failed to delete item group' },
      { status: 500 }
    )
  }
}
