import { NextResponse } from 'next/server'
import dbConnect from '@/lib/dbConnect'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET() {
  console.log('=== Starting DB Test ===')
  
  try {
    // Test authentication
    const session = await getServerSession(authOptions)
    console.log('Session status:', session ? 'authenticated' : 'not authenticated')
    
    // Test database connection
    console.log('Attempting database connection...')
    await dbConnect()
    console.log('Database connected successfully')
    
    return NextResponse.json({ 
      status: 'success',
      auth: {
        isAuthenticated: !!session,
        user: session?.user
      },
      database: {
        connected: true,
        uri: process.env.MONGODB_URI ? 'configured' : 'missing'
      }
    })
  } catch (error) {
    console.error('Test failed:', error)
    return NextResponse.json({ 
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
      auth: {
        isAuthenticated: false
      },
      database: {
        connected: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }, { status: 500 })
  }
} 