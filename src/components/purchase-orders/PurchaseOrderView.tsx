import { useState } from 'react'
import { format } from 'date-fns'
import { IPurchaseOrder } from '@/types/purchase-order'
import { ISupplier } from '@/models/Supplier'

type Status = 'Draft' | 'Pending' | 'Approved' | 'Rejected' | 'Completed'

interface PurchaseOrderViewProps {
  purchaseOrder: Omit<IPurchaseOrder, 'vendor'> & { 
    vendor: ISupplier
    materials: Array<{
      name: string
      description: string
      quantity: number
      unit: string
      baseAmount: number
      gstPercentage: number
      totalAmount: number
    }>
    status: Status
    division: string
    poDate: Date
    deliveryDate: Date
    amountWithGst: number
    advancePercentage: number
    advanceAmount: number
    paymentTerm: string
    notificationSettings?: {
      emailNotifications: boolean
      notifyVendor: boolean
      additionalEmails?: string[]
    }
  }
  onStatusChange?: (newStatus: Status, comment?: string) => Promise<void>
  onEdit?: () => void
  isUpdating?: boolean
  hideSections?: string[]
}

const STATUS_TRANSITIONS: Record<Status, Status[]> = {
  Draft: ['Pending'],
  Pending: ['Approved', 'Rejected'],
  Approved: ['Completed'],
  Rejected: [],
  Completed: [],
} as const

const STATUS_COLORS: Record<Status, string> = {
  Draft: 'bg-gray-100 text-gray-800',
  Pending: 'bg-yellow-100 text-yellow-800',
  Approved: 'bg-green-100 text-green-800',
  Rejected: 'bg-red-100 text-red-800',
  Completed: 'bg-blue-100 text-blue-800',
} as const

