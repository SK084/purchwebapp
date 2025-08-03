import mongoose from 'mongoose'

const mongoUri = process.env.MONGODB_URI || process.env.DATABASE_URL

if (!mongoUri) {
  throw new Error('Please add your MongoDB URI to .env.local (MONGODB_URI) or .env (DATABASE_URL)')
}

const uri = mongoUri as string

interface GlobalMongoose {
  conn: typeof mongoose | null
  promise: Promise<typeof mongoose> | null
}

declare global {
  var mongoose: GlobalMongoose | undefined
}

let cached = global.mongoose

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null }
}

export async function connectToDatabase() {
  if (cached?.conn) {
    // Check if the existing connection is still valid
    if (mongoose.connection.readyState === 1) {
      console.log('Using existing database connection')
      return cached.conn
    } else {
      console.log('Existing connection is not valid, creating new connection')
      cached.conn = null
      cached.promise = null
    }
  }

  if (!cached?.promise) {
    console.log('Creating new database connection')
    const opts = {
      bufferCommands: true,
      autoCreate: true,
      autoIndex: true,
    }

    const promise = mongoose.connect(uri, opts)
    if (cached) {
      cached.promise = promise
    }
  }

  try {
    console.log('Waiting for database connection...')
    const conn = await cached?.promise
    if (cached && conn) {
      cached.conn = conn
      
      // Verify connection state
      if (mongoose.connection.readyState !== 1) {
        throw new Error('Database connection failed to establish')
      }
      
      console.log('Database connection established successfully')
      
      // Add connection error handler
      mongoose.connection.on('error', (err) => {
        console.error('MongoDB connection error:', err)
        cached!.conn = null
        cached!.promise = null
      })
      
      // Add disconnection handler
      mongoose.connection.on('disconnected', () => {
        console.log('MongoDB disconnected')
        cached!.conn = null
        cached!.promise = null
      })
    }
  } catch (e) {
    console.error('Database connection error:', e)
    if (cached) {
      cached.promise = null
      cached.conn = null
    }
    throw e
  }

  return cached?.conn
} 