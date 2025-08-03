import { ISupplier } from '@/models/Supplier'
import {
  UserGroupIcon,
  HomeIcon,
  ChartBarIcon,
  DocumentTextIcon,
} from '@heroicons/react/24/outline'

interface StatItem {
  name: string;
  value: number;
  icon: React.ElementType;
  change?: string;
  changeType?: 'positive' | 'negative' | 'neutral';
}

interface SupplierStatsProps {
  suppliers: ISupplier[] | undefined | null;
}

export default function SupplierStats({ suppliers = [] }: SupplierStatsProps) {
  // Calculate stats with null checks
  const totalSuppliers = suppliers?.length ?? 0

  // Count total contact persons from the contactPersons array
  const totalContactPersons = suppliers?.reduce((count, supplier) => 
    count + (supplier.contactPersons?.length ?? 0), 0) ?? 0

  // Get unique cities, handling undefined/null cases
  const uniqueCities = new Set(
    suppliers?.filter(s => s?.city).map(s => s.city)
  ).size

  // Get unique material types, handling undefined/null cases
  const uniqueMaterialTypes = new Set(
    suppliers?.flatMap(s => s?.typeOfMaterialSupply ?? [])
  ).size

  const stats: StatItem[] = [
    {
      name: 'Total Suppliers',
      value: totalSuppliers,
      icon: UserGroupIcon,
      change: '+4.75%',
      changeType: 'positive',
    },
    {
      name: 'Contact Persons',
      value: totalContactPersons,
      icon: HomeIcon,
      change: '+54.02%',
      changeType: 'positive',
    },
    {
      name: 'Cities Covered',
      value: uniqueCities,
      icon: ChartBarIcon,
      change: '+12.05%',
      changeType: 'positive',
    },
    {
      name: 'Material Types',
      value: uniqueMaterialTypes,
      icon: DocumentTextIcon,
      change: '+28.14%',
      changeType: 'positive',
    },
  ]

  return (
    <div>
      <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((item) => (
          <div
            key={item.name}
            className="relative overflow-hidden rounded-lg bg-white px-4 pb-12 pt-5 shadow sm:px-6 sm:pt-6"
          >
            <dt>
              <div className="absolute rounded-md bg-primary-500 p-3">
                <item.icon className="h-6 w-6 text-white" aria-hidden="true" />
              </div>
              <p className="ml-16 truncate text-sm font-medium text-gray-500">
                {item.name}
              </p>
            </dt>
            <dd className="ml-16 flex items-baseline pb-6 sm:pb-7">
              <p className="text-2xl font-semibold text-gray-900">
                {item.value}
              </p>
              <p
                className={`ml-2 flex items-baseline text-sm font-semibold ${
                  item.changeType === 'positive'
                    ? 'text-green-600'
                    : 'text-red-600'
                }`}
              >
                {item.change}
              </p>
              <div className="absolute inset-x-0 bottom-0 bg-gray-50 px-4 py-4 sm:px-6">
                <div className="text-sm text-gray-500">
                  {item.value} {item.name.toLowerCase()}
                </div>
              </div>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}