export default function PurchaseOrderView({
  purchaseOrder: po,
  onStatusChange,
  onEdit,
  isUpdating,
  hideSections = [],
}: PurchaseOrderViewProps) {
  const [isChangingStatus, setIsChangingStatus] = useState(false)
  const [comment, setComment] = useState('')
  const [selectedStatus, setSelectedStatus] = useState<Status | null>(null)

  const handleStatusSubmit = async (e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.preventDefault()
    if (!selectedStatus || !onStatusChange) return
    
    try {
      setIsChangingStatus(true)
      await onStatusChange(selectedStatus, comment)
      setComment('')
      setSelectedStatus(null)
    } catch (error) {
      console.error('Error updating status:', error)
    } finally {
      setIsChangingStatus(false)
    }
  }

  const shouldShowSection = (sectionName: string) => {
    return !hideSections.includes(sectionName);
  };

  const allSectionsHidden = hideSections.length === 5; // All sections are hidden

  return (
    <div className="bg-white shadow rounded-lg">
      {/* Header - Only show if not all sections are hidden */}
      {!allSectionsHidden && (
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-800">
              Purchase Order: {po.poNo}
            </h2>
            <div className="flex items-center space-x-4">
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                  STATUS_COLORS[po.status as keyof typeof STATUS_COLORS]
                }`}
              >
                {po.status}
              </span>
              {onEdit && po.status === 'Draft' && (
                <button
                  onClick={onEdit}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                >
                  Edit
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Content */}
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Basic Information */}
          {shouldShowSection('basicInformation') && (
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Basic Information
              </h3>
              <dl className="grid grid-cols-1 gap-4">
                <div>
                  <dt className="text-sm font-medium text-gray-500">PO Date</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {format(new Date(po.poDate), 'dd/MM/yyyy')}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Division</dt>
                  <dd className="mt-1 text-sm text-gray-900">{po.division}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">
                    Delivery Date
                  </dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {format(new Date(po.deliveryDate), 'dd/MM/yyyy')}
                  </dd>
                </div>
              </dl>
            </div>
          )}

          {/* Vendor Information */}
          {shouldShowSection('vendorInformation') && (
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Vendor Information
              </h3>
              <dl className="grid grid-cols-1 gap-4">
                <div>
                  <dt className="text-sm font-medium text-gray-500">Vendor Name</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {po.vendor.vendorName}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Address</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {po.vendor.address}
                    <br />
                    {po.vendor.city}, {po.vendor.state}
                    <br />
                    {po.vendor.country}
                  </dd>
                </div>
                {po.vendor.contactPersons[0] && (
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Contact</dt>
                    <dd className="mt-1 text-sm text-gray-900">
                      {po.vendor.contactPersons[0].name}
                      <br />
                      {po.vendor.contactPersons[0].email}
                      <br />
                      {po.vendor.contactPersons[0].phone}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          )}

          {/* Materials and Amount */}
          {shouldShowSection('materialsAndAmount') && (
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Materials and Amount
              </h3>
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead>
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Material</th>
                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Unit</th>
                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Total Base Amount</th>
                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">GST %</th>
                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Total Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {po.materials.map((material, index) => (
                        <tr key={index}>
                          <td className="px-4 py-2 text-sm text-gray-900">{material.description}</td>
                          <td className="px-4 py-2 text-sm text-gray-900 text-right">{material.quantity}</td>
                          <td className="px-4 py-2 text-sm text-gray-900 text-right">{material.unit}</td>
                          <td className="px-4 py-2 text-sm text-gray-900 text-right">
                            {material.baseAmount.toLocaleString('en-IN', {
                              style: 'currency',
                              currency: 'INR',
                            })}
                          </td>
                          <td className="px-4 py-2 text-sm text-gray-900 text-right">{material.gstPercentage}%</td>
                          <td className="px-4 py-2 text-sm text-gray-900 text-right">
                            {material.totalAmount.toLocaleString('en-IN', {
                              style: 'currency',
                              currency: 'INR',
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <dl className="mt-4 space-y-2">
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Amount with GST</dt>
                    <dd className="mt-1 text-sm text-gray-900">
                      {po.amountWithGst.toLocaleString('en-IN', {
                        style: 'currency',
                        currency: 'INR',
                      })}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">
                      Advance Amount ({po.advancePercentage}%)
                    </dt>
                    <dd className="mt-1 text-sm text-gray-900">
                      {po.advanceAmount.toLocaleString('en-IN', {
                        style: 'currency',
                        currency: 'INR',
                      })}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          )}

          {/* Payment Terms */}
          {shouldShowSection('paymentTerms') && (
            <div className="md:col-span-2">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Payment Terms
              </h3>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-900">{po.paymentTerm}</p>
              </div>
            </div>
          )}

          {/* Notification Settings */}
          {shouldShowSection('notificationSettings') && (
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Notification Settings
              </h3>
              <div className="bg-gray-50 rounded-lg p-4">
                <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <dt className="text-sm font-medium text-gray-500">
                      Email Notifications
                    </dt>
                    <dd className="mt-1 text-sm text-gray-900">
                      {po.notificationSettings?.emailNotifications ? 'Yes' : 'No'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">
                      Notify Vendor
                    </dt>
                    <dd className="mt-1 text-sm text-gray-900">
                      {po.notificationSettings?.notifyVendor ? 'Yes' : 'No'}
                    </dd>
                  </div>
                  {po.notificationSettings?.additionalEmails && po.notificationSettings.additionalEmails.length > 0 && (
                    <div className="md:col-span-2">
                      <dt className="text-sm font-medium text-gray-500">
                        Additional Recipients
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900">
                        {po.notificationSettings.additionalEmails.join(', ')}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>
          )}
        </div>

        {/* Status Update */}
        {STATUS_TRANSITIONS[po.status as keyof typeof STATUS_TRANSITIONS]?.length > 0 && (
          <div className="mt-8 border-t border-gray-200 pt-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Update Status
            </h3>
            <div className="space-y-4">
              <div className="flex items-center space-x-4">
                <select
                  value={selectedStatus || ''}
                  onChange={(e) => setSelectedStatus(e.target.value as Status | null)}
                  disabled={isUpdating || isChangingStatus}
                  className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md disabled:opacity-50"
                >
                  <option value="">Select new status</option>
                  {STATUS_TRANSITIONS[po.status as keyof typeof STATUS_TRANSITIONS].map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleStatusSubmit}
                  disabled={!selectedStatus || isUpdating || isChangingStatus}
                  className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
                >
                  {(isUpdating || isChangingStatus) ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Updating...
                    </>
                  ) : (
                    'Update Status'
                  )}
                </button>
              </div>
              <div>
                <label
                  htmlFor="comment"
                  className="block text-sm font-medium text-gray-700"
                >
                  Comment (optional)
                </label>
                <textarea
                  id="comment"
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  disabled={isUpdating || isChangingStatus}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                  placeholder="Add a comment about this status change..."
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
} 