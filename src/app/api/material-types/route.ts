import { NextResponse } from 'next/server'
import dbConnect from '@/lib/dbConnect'
import MaterialType from '@/models/MaterialType'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET() {
  try {
    await dbConnect()
    const materialTypes = await MaterialType.find().sort({ category: 1 }).lean()
    return NextResponse.json(materialTypes)
  } catch (error) {
    console.error('Error fetching material types:', error)
    return NextResponse.json(
      { error: 'Failed to fetch material types' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    await dbConnect()
    const body = await request.json()

    // Validate request body
    if (!body.category || !Array.isArray(body.items)) {
      return NextResponse.json(
        { error: 'Invalid request body' },
        { status: 400 }
      )
    }

    const materialType = await MaterialType.create(body)
    return NextResponse.json(materialType, { status: 201 })
  } catch (error: any) {
    console.error('Error creating material type:', error)
    if (error.code === 11000) {
      return NextResponse.json(
        { error: 'Category already exists' },
        { status: 409 }
      )
    }
    return NextResponse.json(
      { error: 'Failed to create material type' },
      { status: 500 }
    )
  }
} 