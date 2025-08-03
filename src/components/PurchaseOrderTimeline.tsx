import React from 'react'
import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import type { IPurchaseOrderHistory } from '../models/PurchaseOrderHistory'
import type { IUser } from '../models/User'
import mongoose from 'mongoose'

interface Props {
  purchaseOrderId: string
}

const statusColors = {
  Draft: 'bg-gray-500',
  Pending: 'bg-yellow-500',
  Approved: 'bg-green-500',
  Rejected: 'bg-red-500',
  Completed: 'bg-purple-500',
} as const

function isUser(value: mongoose.Types.ObjectId | IUser): value is IUser {
  return (value as IUser).name !== undefined
}

export default function PurchaseOrderTimeline({ purchaseOrderId }: Props) {
  const [history, setHistory] = useState<IPurchaseOrderHistory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        setLoading(true)
        setError(null)
        const response = await fetch(`/api/purchase-orders/${purchaseOrderId}/status`)
        if (!response.ok) {
          throw new Error('Failed to fetch history')
        }
        const data = await response.json()
        setHistory(data)
      } catch (error) {
        console.error('Error fetching PO history:', error)
        setError('Failed to load status history')
      } finally {
        setLoading(false)
      }
    }

    fetchHistory()
  }, [purchaseOrderId])

  if (loading) {
    return (
      <div className="animate-pulse">
        <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex gap-4">
              <div className="w-2 h-2 bg-gray-200 rounded-full mt-2"></div>
              <div className="flex-1">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-md bg-red-50 p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg
              className="h-5 w-5 text-red-400"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-red-800">Error</h3>
            <div className="mt-2 text-sm text-red-700">
              <p>{error}</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (history.length === 0) {
    return (
      <div className="text-center py-4">
        <p className="text-sm text-gray-500">No status changes recorded yet.</p>
      </div>
    )
  }

  return (
    <div className="flow-root">
      <h3 className="text-lg font-medium text-gray-900 mb-4">Status History</h3>
      <ul role="list" className="-mb-8">
        {history.map((item, itemIdx) => (
          <li key={item._id.toString()}>
            <div className="relative pb-8">
              {itemIdx !== history.length - 1 ? (
                <span
                  className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200"
                  aria-hidden="true"
                />
              ) : null}
              <div className="relative flex space-x-3">
                <div>
                  <span
                    className={`h-8 w-8 rounded-full flex items-center justify-center ring-8 ring-white ${
                      statusColors[item.newStatus]
                    }`}
                  >
                    <span className="text-white text-sm font-medium">
                      {item.newStatus.charAt(0)}
                    </span>
                  </span>
                </div>
                <div className="flex min-w-0 flex-1 justify-between space-x-4 pt-1.5">
                  <div>
                    <p className="text-sm text-gray-500">
                      Changed from{' '}
                      <span className="font-medium">
                        {item.previousStatus || 'New'}
                      </span>{' '}
                      to{' '}
                      <span className="font-medium">{item.newStatus}</span>
                      {item.comment && (
                        <>
                          <br />
                          <span className="text-gray-400">{item.comment}</span>
                        </>
                      )}
                    </p>
                  </div>
                  <div className="whitespace-nowrap text-right text-sm text-gray-500">
                    <p>{format(new Date(item.changedAt), 'MMM d, yyyy')}</p>
                    <p className="text-xs text-gray-400">
                      by {isUser(item.changedBy) ? item.changedBy.name : 'Unknown'}
                    </p>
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