import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { MaterialGroup } from '@/models/MaterialGroup'

export async function GET(request: Request) {
  try {
    console.log('GET /api/material-groups: Starting request')

    // Check authentication
    const session = await getServerSession(authOptions)
    console.log('Session:', session ? 'Authenticated' : 'Not authenticated')

    if (!session) {
      console.log('GET /api/material-groups: Unauthorized request')
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.log('GET /api/material-groups: Connecting to database')
    const mongoose = await dbConnect()
    console.log('GET /api/material-groups: Database connection state:', mongoose.connection.readyState)
    console.log('GET /api/material-groups: Connected to database at:', mongoose.connection.host)

    // Get all material groups
    console.log('GET /api/material-groups: Fetching material groups')
    const materialGroups = await MaterialGroup.find({})
      .sort({ name: 1 })
      .lean()
      .exec()

    console.log('GET /api/material-groups: Found', materialGroups.length, 'material groups')
    console.log('Material groups:', JSON.stringify(materialGroups, null, 2))

    return NextResponse.json(materialGroups)
  } catch (error) {
    console.error('Error in GET /api/material-groups:', error)
    const errorDetails = error instanceof Error ? {
      message: error.message,
      stack: error.stack,
      name: error.name
    } : 'Unknown error'
    console.error('Detailed error:', errorDetails)
    
    return NextResponse.json(
      { error: 'Failed to fetch material groups', details: errorDetails },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()

    const body = await request.json()

    // Validate request body
    if (!body.name?.trim()) {
      return NextResponse.json(
        { error: 'Name is required' },
        { status: 400 }
      )
    }

    if (!body.category?.trim()) {
      return NextResponse.json(
        { error: 'Category is required' },
        { status: 400 }
      )
    }

    // Create new material group
    const materialGroup = await MaterialGroup.create({
      name: body.name.trim(),
      category: body.category.trim()
    })

    return NextResponse.json(materialGroup, { status: 201 })
  } catch (error: any) {
    console.error('Error creating material group:', error)

    // Handle duplicate key error
    if (error.code === 11000) {
      return NextResponse.json(
        { error: 'A material group with this name already exists in this category' },
        { status: 409 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to create material group' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...updateData } = body
    
    await dbConnect()
    
    const materialGroup = await MaterialGroup.findByIdAndUpdate(
      id,
      updateData,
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
    console.error('Error updating material group:', error)
    return NextResponse.json(
      { error: 'Failed to update material group' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get('id')
    if (!id) {
      return NextResponse.json(
        { error: 'Material group ID is required' },
        { status: 400 }
      )
    }
    
    await dbConnect()
    
    const materialGroup = await MaterialGroup.findByIdAndDelete(id)
    if (!materialGroup) {
      return NextResponse.json(
        { error: 'Material group not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({ message: 'Material group deleted successfully' })
  } catch (error) {
    console.error('Error deleting material group:', error)
    return NextResponse.json(
      { error: 'Failed to delete material group' },
      { status: 500 }
    )
  }
} 