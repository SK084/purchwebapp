import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function POST(request: Request) {
  try {
    console.log('POST /api/calculations: Starting request')
    
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      console.log('POST /api/calculations: No session or user found')
      return new NextResponse(
        JSON.stringify({ error: 'Unauthorized' }),
        { 
          status: 401, 
          headers: { 
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store'
          } 
        }
      )
    }

    const data = await request.json()
    console.log('POST /api/calculations: Received data:', {
      type: data.type,
      material: data.material,
      dimensionsKeys: data.dimensions ? Object.keys(data.dimensions) : null,
      result: data.result,
      userId: session.user.id
    })

    // Validate required fields
    if (!data.type || !data.material || !data.dimensions || !data.result) {
      console.log('POST /api/calculations: Missing required fields:', {
        hasType: !!data.type,
        hasMaterial: !!data.material,
        hasDimensions: !!data.dimensions,
        hasResult: !!data.result
      })
      return new NextResponse(
        JSON.stringify({ error: 'Missing required fields' }),
        { 
          status: 400, 
          headers: { 
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store'
          } 
        }
      )
    }

    // Create the calculation record
    try {
      const calculation = await prisma.calculation.create({
        data: {
          userId: session.user.id,
          type: data.type,
          material: data.material,
          dimensions: data.dimensions,
          result: data.result,
          createdAt: new Date(),
        },
      })
      console.log('POST /api/calculations: Successfully created calculation:', calculation.id)
      return new NextResponse(
        JSON.stringify(calculation),
        { 
          status: 200, 
          headers: { 
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store'
          } 
        }
      )
    } catch (error) {
      console.error('POST /api/calculations: Database error:', error)
      throw error
    }
  } catch (error) {
    console.error('POST /api/calculations: Unhandled error:', error)
    return new NextResponse(
      JSON.stringify({ 
        error: 'Failed to save calculation',
        details: error instanceof Error ? error.message : 'Unknown error'
      }), 
      { 
        status: 500, 
        headers: { 
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store'
        } 
      }
    )
  }
}

export async function GET(request: Request) {
  try {
    console.log('GET /api/calculations: Starting request')
    
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      console.log('GET /api/calculations: No session or user found')
      return new NextResponse(
        JSON.stringify({ error: 'Unauthorized' }),
        { 
          status: 401, 
          headers: { 
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store'
          } 
        }
      )
    }

    console.log('GET /api/calculations: Fetching calculations for user:', session.user.id)
    
    try {
      const calculations = await prisma.calculation.findMany({
        where: {
          userId: session.user.id,
        },
        orderBy: {
          createdAt: 'desc',
        },
      })

      console.log('GET /api/calculations: Successfully fetched calculations:', calculations.length)
      return new NextResponse(
        JSON.stringify(calculations),
        { 
          status: 200, 
          headers: { 
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store'
          } 
        }
      )
    } catch (error) {
      console.error('GET /api/calculations: Database query error:', error)
      throw error
    }
  } catch (error) {
    console.error('GET /api/calculations: Unhandled error:', error)
    return new NextResponse(
      JSON.stringify({ 
        error: 'Failed to fetch calculations',
        details: error instanceof Error ? error.message : 'Unknown error'
      }), 
      { 
        status: 500, 
        headers: { 
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store'
        } 
      }
    )
  }
}

// OPTIONS handler for CORS preflight requests
export async function OPTIONS(request: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Origin': 'http://localhost:3000',
      'Access-Control-Allow-Methods': 'GET,DELETE,PATCH,POST,PUT',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Cache-Control': 'no-store'
    },
  })
} 