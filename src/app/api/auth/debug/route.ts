import { NextResponse } from 'next/server'
import dbConnect from '@/lib/dbConnect'
import { User } from '@/models/User'
import bcrypt from 'bcryptjs'

export async function GET(request: Request) {
  try {
    await dbConnect()
    
    // Get all users (excluding password)
    const users = await User.find({}, { password: 0 }).lean()
    
    return NextResponse.json({
      userCount: users.length,
      users: users,
      mongodbUri: process.env.MONGODB_URI,
      nextAuthUrl: process.env.NEXTAUTH_URL,
      hasNextAuthSecret: !!process.env.NEXTAUTH_SECRET
    })
  } catch (error) {
    console.error('Debug error:', error)
    return NextResponse.json({ 
      error: 'Internal server error', 
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { email, password } = body

    console.log('Debug: Testing credentials:', { email, passwordLength: password?.length })

    await dbConnect()
    console.log('Debug: Database connected')
    
    // Find user
    const user = await User.findOne({ email: email.toLowerCase() })
    console.log('Debug: User lookup result:', { 
      found: !!user, 
      email: email.toLowerCase(),
      userEmail: user?.email,
      role: user?.role,
      hashedPasswordLength: user?.password?.length
    })
    
    if (!user) {
      return NextResponse.json({ 
        error: 'User not found',
        debug: { 
          email, 
          userExists: false,
          mongodbUri: process.env.MONGODB_URI
        }
      })
    }

    // Compare password
    console.log('Debug: Comparing passwords:', {
      providedPasswordLength: password?.length,
      storedPasswordLength: user.password?.length,
      providedPassword: password,
      storedPasswordHash: user.password.substring(0, 10) + '...'
    })
    
    const isValid = await bcrypt.compare(password, user.password)
    console.log('Debug: Password comparison result:', { isValid })
    
    return NextResponse.json({
      debug: {
        email,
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