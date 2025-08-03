import { Fragment, useEffect } from 'react'
import { Dialog, Transition } from '@headlessui/react'
import { TruckIcon, XMarkIcon } from '@heroicons/react/24/outline'
import LoadingSpinner from '@/components/common/LoadingSpinner'
import { format } from 'date-fns'
import Modal from '@/components/common/Modal'

interface PendingDelivery {
  poNumber: string
  supplier: string
  expectedDate: string
  status: string
  items: Array<{
    name: string
    message: string
  }>
}

interface PendingDeliveriesModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  deliveries: PendingDelivery[]
  isLoading: boolean
}

export default function PendingDeliveriesModal({
  isOpen,
  onClose,
  title,
  deliveries,
  isLoading
}: PendingDeliveriesModalProps) {
  const renderDeliveryRow = (delivery: PendingDelivery, index: number) => (
    <tr key={index} className="hover:bg-gray-50">
      <td className="px-4 py-3 text-sm text-gray-900 whitespace-nowrap">
        {delivery.poNumber}
      </td>
      <td className="px-4 py-3 text-sm text-gray-900 whitespace-nowrap">
        {delivery.supplier}
      </td>
      <td className="px-4 py-3 text-sm text-gray-900 whitespace-nowrap">
        {format(new Date(delivery.expectedDate), 'MMM d, yyyy')}
      </td>
      <td className="px-4 py-3 text-sm text-gray-900 whitespace-nowrap">
        {delivery.status}
      </td>
      <td className="px-4 py-3 text-sm text-gray-900">
        <ul className="list-disc list-inside">
          {delivery.items.map((item, itemIndex) => (
            <li key={itemIndex} className="whitespace-normal">
              <span className="font-medium">{item.name}:</span> {item.message}
            </li>
          ))}
        </ul>
      </td>
    </tr>
  )

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" />
      <div className="fixed inset-0 z-10 overflow-y-auto">
        <div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
          <div className="relative transform overflow-hidden rounded-lg bg-white text-left shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-6xl">
            <div className="bg-white px-4 pb-4 pt-5 sm:p-6 sm:pb-4">
              <div className="sm:flex sm:items-start">
                <div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left w-full">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold leading-6 text-gray-900">
                      {title}
                    </h3>
                    <button
                      onClick={onClose}
                      className="text-gray-500 hover:text-gray-700"
                    >
                      <XMarkIcon className="h-6 w-6" />
                    </button>
                  </div>
                  {isLoading ? (
                    <div className="flex justify-center items-center h-32">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                    </div>
                  ) : deliveries.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                              PO Number
                            </th>
                            <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                              Supplier
                            </th>
                            <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                              Expected Date
                            </th>
                            <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                              Status
                            </th>
                            <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Items
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {deliveries.map(renderDeliveryRow)}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      No {title.toLowerCase()} found
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  )
}