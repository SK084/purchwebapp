import { NextRequest, NextResponse } from 'next/server'
import dbConnect from '@/lib/dbConnect'
import Supplier from '@/models/Supplier'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import mongoose from 'mongoose'
import { Types } from 'mongoose'

interface IContactPerson {
  name: string;
  email?: string;
  phone?: string;
  designation?: string;
}

export async function GET(request: Request) {
  try {
    await dbConnect()

    const { searchParams } = new URL(request.url)
    const query = searchParams.get('query')
    const filter: any = {}

    if (query) {
      filter.$or = [
        { name: { $regex: query, $options: 'i' } },
        { vendorName: { $regex: query, $options: 'i' } }
      ]
    }

    // Query suppliers with proper error handling
    const suppliers = await Supplier.find(filter)
      .select('name vendorName address city state country typeOfMaterialSupply authorizedBrands contactPersons.name contactPersons.email contactPersons.phone contactPersons.designation status bankDetails createdAt updatedAt')
      .sort({ vendorName: 1 })
      .lean()
      .exec()

    if (!Array.isArray(suppliers)) {
      console.error('Invalid response format from database')
      throw new Error('Invalid response format from database')
    }

    return NextResponse.json(suppliers)
  } catch (error: any) {
    console.error('Error in GET /api/suppliers:', error)
    return NextResponse.json(
      { error: 'Failed to fetch suppliers' },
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
    
    // Parse and validate request body
    const body = await request.json()

    // Validate required fields according to model schema
    if (!body.vendorName?.trim()) {
      return NextResponse.json(
        { error: 'Vendor name is required' },
        { status: 400 }
      )
    }

    // Validate contactPersons if provided
    if (!Array.isArray(body.contactPersons) || body.contactPersons.length === 0) {
      return NextResponse.json(
        { error: 'At least one contact person is required' },
        { status: 400 }
      )
    }

    const contactPersons = body.contactPersons.map((person: IContactPerson) => ({
        name: person.name ? person.name.trim() : '',
        email: person.email ? person.email.trim() : '',
        phone: person.phone ? person.phone.trim() : '',
        designation: person.designation ? person.designation.trim() : ''
      }))

    if (!contactPersons.every((person: IContactPerson) => person.name && person.name.trim().length > 0)) {
      return NextResponse.json(
        { error: 'All contact persons must have a name' },
        { status: 400 }
      )
    }

    // Clean and construct supplier data according to model
    const supplierData = {
      name: body.name?.trim() || '',
      address: body.address?.trim() || '',
      city: body.city?.trim() || '',
      state: body.state?.trim() || '',
      country: body.country?.trim() || '',
      vendorName: body.vendorName.trim(),
      typeOfMaterialSupply: Array.isArray(body.typeOfMaterialSupply) ? body.typeOfMaterialSupply : [],
      authorizedBrands: Array.isArray(body.authorizedBrands) ? body.authorizedBrands : [],
      contactPersons: contactPersons,
      status: body.status || 'active'
    }

    try {
      // Attempt to create the supplier
      const newSupplier = await Supplier.create(supplierData)
      
      // Return the created supplier
      return NextResponse.json(newSupplier, { status: 201 })
    } catch (error: unknown) {
      if (error instanceof mongoose.Error.ValidationError) {
        // Handle Mongoose validation errors
        const validationErrors = Object.values(error.errors).map(err => err.message)
        return NextResponse.json(
          { error: 'Validation error', details: validationErrors },
          { status: 400 }
        )
      }
      
      if (error instanceof Error && 'code' in error && error.code === 11000) {
        // Handle duplicate key error
        return NextResponse.json(
          { error: 'A supplier with this name already exists' },
          { status: 409 }
        )
      }
      
      throw error // Re-throw unexpected errors for generic error handling
    }
  } catch (error: any) {
    console.error('Error in POST /api/suppliers:', error);
    return NextResponse.json(
      {
        error: 'Failed to create supplier',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { id, ...updateData } = body
    
    await dbConnect()
    
    const supplier = await Supplier.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    )
    
    if (!supplier) {
      return NextResponse.json(
        { error: 'Supplier not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json(supplier)
  } catch (error: unknown) {
    console.error('Error updating supplier:', error)
    if (error instanceof Error && 'code' in error && error.code === 11000) {
      return NextResponse.json(
        { error: 'A supplier with this name and vendor name already exists' },
        { status: 400 }
      )
    }
    return NextResponse.json(
      { error: 'Failed to update supplier' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get('id')
    if (!id) {
      return NextResponse.json(
        { error: 'Supplier ID is required' },
        { status: 400 }
      )
    }
    
    await dbConnect()
    
    // First, remove this supplier from all item groups
    const ItemGroup = (await import('@/models/ItemGroup')).default
    await ItemGroup.updateMany(
      { suppliers: id },
      { $pull: { suppliers: id } }
    )
    
    const supplier = await Supplier.findByIdAndDelete(id)
    if (!supplier) {
      return NextResponse.json(
        { error: 'Supplier not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({ message: 'Supplier deleted successfully' })
  } catch (error) {
    console.error('Error deleting supplier:', error)
    return NextResponse.json(
      { error: 'Failed to delete supplier' },
      { status: 500 }
    )
  }
}
