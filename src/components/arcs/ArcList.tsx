'use client'

import { useState } from 'react'
import { format } from 'date-fns'
import { PencilIcon, TrashIcon, EyeIcon, DocumentIcon } from '@heroicons/react/24/outline'
import { IARC } from '@/models/Arc'
import DeleteConfirmationModal from '@/components/common/DeleteConfirmationModal'

interface ArcListProps {
  arcs: IARC[]
  onEdit?: (arc: IARC) => void
  onDelete?: (arc: IARC) => void
  onUndoDelete?: (arc: IARC) => void
  onView?: (arc: IARC) => void
}

export default function ArcList({
  arcs = [],
  onEdit,
  onDelete,
  onUndoDelete,
  onView,
}: ArcListProps) {
  const [isDeleting, setIsDeleting] = useState(false)
  const [arcToDelete, setArcToDelete] = useState<IARC | null>(null)

  const handleDeleteClick = (arc: IARC) => {
    setArcToDelete(arc)
  }

  const handleDeleteConfirm = async () => {
    if (arcToDelete && onDelete) {
      setIsDeleting(true)
      try {
        await onDelete(arcToDelete)
      } finally {
        setIsDeleting(false)
        setArcToDelete(null)
      }
    }
  }

  const getAttachmentUrl = (url?: string) => {
    if (!url) return '';
    // If it's already an absolute URL, return as is
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    // Otherwise, assume it's a relative path and prepend the base URL
    return `${window.location.origin}${url}`;
  };

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead>
            <tr>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-16">
                S.No
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Item Group
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Created Date
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Attachment
              </th>
              <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider w-32">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {arcs.map((arc, index) => (
              <tr key={arc._id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {index + 1}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900">
                    {arc.materialGroup}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {format(new Date(arc.createdAt || arc.validFrom), 'MMM d, yyyy')}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {arc.attachmentUrl ? (
                    <a 
                      href={getAttachmentUrl(arc.attachmentUrl)}
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-center text-indigo-600 hover:text-indigo-900"
                      download={arc.attachmentName}
                    >
                      <DocumentIcon className="h-4 w-4 mr-1" />
                      <span className="truncate max-w-[200px]">
                        {arc.attachmentName || 'Download'}
                      </span>
                    </a>
                  ) : (
                    <span className="text-gray-400">-</span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <div className="flex justify-end space-x-2">
                    <button
                      onClick={() => {
                        console.log('Arc being passed to onView:', arc);
                        onView?.(arc);
                      }}
                      className="inline-flex items-center p-1 border border-transparent rounded-full shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                      title="View ARC"
                    >
                      <EyeIcon className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      onClick={() => onEdit?.(arc)}
                      className="inline-flex items-center p-1 border border-gray-300 rounded-full shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                      title="Edit ARC"
                    >
                      <PencilIcon className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      onClick={() => handleDeleteClick(arc)}
                      className="inline-flex items-center p-1 border border-transparent rounded-full shadow-sm text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                      title="Delete ARC"
                    >
                      <TrashIcon className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {arcs.length === 0 && (
          <div className="text-center py-12">
            <DocumentIcon
              className="mx-auto h-12 w-12 text-gray-400"
              aria-hidden="true"
            />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No ARCs</h3>
            <p className="mt-1 text-sm text-gray-500">
              Get started by creating a new ARC.
            </p>
          </div>
        )}
      </div>

      <DeleteConfirmationModal
        isOpen={!!arcToDelete}
        onClose={() => setArcToDelete(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete ARC"
        message="Are you sure you want to delete this ARC? This action cannot be undone."
        isDeleting={isDeleting}
      />
    </div>
  )
}
