import bcrypt from 'bcryptjs'
import dbConnect from '@/lib/dbConnect'
import { User } from '@/models/User'

async function seed() {
  try {
    await dbConnect()
    
    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: 'admin@example.com' })
    if (existingAdmin) {
      console.log('Admin user already exists')
      process.exit(0)
    }

    // Create admin user
    const hashedPassword = await bcrypt.hash('admin123', 10)
    await User.create({
      email: 'admin@example.com',
      password: hashedPassword,
      name: 'Admin User',
      role: 'admin'
    })

    console.log('Admin user created successfully')
    console.log('You can now login with:')
    console.log('Email: admin@example.com')
    console.log('Password: admin123')
    process.exit(0)
  } catch (error) {
    console.error('Error seeding database:', error)
    process.exit(1)
  }
}

// Execute the seed function
seed() 