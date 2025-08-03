'use client'

import { format } from 'date-fns'
import {
  CheckCircleIcon,
  ClockIcon,
  CurrencyDollarIcon,
  ExclamationCircleIcon,
  UserIcon,
} from '@heroicons/react/24/outline'

interface TimelineEvent {
  id: string
  type: 'status_change' | 'payment' | 'comment' | 'reminder'
  title: string
  description?: string
  date: string
  user?: {
    name: string
    email: string
  }
  amount?: number
  status?: 'pending' | 'partial' | 'paid'
}

interface PaymentTimelineProps {
  events: TimelineEvent[]
  className?: string
}

export default function PaymentTimeline({ events, className = '' }: PaymentTimelineProps) {
  const getEventIcon = (event: TimelineEvent) => {
    switch (event.type) {
      case 'status_change':
        return event.status === 'paid' ? (
          <CheckCircleIcon className="h-5 w-5 text-green-500" aria-hidden="true" />
        ) : event.status === 'partial' ? (
          <ExclamationCircleIcon className="h-5 w-5 text-yellow-500" aria-hidden="true" />
        ) : (
          <ClockIcon className="h-5 w-5 text-gray-400" aria-hidden="true" />
        )
      case 'payment':
        return <CurrencyDollarIcon className="h-5 w-5 text-blue-500" aria-hidden="true" />
      case 'reminder':
        return <ClockIcon className="h-5 w-5 text-orange-500" aria-hidden="true" />
      default:
        return <UserIcon className="h-5 w-5 text-gray-400" aria-hidden="true" />
    }
  }

  return (
    <div className={`flow-root ${className}`}>
      <ul role="list" className="-mb-8">
        {events.map((event, eventIdx) => (
          <li key={event.id}>
            <div className="relative pb-8">
              {eventIdx !== events.length - 1 ? (
                <span
                  className="absolute left-4 top-4 -ml-px h-full w-0.5 bg-gray-200"
                  aria-hidden="true"
                />
              ) : null}
              <div className="relative flex space-x-3">
                <div>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-50 ring-8 ring-white">
                    {getEventIcon(event)}
                  </span>
                </div>
                <div className="flex min-w-0 flex-1 justify-between space-x-4 pt-1.5">
                  <div>
                    <p className="text-sm text-gray-500">
                      {event.title}
                      {event.user && (
                        <span className="font-medium text-gray-900">
                          {' '}
                          by {event.user.name}
                        </span>
                      )}
                    </p>
                    {event.description && (
                      <p className="mt-0.5 text-sm text-gray-500">{event.description}</p>
                    )}
                    {event.amount && (
                      <p className="mt-0.5 text-sm font-medium text-gray-900">
                        Amount: ₹{event.amount.toLocaleString()}
                      </p>
                    )}
                  </div>
                  <div className="whitespace-nowrap text-right text-sm text-gray-500">
                    <time dateTime={event.date}>
                      {format(new Date(event.date), 'MMM d, yyyy h:mm a')}
                    </time>
                  </div>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
} 