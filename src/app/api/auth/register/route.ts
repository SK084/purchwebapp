import { NextResponse } from 'next/server'
import dbConnect from '@/lib/dbConnect'
import { User } from '@/models/User'
import { z } from 'zod'
import bcrypt from 'bcryptjs'

const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  role: z.enum(['admin', 'user', 'vendor']).default('user')
})

export async function POST(request: Request) {
  try {
    console.log('Starting registration process...')
    const body = await request.json()
    console.log('Received registration data:', { 
      email: body.email,
      name: body.name,
      role: body.role,
      passwordLength: body.password?.length
    })
    
    const result = registerSchema.safeParse(body)
    if (!result.success) {
      console.error('Validation error:', result.error.issues)
      return NextResponse.json(
        { error: 'Validation error', details: result.error.issues },
        { status: 400 }
      )
    }

    await dbConnect()
    console.log('Database connected')

    // Check if user already exists
    const existingUser = await User.findOne({ email: result.data.email.toLowerCase() })
    if (existingUser) {
      console.log('User already exists:', result.data.email)
      return NextResponse.json(
        { error: 'User already exists' },
        { status: 400 }
      )
    }

    // Hash password before creating user
    const salt = await bcrypt.genSalt(10)
    const hashedPassword = await bcrypt.hash(result.data.password, salt)
    console.log('Password hashed, length:', hashedPassword.length)

    // Create new user
    const user = await User.create({
      email: result.data.email.toLowerCase(),
      password: hashedPassword,
      name: result.data.name,
      role: result.data.role
    })

    console.log('User created successfully:', {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      role: user.role,
      hashedPasswordLength: user.password.length
    })

    // Verify the user was created
    const verifyUser = await User.findById(user._id)
    console.log('Verification - User in database:', {
      found: !!verifyUser,
      id: verifyUser?._id.toString(),
      email: verifyUser?.email,
      passwordMatch: verifyUser?.password === hashedPassword
    })

    // Remove password from response
    const { password, ...userWithoutPassword } = user.toObject()

    return NextResponse.json(userWithoutPassword, { status: 201 })
  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
} 