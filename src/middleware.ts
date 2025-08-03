import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname

  // Public paths that don't require authentication
  const publicPaths = [
    '/login',
    '/auth/signin',
    '/auth/register', // Allow access to registration page
    '/auth/error',
    '/_next',
    '/static',
    '/favicon.ico',
    '/robots.txt',
    '/api/suppliers', // Allow access to suppliers API
    '/suppliers', // Allow access to suppliers pages
  ]

  // Check if the path is public
  if (publicPaths.some(p => path.startsWith(p))) {
    console.log("Public path:", path)
    return NextResponse.next()
  }

  // Always allow NextAuth.js API routes
  if (path.startsWith('/api/auth')) {
    return NextResponse.next()
  }

  // Get the JWT token from the request
  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET
  })

  // For API routes that require authentication
  if (path.startsWith('/api/')) {
    if (!token) {
      console.log('API request without token:', path)
      return new NextResponse(
        JSON.stringify({ 
          error: 'Authentication required',
          path: path,
          timestamp: new Date().toISOString()
        }),
        {
          status: 401,
          headers: {
            'Content-Type': 'application/json'
          }
        }
      )
    }

    // Add user information to request headers
    const requestHeaders = new Headers(request.headers)
    requestHeaders.set('x-user-id', token.id as string)
    requestHeaders.set('x-user-role', token.role as string)

    // Log successful API authentication
    console.log('Authenticated API request:', {
      path,
      userId: token.id,
      userRole: token.role
    })

    return NextResponse.next({
      headers: requestHeaders
    })
  }

  // If there's no token and it's not a public path, redirect to login
  if (!token) {
    const url = new URL('/login', request.url)
    url.searchParams.set('callbackUrl', encodeURI(request.url))
    return NextResponse.redirect(url)
  }

  // Check role-based access for admin routes
  if (path.startsWith('/admin') && token.role !== 'admin') {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  // Allow the request to continue for authenticated users
  return NextResponse.next()
}

// Configure which paths should be protected
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}
