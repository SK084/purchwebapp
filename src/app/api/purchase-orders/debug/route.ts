import { NextResponse } from 'next/server'
import dbConnect from '@/lib/dbConnect'
import { PurchaseOrder, Supplier } from '@/models'

export async function GET() {
  try {
    await dbConnect()
    
    // Get document count
    const count = await PurchaseOrder.countDocuments()
    
    // Get sample documents
    const sampleDocs = await PurchaseOrder.find({})
      .limit(5)
      .lean()
    
    return NextResponse.json({
      documentCount: count,
      sampleDocuments: sampleDocs,
      envCheck: {
        mongodbUri: process.env.MONGODB_URI,
        hasMongodbUri: !!process.env.MONGODB_URI
      }
    })
  } catch (error) {
    console.error('Debug error:', error)
    return NextResponse.json(
      { 
        error: 'Debug check failed',
        details: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    )
  }
} 