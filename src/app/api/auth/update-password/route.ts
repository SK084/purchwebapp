import { NextResponse } from 'next/server'
import dbConnect from '@/lib/dbConnect'
import { User } from '@/models/User'
import bcrypt from 'bcryptjs'

// Handle GET requests
export async function GET(request: Request) {
  try {
    await dbConnect()

    // Find the user
    const user = await User.findOne({ email: 'arun@example.com' })
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Create a new password hash
    const password = 'Admin@123' // Using the password you've been trying
    const salt = await bcrypt.genSalt(10)
    const hashedPassword = await bcrypt.hash(password, salt)

    // Update the user's password directly in the database
    const result = await User.updateOne(
      { _id: user._id },
      { $set: { password: hashedPassword } }
    )

    // Verify the update
    const updatedUser = await User.findById(user._id)
    const verifyPassword = await bcrypt.compare(password, updatedUser.password)

    return NextResponse.json({
      success: true,
      message: 'Password updated successfully',
      debug: {
        email: user.email,
        name: user.name,
        role: user.role,
        updateResult: result,
        passwordVerification: verifyPassword,
        newPasswordHash: hashedPassword.substring(0, 10) + '...'
      }
    })
  } catch (error) {
    console.error('Password update error:', error)
    return NextResponse.json({ 
      error: 'Failed to update password',
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 })
  }
}

// Keep the POST handler for API usage
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { email, password } = body

    if (!email || !password) {
      return NextResponse.json({ 
        error: 'Email and password are required' 
      }, { status: 400 })
    }

    await dbConnect()

    // Find the user
    const user = await User.findOne({ email: email.toLowerCase() })
    if (!user) {
      return NextResponse.json({ 
        error: 'User not found' 
      }, { status: 404 })
    }

    // Create a new password hash
    const salt = await bcrypt.genSalt(12)
    const hashedPassword = await bcrypt.hash(password, salt)

    // Update the user's password
    user.password = hashedPassword
    await user.save()

    // Verify the update
    const verifyUser = await User.findById(user._id)
    const verifyPassword = await bcrypt.compare(password, verifyUser.password)

    return NextResponse.json({
      success: true,
      message: 'Password updated successfully',
      debug: {
        email: user.email,
        name: user.name,
        role: user.role,
        passwordVerification: verifyPassword,
        newPasswordHash: hashedPassword.substring(0, 10) + '...'
      }
    })
  } catch (error) {
    console.error('Password update error:', error)
    return NextResponse.json({ 
      error: 'Failed to update password',
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 })
  }
} 