import { NextResponse } from 'next/server'
import dbConnect from '@/lib/dbConnect'
import { User } from '@/models/User'
import bcrypt from 'bcryptjs'

export async function GET(request: Request) {
  try {
    await dbConnect()

    // Find the admin user
    const user = await User.findOne({ email: 'arun@example.com' })
    if (!user) {
      return NextResponse.json({ error: 'Admin user not found' }, { status: 404 })
    }

    // Set a new password
    const newPassword = 'Admin@123'
    const salt = await bcrypt.genSalt(12)
    const hashedPassword = await bcrypt.hash(newPassword, salt)

    // Update the password directly using updateOne
    const result = await User.updateOne(
      { _id: user._id },
      { $set: { password: hashedPassword } }
    )

    // Verify the update
    const verifyUser = await User.findById(user._id)
    const verifyPassword = await bcrypt.compare(newPassword, verifyUser.password)

    // If verification fails, try one more time with a different salt
    if (!verifyPassword) {
      const newSalt = await bcrypt.genSalt(12)
      const newHashedPassword = await bcrypt.hash(newPassword, newSalt)
      
      await User.updateOne(
        { _id: user._id },
        { $set: { password: newHashedPassword } }
      )
      
      const finalVerify = await User.findById(user._id)
      const finalPasswordCheck = await bcrypt.compare(newPassword, finalVerify.password)
      
      return NextResponse.json({
        success: true,
        message: 'Admin password has been reset (second attempt)',
        debug: {
          email: user.email,
          name: user.name,
          role: user.role,
          passwordVerification: finalPasswordCheck,
          newPassword: newPassword,
          newPasswordHash: newHashedPassword.substring(0, 10) + '...',
          updateResult: result
        }
      })
    }

    return NextResponse.json({
      success: true,
      message: 'Admin password has been reset',
      debug: {
        email: user.email,
        name: user.name,
        role: user.role,
        passwordVerification: verifyPassword,
        newPassword: newPassword,
        newPasswordHash: hashedPassword.substring(0, 10) + '...',
        updateResult: result
      }
    })
  } catch (error) {
    console.error('Password reset error:', error)
    return NextResponse.json({ 
      error: 'Failed to reset password',
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 })
  }
} 