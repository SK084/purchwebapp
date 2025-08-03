import { hash } from 'bcryptjs'

export interface TestUser {
  email: string
  password: string
  role: 'admin' | 'user'
  name: string
}

// Plain text passwords for testing
export const testUserCredentials = {
  admin: {
    email: 'admin@example.com',
    password: 'Admin@123',
    role: 'admin' as const,
    name: 'Admin User'
  },
  user: {
    email: 'user@example.com',
    password: 'User@123',
    role: 'user' as const,
    name: 'Test User'
  }
}

// Function to get hashed passwords for database seeding
export async function getHashedTestUsers(): Promise<Record<string, TestUser & { hashedPassword: string }>> {
  const users: Record<string, TestUser & { hashedPassword: string }> = {}
  
  for (const [key, user] of Object.entries(testUserCredentials)) {
    users[key] = {
      ...user,
      hashedPassword: await hash(user.password, 10)
    }
  }
  
  return users
} 