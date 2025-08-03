import { NextResponse } from 'next/server'
import dbConnect from '@/lib/dbConnect'
import { User } from '@/models/User'
import bcrypt from 'bcryptjs'

export async function GET(request: Request) {
  try {
    await dbConnect()
    
    // Find the user
    const user = await User.findOne({ email: 'arun@example.com' })
    if (!user) {
      return NextResponse.json({ 
        error: 'User not found',
        debug: {
          email: 'arun@example.com',
          userExists: false,
          mongodbUri: process.env.MONGODB_URI
        }
      })
    }

    // Test the password
    const testPassword = 'Admin@123'
    const isValid = await bcrypt.compare(testPassword, user.password)

    return NextResponse.json({
      debug: {
        email: user.email,
        userExists: true,
        passwordValid: isValid,
        userDetails: {
          id: user._id.toString(),
          email: user.email,
          name: user.name,
          role: user.role,
          passwordHash: user.password.substring(0, 10) + '...',
        },
        envCheck: {
          mongodbUri: process.env.MONGODB_URI,
          nextAuthUrl: process.env.NEXTAUTH_URL,
          hasNextAuthSecret: !!process.env.NEXTAUTH_SECRET
        }
      }
    })
  } catch (error) {
    console.error('Debug error:', error)
    return NextResponse.json({ 
      error: 'Debug check failed', 
      details: error instanceof Error ? error.message : String(error)
    })
  }
} 