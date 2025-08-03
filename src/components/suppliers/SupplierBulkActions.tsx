import { Fragment, useState, useRef } from 'react'
import { Menu, Transition } from '@headlessui/react'
import {
  ChevronDownIcon,
  DocumentArrowDownIcon,
  DocumentArrowUpIcon,
  TrashIcon,
  EnvelopeIcon,
} from '@heroicons/react/24/outline'
import { ISupplier } from '@/models/Supplier'

interface SupplierBulkActionsProps {
  selectedSuppliers: ISupplier[]
  onExport: () => void
  onImport: (file: File) => Promise<void>
  onDelete: () => Promise<void>
  onEmailAll: () => void
}

export default function SupplierBulkActions({
  selectedSuppliers,
  onExport,
  onImport,
  onDelete,
  onEmailAll,
}: SupplierBulkActionsProps) {
  const [isImporting, setIsImporting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleImportClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      setIsImporting(true)
      try {
        await onImport(file)
      } finally {
        setIsImporting(false)
        // Reset file input
        event.target.value = ''
      }
    }
  }

  return (
    <div className="flex items-center space-x-4">
      <span className="text-sm text-gray-700">
        {selectedSuppliers.length} supplier(s) selected
      </span>

      <Menu as="div" className="relative inline-block text-left">
        <div>
          <Menu.Button className="inline-flex items-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50">
            Bulk Actions
            <ChevronDownIcon
              className="-mr-1 ml-1.5 h-5 w-5 text-gray-400"
              aria-hidden="true"
            />
          </Menu.Button>
        </div>

        <Transition
          as={Fragment}
          enter="transition ease-out duration-100"
          enterFrom="transform opacity-0 scale-95"
          enterTo="transform opacity-100 scale-100"
          leave="transition ease-in duration-75"
          leaveFrom="transform opacity-100 scale-100"
          leaveTo="transform opacity-0 scale-95"
        >
          <Menu.Items className="absolute right-0 z-10 mt-2 w-56 origin-top-right rounded-md bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
            <div className="py-1">
              <Menu.Item>
                {({ active }) => (
                  <button
                    onClick={onExport}
                    className={`${
                      active ? 'bg-gray-100' : ''
                    } flex w-full items-center px-4 py-2 text-sm text-gray-700`}
                  >
                    <DocumentArrowDownIcon
                      className="mr-3 h-5 w-5 text-gray-400"
                      aria-hidden="true"
                    />
                    Export Selected
                  </button>
                )}
              </Menu.Item>

              <Menu.Item>
                {({ active }) => (
                  <button
                    onClick={handleImportClick}
                    className={`${
                      active ? 'bg-gray-100' : ''
                    } flex w-full items-center px-4 py-2 text-sm text-gray-700 ${
                      isImporting ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                    disabled={isImporting}
                  >
                    <DocumentArrowUpIcon
                      className="mr-3 h-5 w-5 text-gray-400"
                      aria-hidden="true"
                    />
                    {isImporting ? 'Importing...' : 'Import Suppliers'}
                  </button>
                )}
              </Menu.Item>

              {selectedSuppliers.length > 0 && (
                <>
                  <Menu.Item>
                    {({ active }) => (
                      <button
                        onClick={onEmailAll}
                        className={`${
                          active ? 'bg-gray-100' : ''
                        } flex w-full items-center px-4 py-2 text-sm text-gray-700`}
                      >
                        <EnvelopeIcon
                          className="mr-3 h-5 w-5 text-gray-400"
                          aria-hidden="true"
                        />
                        Email Selected
                      </button>
                    )}
                  </Menu.Item>

                  <Menu.Item>
                    {({ active }) => (
                      <button
                        onClick={onDelete}
                        className={`${
                          active ? 'bg-gray-100' : ''
                        } flex w-full items-center px-4 py-2 text-sm text-red-700`}
                      >
                        <TrashIcon
                          className="mr-3 h-5 w-5 text-red-400"
                          aria-hidden="true"
                        />
                        Delete Selected
                      </button>
                    )}
                  </Menu.Item>
                </>
              )}
            </div>
          </Menu.Items>
        </Transition>
      </Menu>

      {/* Hidden file input for import */}
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        accept=".csv,.xlsx"
        onChange={handleFileChange}
      />
    </div>
  )
} 