import React from 'react'
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { Providers } from './providers'
import AppLayout from '@/components/layout/AppLayout'
import { Toaster as ShadcnToaster } from '@/components/ui/toaster'
import { Toaster as HotToaster } from 'react-hot-toast'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Material Procurement System',
  description: 'Manage your material procurement process efficiently',
  icons: {
    icon: '/favicon.ico',
  },
}

interface RootLayoutProps {
  children: React.ReactNode
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en" className="h-full bg-gray-50">
      <body className={`${inter.className} h-full`}>
        <Providers>
          <AppLayout>{children}</AppLayout>
        </Providers>
        <ShadcnToaster />
        <HotToaster position="top-right" />
      </body>
    </html>
  )
}
