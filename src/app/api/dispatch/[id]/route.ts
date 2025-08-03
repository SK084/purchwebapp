import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { isValidObjectId } from 'mongoose'
import dbConnect from '@/lib/dbConnect'
import { MaterialDispatch } from '@/models/MaterialDispatch'

interface RouteParams {
  params: {
    id: string
  }
}

export async function GET(request: Request, { params }: RouteParams) {
  try {
    const session = await getServerSession()
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    if (!isValidObjectId(params.id)) {
      return NextResponse.json(
        { error: 'Invalid dispatch ID' },
        { status: 400 }
      )
    }

    await dbConnect()
    
    const dispatch = await MaterialDispatch.findById(params.id)
      .populate({
        path: 'purchaseOrder',
        populate: {
          path: 'vendor',
          select: 'vendorName'
        }
      })
      .lean()

    if (!dispatch) {
      return NextResponse.json(
        { error: 'Dispatch not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(dispatch)
  } catch (error) {
    console.error('Error in GET /api/dispatch/[id]:', error)
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    )
  }
}

export async function PUT(request: Request, { params }: RouteParams) {
  try {
    const session = await getServerSession()
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    if (!isValidObjectId(params.id)) {
      return NextResponse.json(
        { error: 'Invalid dispatch ID' },
        { status: 400 }
      )
    }

    const body = await request.json()

    await dbConnect()
    
    const dispatch = await MaterialDispatch.findByIdAndUpdate(
      params.id,
      body,
      { new: true, runValidators: true }
    ).populate({
      path: 'purchaseOrder',
      populate: {
        path: 'vendor',
        select: 'vendorName'
      }
    })

    if (!dispatch) {
      return NextResponse.json(
        { error: 'Dispatch not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(dispatch)
  } catch (error) {
    console.error('Error in PUT /api/dispatch/[id]:', error)
    if (error instanceof Error && error.name === 'ValidationError') {
      return NextResponse.json(
        { error: 'Validation Error', details: error.message },
        { status: 400 }
      )
    }
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    const session = await getServerSession()
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    if (!isValidObjectId(params.id)) {
      return NextResponse.json(
        { error: 'Invalid dispatch ID' },
        { status: 400 }
      )
    }

    await dbConnect()
    
    const dispatch = await MaterialDispatch.findByIdAndDelete(params.id)

    if (!dispatch) {
      return NextResponse.json(
        { error: 'Dispatch not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ message: 'Dispatch deleted successfully' })
  } catch (error) {
    console.error('Error in DELETE /api/dispatch/[id]:', error)
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    )
  }
} 