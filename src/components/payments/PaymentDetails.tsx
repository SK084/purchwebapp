'use client'

import { Fragment } from 'react'
import { Dialog, Transition } from '@headlessui/react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { format } from 'date-fns'
import PaymentStatusBadge from './PaymentStatusBadge'
import PaymentTypeBadge from './PaymentTypeBadge'
import PaymentMethodBadge from './PaymentMethodBadge'

interface Payment {
  _id: string
  purchaseOrderId: {
    poNo: string
    customPoNo?: string
  }
  vendorId: {
    name: string
  }
  paymentType: 'advance' | 'partial' | 'final'
  amount: number
  balanceAmount?: number
  paymentDate: string
  status: 'pending' | 'partial' | 'paid'
  paymentMethod?: string
  referenceNumber?: string
  remarks?: string
}

interface PaymentDetailsProps {
  payment: Payment | null
  isOpen: boolean
  onClose: () => void
}

export default function PaymentDetails({ payment, isOpen, onClose }: PaymentDetailsProps) {
  if (!payment) return null

  return (
    <Transition.Root show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" />
        </Transition.Child>

        <div className="fixed inset-0 z-10 overflow-y-auto">
          <div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
              enterTo="opacity-100 translate-y-0 sm:scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 translate-y-0 sm:scale-100"
              leaveTo="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
            >
              <Dialog.Panel className="relative transform overflow-hidden rounded-lg bg-white px-4 pb-4 pt-5 text-left shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg sm:p-6">
                <div className="absolute right-0 top-0 hidden pr-4 pt-4 sm:block">
                  <button
                    type="button"
                    className="rounded-md bg-white text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                    onClick={onClose}
                  >
                    <span className="sr-only">Close</span>
                    <XMarkIcon className="h-6 w-6" aria-hidden="true" />
                  </button>
                </div>
                <div className="sm:flex sm:items-start">
                  <div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left w-full">
                    <Dialog.Title as="h3" className="text-base font-semibold leading-6 text-gray-900">
                      Payment Details
                    </Dialog.Title>
                    <div className="mt-4 space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm font-medium text-gray-500">PO Number</p>
                          <p className="mt-1 text-sm text-gray-900">
                            {payment.purchaseOrderId.customPoNo || payment.purchaseOrderId.poNo}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-500">Vendor</p>
                          <p className="mt-1 text-sm text-gray-900">{payment.vendorId.name}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-500">Payment Date</p>
                          <p className="mt-1 text-sm text-gray-900">
                            {format(new Date(payment.paymentDate), 'dd MMM yyyy')}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-500">Amount</p>
                          <p className="mt-1 text-sm text-gray-900">₹{payment.amount.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-500">Payment Type</p>
                          <div className="mt-1">
                            <PaymentTypeBadge type={payment.paymentType} />
                          </div>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-500">Status</p>
                          <div className="mt-1">
                            <PaymentStatusBadge status={payment.status} />
                          </div>
                        </div>
                        {payment.paymentMethod && (
                          <div>
                            <p className="text-sm font-medium text-gray-500">Payment Method</p>
                            <div className="mt-1">
                              <PaymentMethodBadge method={payment.paymentMethod} />
                            </div>
                          </div>
                        )}
                        {payment.referenceNumber && (
                          <div>
                            <p className="text-sm font-medium text-gray-500">Reference Number</p>
                            <p className="mt-1 text-sm text-gray-900">{payment.referenceNumber}</p>
                          </div>
                        )}
                      </div>
                      {payment.remarks && (
                        <div>
                          <p className="text-sm font-medium text-gray-500">Remarks</p>
                          <p className="mt-1 text-sm text-gray-900">{payment.remarks}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition.Root>
  )
} 