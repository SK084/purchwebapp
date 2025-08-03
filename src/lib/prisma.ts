import { PrismaClient, Prisma } from '@prisma/client'

let prisma: PrismaClient

const prismaClientOptions: Prisma.PrismaClientOptions = {
  log: ['query', 'error', 'warn'],
  errorFormat: 'minimal',
}

if (process.env.NODE_ENV === 'production') {
  prisma = new PrismaClient(prismaClientOptions)
} else {
  if (!(global as any).prisma) {
    (global as any).prisma = new PrismaClient(prismaClientOptions)
  }
  prisma = (global as any).prisma
}

// Test the database connection
prisma.$connect()
  .then(() => {
    console.log('Successfully connected to database')
  })
  .catch((error) => {
    console.error('Failed to connect to database:', error)
  })

// Helper function to handle operations without transactions
export async function safeOperation<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation()
  } catch (error: any) {
    if (error.message?.includes('transactions')) {
      console.warn('Transaction not supported, retrying without transaction...')
      // Retry the operation without transaction
      return await operation()
    }
    throw error
  }
}

export default prisma 