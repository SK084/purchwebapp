import { NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/db'
import { MaterialGroup } from '@/models/MaterialGroup'

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params
    const body = await request.json()
    const { name } = body

    if (!name) {
      return NextResponse.json(
        { error: 'Name is required' },
        { status: 400 }
      )
    }

    await connectToDatabase()

    // Check for existing group with same name (excluding current group)
    const existing = await MaterialGroup.findOne({
      _id: { $ne: id },
      name: { $regex: new RegExp(`^${name}$`, 'i') }
    })
    if (existing) {
      return NextResponse.json(
        { error: 'A material group with this name already exists' },
        { status: 409 }
      )
    }

    const materialGroup = await MaterialGroup.findByIdAndUpdate(
      id,
      { name },
      { new: true }
    )

    if (!materialGroup) {
      return NextResponse.json(
        { error: 'Material group not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(materialGroup)
  } catch (error) {
    console.error('Error in PUT /api/material-groups/[id]:', error)
    return NextResponse.json(
      { error: 'Failed to update material group' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params
    await connectToDatabase()

    const materialGroup = await MaterialGroup.findByIdAndDelete(id)

    if (!materialGroup) {
      return NextResponse.json(
        { error: 'Material group not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ message: 'Material group deleted successfully' })
  } catch (error) {
    console.error('Error in DELETE /api/material-groups/[id]:', error)
    return NextResponse.json(
      { error: 'Failed to delete material group' },
      { status: 500 }
    )
  }
} 