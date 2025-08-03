'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import {
  HomeIcon,
  ShoppingCartIcon,
  TruckIcon,
  UserGroupIcon,
  DocumentTextIcon,
  CurrencyDollarIcon,
  ChartBarIcon,
  ReceiptRefundIcon,
  DocumentDuplicateIcon,
  DocumentIcon,
} from '@heroicons/react/24/outline'
import type { ComponentType } from 'react'

type UserRole = 'admin' | 'user' | 'vendor'

interface NavItem {
  name: string
  href: string
  icon: ComponentType<{ className?: string }>
  roles: UserRole[]
}

interface CustomSession {
  user?: {
    role?: UserRole
  }
}

const navigation: NavItem[] = [
  // Admin routes
  { name: 'Admin Dashboard', href: '/admin', icon: HomeIcon, roles: ['admin'] },
  { name: 'Admin Users', href: '/admin/users', icon: UserGroupIcon, roles: ['admin'] },
  { name: 'Admin Purchase Orders', href: '/admin/purchase-orders', icon: DocumentTextIcon, roles: ['admin'] },
  { name: 'Admin Reports', href: '/admin/reports', icon: ChartBarIcon, roles: ['admin'] },
  // Regular routes
  { name: 'Dashboard', href: '/dashboard', icon: HomeIcon, roles: ['admin', 'user', 'vendor'] },
  { name: 'Suppliers', href: '/suppliers', icon: UserGroupIcon, roles: ['admin', 'user'] },
  { name: 'Purchase Orders', href: '/purchase-orders', icon: ShoppingCartIcon, roles: ['admin', 'user'] },
  { name: 'Proforma Invoice', href: '/invoices', icon: DocumentTextIcon, roles: ['admin', 'vendor'] },
  { name: 'Payments', href: '/payments', icon: CurrencyDollarIcon, roles: ['admin', 'user'] },
  { name: 'Material Dispatch', href: '/dispatch', icon: TruckIcon, roles: ['admin', 'user', 'vendor'] },
  { name: 'Receipts', href: '/receipt', icon: ReceiptRefundIcon, roles: ['admin', 'user'] },
  { name: 'ARCs', href: '/arcs', icon: DocumentIcon, roles: ['admin', 'user'] },
  { name: 'Reports', href: '/reports', icon: ChartBarIcon, roles: ['admin'] },
  { name: 'Weight Calculations', href: '/weight-calculations', icon: DocumentDuplicateIcon, roles: ['admin', 'user', 'vendor'] },
] as const

export default function Sidebar() {
  const pathname = usePathname()
  const { data: session } = useSession() as { data: CustomSession | null }
  const userRole = session?.user?.role || 'user'

  const filteredNavigation = navigation.filter(item => item.roles.includes(userRole as UserRole))

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex flex-1 flex-col overflow-y-auto">
        <nav className="flex-1 space-y-1 px-2 py-4">
          {filteredNavigation.map((item) => {
            const isActive = pathname.startsWith(item.href)
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`
                  group flex items-center px-2 py-2 text-sm font-medium rounded-md
                  ${isActive
                    ? 'bg-gray-100 text-gray-900'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }
                `}
              >
                <item.icon
                  className={`
                    mr-3 h-6 w-6 flex-shrink-0
                    ${isActive
                      ? 'text-gray-500'
                      : 'text-gray-400 group-hover:text-gray-500'
                    }
                  `}
                  aria-hidden="true"
                />
                {item.name}
              </Link>
            )
          })}
        </nav>
      </div>
    </div>
  )
} 