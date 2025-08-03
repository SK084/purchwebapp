import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { User } from '@/models/User'

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await dbConnect()

    // Get current user
    const user = await User.findById(params.id)

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Prevent deactivating the last active admin
    if (user.role === 'admin' && user.isActive) {
      const activeAdminCount = await User.countDocuments({
        role: 'admin',
        isActive: true,
        _id: { $ne: params.id }
      })

      if (activeAdminCount === 0) {
        return NextResponse.json(
          { error: 'Cannot deactivate the last active admin' },
          { status: 400 }
        )
      }
    }

    // Toggle status
    user.isActive = !user.isActive
    await user.save()

    return NextResponse.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt
    })
  } catch (error) {
    console.error('Error toggling user status:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
} 