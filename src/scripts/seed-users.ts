import mongoose from 'mongoose'
import { getHashedTestUsers } from '../config/test-users'

// Update this with your MongoDB connection string
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/webapp1'

async function seedUsers() {
  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI)
    console.log('Connected to MongoDB')

    // Get User model (assuming it's defined in your models directory)
    const User = mongoose.models.User || mongoose.model('User', new mongoose.Schema({
      email: { type: String, required: true, unique: true },
      password: { type: String, required: true },
      role: { type: String, enum: ['admin', 'user'], required: true },
      name: { type: String, required: true },
      createdAt: { type: Date, default: Date.now },
      updatedAt: { type: Date, default: Date.now }
    }))

    // Get hashed test users
    const hashedUsers = await getHashedTestUsers()

    // Insert or update users
    for (const [_, userData] of Object.entries(hashedUsers)) {
      const { email, role, name, hashedPassword } = userData
      
      await User.findOneAndUpdate(
        { email },
        {
          email,
          password: hashedPassword,
          role,
          name,
          updatedAt: new Date()
        },
        { upsert: true, new: true }
      )
      
      console.log(`User ${email} has been seeded`)
    }

    console.log('Database seeding completed')
  } catch (error) {
    console.error('Error seeding database:', error)
  } finally {
    await mongoose.disconnect()
    console.log('Disconnected from MongoDB')
  }
}

// Run the seeder
seedUsers() 