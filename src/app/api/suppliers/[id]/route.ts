import { NextResponse } from 'next/server'
import dbConnect from '@/lib/dbConnect'
import Supplier from '@/models/Supplier'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import mongoose from 'mongoose'

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    console.log('GET /api/suppliers/[id] - Starting request')
    console.log('Supplier ID:', params.id)

    // Check authentication
    const session = await getServerSession(authOptions)
    console.log('Session:', session ? 'Found' : 'Not found')
    
    if (!session) {
      console.log('Authentication failed - No session found')
      return NextResponse.json(
        { error: 'Unauthorized - Please log in to continue' },
        { status: 401 }
      )
    }

    // Validate ID
    if (!mongoose.isValidObjectId(params.id)) {
      console.log('Invalid supplier ID:', params.id)
      return NextResponse.json(
        { error: 'Invalid supplier ID' },
        { status: 400 }
      )
    }

    // Connect to database using dbConnect
    console.log('Connecting to database...')
    await dbConnect()
    console.log('Database connected successfully')

    // Find supplier with all fields
    console.log('Attempting to find supplier with ID:', params.id)
    const supplier = await Supplier.findById(params.id)
      .select('name vendorName vendorType email phone address city state country typeOfMaterialSupply authorizedBrands contactPersons materialGroup status bankDetails createdAt updatedAt')
      .lean()
    console.log('Supplier found:', supplier ? 'Yes' : 'No')

    if (!supplier) {
      console.log('Supplier not found with ID:', params.id)
      return NextResponse.json(
        { error: 'Supplier not found' },
        { status: 404 }
      )
    }

    // Transform supplier data with clear field meanings and ensure all optional fields are present
    const transformedSupplier = {
      ...supplier,
      name: supplier.name || '',
      vendorName: supplier.vendorName || '',
      vendorType: supplier.vendorType || 'Manufacturer',
      email: supplier.email || '',
      phone: supplier.phone || '',
      address: supplier.address || '',
      city: supplier.city || '',
      state: supplier.state || '',
      country: supplier.country || 'India',
      typeOfMaterialSupply: supplier.typeOfMaterialSupply || [],
      authorizedBrands: supplier.authorizedBrands || [],
      contactPersons: supplier.contactPersons || [],
      status: supplier.status || 'active',
      bankDetails: supplier.bankDetails || {
        accountName: '',
        accountNumber: '',
        bankName: '',
        branchName: '',
        ifscCode: ''
      }
    }

    console.log('Successfully fetched supplier:', transformedSupplier._id)
    return NextResponse.json(transformedSupplier)
  } catch (error) {
    console.error('Error in GET /api/suppliers/[id]:', 
      error instanceof Error ? error.message : error
    )
    return NextResponse.json(
      { error: 'Failed to fetch supplier', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized - Please log in to continue' },
        { status: 401 }
      )
    }

    // Validate ID
    if (!mongoose.isValidObjectId(params.id)) {
      return NextResponse.json(
        { error: 'Invalid supplier ID' },
        { status: 400 }
      )
    }

    await dbConnect()

    const data = await request.json()

    // Validate required fields
    if (!data.vendorName?.trim()) {
      return NextResponse.json(
        { error: 'Vendor name is required' },
        { status: 400 }
      )
    }

    try {
      // Check if another supplier with the same vendor name exists (excluding current supplier)
      const existingSupplier = await Supplier.findOne({
        _id: { $ne: params.id },
        vendorName: data.vendorName
      })

      if (existingSupplier) {
        return NextResponse.json(
          { error: 'A supplier with this vendor name already exists' },
          { status: 409 }
        )
      }

      // Update supplier with all fields
    const supplier = await Supplier.findByIdAndUpdate(
      params.id,
      { $set: data },
      { 
        new: true, 
        runValidators: true,
          select: 'name vendorName vendorType email phone address city state country typeOfMaterialSupply authorizedBrands contactPersons materialGroup status bankDetails createdAt updatedAt'
      }
      ).lean()

    if (!supplier) {
      return NextResponse.json(
        { error: 'Supplier not found' },
        { status: 404 }
      )
    }

      // Transform supplier data with clear field meanings and ensure all optional fields are present
    const transformedSupplier = {
      ...supplier,
        name: supplier.name || '',
        vendorName: supplier.vendorName || '',
        vendorType: supplier.vendorType || 'Manufacturer',
        email: supplier.email || '',
        phone: supplier.phone || '',
        address: supplier.address || '',
        city: supplier.city || '',
        state: supplier.state || '',
        country: supplier.country || 'India',
        typeOfMaterialSupply: supplier.typeOfMaterialSupply || [],
        authorizedBrands: supplier.authorizedBrands || [],
        contactPersons: supplier.contactPersons || [],
        status: supplier.status || 'active',
        bankDetails: supplier.bankDetails || {
          accountName: '',
          accountNumber: '',
          bankName: '',
          branchName: '',
          ifscCode: ''
        }
    }

    return NextResponse.json(transformedSupplier)
    } catch (error) {
      if (error instanceof mongoose.Error.ValidationError) {
        return NextResponse.json(
          { error: 'Validation error', details: Object.values(error.errors).map(err => err.message) },
          { status: 400 }
        )
      }
      throw error
    }
  } catch (error) {
    console.error('Error in PUT /api/suppliers/[id]:', 
      error instanceof Error ? error.message : error
    )
    return NextResponse.json(
      { error: 'Failed to update supplier', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized - Please log in to continue' },
        { status: 401 }
      )
    }

    // Validate ID
    if (!mongoose.isValidObjectId(params.id)) {
      return NextResponse.json(
        { error: 'Invalid supplier ID' },
        { status: 400 }
      )
    }

    await dbConnect()

    const supplier = await Supplier.findByIdAndDelete(params.id).lean()

    if (!supplier) {
      return NextResponse.json(
        { error: 'Supplier not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ message: 'Supplier deleted successfully' })
  } catch (error) {
    console.error('Error in DELETE /api/suppliers/[id]:', 
      error instanceof Error ? error.message : error
    )
    return NextResponse.json(
      { error: 'Failed to delete supplier', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
