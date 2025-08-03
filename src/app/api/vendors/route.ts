import { NextResponse } from 'next/server'

// Mock data - replace this with your actual database connection
const mockVendors = [
  {
    _id: '1',
    name: 'ABC Suppliers',
    email: 'contact@abcsuppliers.com',
    address: '123 Main St, City, Country'
  },
  {
    _id: '2',
    name: 'XYZ Materials',
    email: 'info@xyzmaterials.com',
    address: '456 Market St, City, Country'
  },
  {
    _id: '3',
    name: 'Global Trading Co.',
    email: 'sales@globaltrading.com',
    address: '789 Business Ave, City, Country'
  }
]

export async function GET() {
  try {
    // In a real application, you would fetch vendors from your database
    // For example with MongoDB:
    // const vendors = await db.collection('vendors').find({}).toArray()
    
    return NextResponse.json(mockVendors)
  } catch (error) {
    console.error('Error fetching vendors:', error)
    return NextResponse.json(
      { error: 'Failed to fetch vendors' },
      { status: 500 }
    )
  }
} 