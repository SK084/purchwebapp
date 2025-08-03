import mongoose from 'mongoose'

// Increase the max listeners limit to accommodate our needs
process.setMaxListeners(30)

let mongooseConnection: typeof mongoose | null = null
let cleanupHandlersRegistered = false

export async function connectToMongoDB() {
  if (!process.env.MONGODB_URI) {
    throw new Error('Please define the MONGODB_URI environment variable inside .env')
  }

  if (mongooseConnection) {
    return mongooseConnection
  }

  try {
    mongooseConnection = await mongoose.connect(process.env.MONGODB_URI)
    console.log('Connected to MongoDB successfully')
    
    // Register cleanup handlers only once
    if (!cleanupHandlersRegistered) {
      registerCleanupHandlers()
      cleanupHandlersRegistered = true
    }
    
    return mongooseConnection
  } catch (error) {
    console.error('Failed to connect to MongoDB:', error)
    mongooseConnection = null
    throw error
  }
}

export async function connectToMongoose() {
  return connectToMongoDB()
}

// Centralized cleanup function
async function cleanup() {
  try {
    if (mongooseConnection) {
      await mongooseConnection.disconnect()
      console.log('Mongoose connection closed')
      mongooseConnection = null
    }
  } catch (error) {
    console.error('Error during cleanup:', error)
  }
}

// Register cleanup handlers only once
function registerCleanupHandlers() {
  const signals = ['SIGTERM', 'SIGINT', 'SIGQUIT'] as const

  signals.forEach(signal => {
    process.on(signal, async () => {
      console.log(`Received ${signal} signal. Cleaning up...`)
      await cleanup()
      process.exit(0)
    })
  })

  process.on('uncaughtException', async (error) => {
    console.error('Uncaught Exception:', error)
    await cleanup()
    process.exit(1)
  })

  process.on('unhandledRejection', async (error) => {
    console.error('Unhandled Rejection:', error)
    await cleanup()
    process.exit(1)
  })
} 