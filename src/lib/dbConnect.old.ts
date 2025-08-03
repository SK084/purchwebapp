import mongoose from 'mongoose';

// Use default local MongoDB URI if environment variable is not set
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/webapp1';

interface GlobalMongoose {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

// Add global type to prevent TypeScript errors
declare global {
  var mongoose: GlobalMongoose | undefined;
}

let cached: GlobalMongoose = global.mongoose || { conn: null, promise: null };

// Handle cleanup on app termination
process.on('SIGTERM', async () => {
  if (cached.conn) {
    await mongoose.disconnect();
    cached.conn = null;
    cached.promise = null;
  }
});

// Handle uncaught exceptions
process.on('uncaughtException', async (error: Error) => {
  console.error('Uncaught Exception:', error);
  if (cached.conn) {
    await mongoose.disconnect();
    cached.conn = null;
    cached.promise = null;
  }
  process.exit(1);
});

// Handle unhandled rejections
process.on('unhandledRejection', async (error: Error) => {
  console.error('Unhandled Rejection:', error);
  if (cached.conn) {
    await mongoose.disconnect();
    cached.conn = null;
    cached.promise = null;
  }
  process.exit(1);
});

// Import models lazily to avoid circular dependencies
async function importModels() {
  try {
    await Promise.all([
      import('../models/MaterialGroup'),
      import('../models/Supplier'),
      import('../models/ProformaInvoice'),
      import('../models/PurchaseOrder')
    ]);
    console.log('Models loaded successfully');
  } catch (error) {
    console.error('Error loading models:', error);
    throw error;
  }
}

async function dbConnect(retries = 3, delay = 1000): Promise<typeof mongoose> {
  if (cached.conn) {
    // Check if connection is still alive
    if (mongoose.connection.readyState === 1) {
      return cached.conn;
    } else {
      console.warn('MongoDB connection is not ready, resetting connection');
      cached.conn = null;
      cached.promise = null;
    }
  }

  // If there's no existing promise but we've reached max retries, reset to allow retry
  if (!cached.promise && retries <= 0) {
    console.error('Max retries reached for MongoDB connection, will reset and try again on next call');
    throw new Error('Failed to connect to MongoDB after multiple attempts');
  }

  if (!cached.promise) {    const opts = {
      bufferCommands: true,
      dbName: 'webapp1',
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 60000,
      connectTimeoutMS: 30000,
      family: 4
    } as mongoose.ConnectOptions;

    console.log('Connecting to MongoDB with URI:', MONGODB_URI);
    cached.promise = mongoose.connect(MONGODB_URI, opts)
      .then(async (mongoose) => {
        console.log('Connected to MongoDB successfully');
        await importModels();
        return mongoose;
      })
      .catch((error) => {
        console.error('MongoDB connection error:', error);
        cached.promise = null;
        if (retries > 0) {
          console.log(`Retrying connection, ${retries} attempts left`);
          throw error;
        }
        throw error;
      });
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    console.error('MongoDB connection error:', error);
    
    // If we have retries left, try again with backoff
    if (retries > 0) {
      console.log(`Retrying connection, ${retries} attempts left`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return dbConnect(retries - 1, delay * 2);
    }
    
    throw error;
  }

  // Verify connection is healthy
  if (cached.conn && mongoose.connection.readyState !== 1) {
    console.warn('MongoDB connection is not ready, resetting connection');
    cached.conn = null;
    cached.promise = null;
    return dbConnect(retries - 1, delay);
  }

  return cached.conn;
}

export default dbConnect;