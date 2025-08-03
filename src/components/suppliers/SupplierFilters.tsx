import { Fragment, useState } from 'react'
import { Dialog, Disclosure, Transition } from '@headlessui/react'
import {
  XMarkIcon,
  ChevronUpDownIcon,
} from '@heroicons/react/24/outline'
const FilterIcon = ChevronUpDownIcon;

import { ISupplier } from '@/models/Supplier'

interface FilterOption {
  value: string
  label: string
  count: number
}

interface FilterSection {
  id: string
  name: string
  options: FilterOption[]
}

export interface SupplierFiltersProps {
  suppliers?: ISupplier[];
  onFilterChange: (filters: Record<string, string[]>) => void;
}

export default function SupplierFilters({
  suppliers,
  onFilterChange,
}: SupplierFiltersProps) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const [selectedFilters, setSelectedFilters] = useState<Record<string, string[]>>(
    {}
  )

  // Generate filter sections based on supplier data
  const filterSections: FilterSection[] = [
    {
      id: 'status',
      name: 'Status',
      options: Array.from(new Set(suppliers?.map((s) => s.status || 'active'))).map(
        (status) => ({
          value: status,
          label: status === 'active' ? 'Active' : 'Inactive',
          count: suppliers?.filter((s) => (s.status || 'active') === status).length || 0,
        })
      ),
    },
    {
      id: 'city',
      name: 'City',
      options: Array.from(
        new Set(suppliers?.map((s) => s.city).filter(Boolean) as string[])
      ).map((city) => ({
        value: city,
        label: city,
        count: suppliers?.filter((s) => s.city === city).length || 0,
      })),
    },
    {
      id: 'state',
      name: 'State',
      options: Array.from(
        new Set(suppliers?.map((s) => s.state).filter(Boolean) as string[])
      ).map((state) => ({
        value: state,
        label: state,
        count: suppliers?.filter((s) => s.state === state).length || 0,
      })),
    },
  ]

  const handleFilterChange = (sectionId: string, value: string) => {
    const newFilters = { ...selectedFilters }
    if (!newFilters[sectionId]) {
      newFilters[sectionId] = []
    }

    const index = newFilters[sectionId].indexOf(value)
    if (index === -1) {
      newFilters[sectionId].push(value)
    } else {
      newFilters[sectionId].splice(index, 1)
    }

    if (newFilters[sectionId].length === 0) {
      delete newFilters[sectionId]
    }

    setSelectedFilters(newFilters)
    onFilterChange(newFilters)
  }

  return (
    <div className="bg-white">
      {/* Mobile filter dialog */}
      <Transition.Root show={mobileFiltersOpen} as={Fragment}>
        <Dialog
          as="div"
          className="relative z-40 lg:hidden"
          onClose={setMobileFiltersOpen}
        >
          <Transition.Child
            as={Fragment}
            enter="transition-opacity ease-linear duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="transition-opacity ease-linear duration-300"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black bg-opacity-25" />
          </Transition.Child>

          <div className="fixed inset-0 z-40 flex">
            <Transition.Child
              as={Fragment}
              enter="transition ease-in-out duration-300 transform"
              enterFrom="translate-x-full"
              enterTo="translate-x-0"
              leave="transition ease-in-out duration-300 transform"
              leaveFrom="translate-x-0"
              leaveTo="translate-x-full"
            >
              <Dialog.Panel className="relative ml-auto flex h-full w-full max-w-xs flex-col overflow-y-auto bg-white py-4 pb-12 shadow-xl">
                <div className="flex items-center justify-between px-4">
                  <h2 className="text-lg font-medium text-gray-900">Filters</h2>
                  <button
                    type="button"
                    className="-mr-2 flex h-10 w-10 items-center justify-center rounded-md bg-white p-2 text-gray-400"
                    onClick={() => setMobileFiltersOpen(false)}
                  >
                    <span className="sr-only">Close menu</span>
                    <XMarkIcon className="h-6 w-6" aria-hidden="true" />
                  </button>
                </div>

                {/* Filters */}
                <form className="mt-4 border-t border-gray-200">
                  {filterSections.map((section) => (
                    <Disclosure
                      as="div"
                      key={section.id}
                      className="border-t border-gray-200 px-4 py-6"
                      defaultOpen={true}
                    >
                      {({ open }) => (
                        <>
                          <h3 className="-mx-2 -my-3 flow-root">
                            <Disclosure.Button className="flex w-full items-center justify-between bg-white px-2 py-3 text-gray-400 hover:text-gray-500">
                              <span className="font-medium text-gray-900">
                                {section.name}
                              </span>
                              <span className="ml-6 flex items-center">
                                <ChevronUpDownIcon
                                  className={`h-5 w-5 transform ${
                                    open ? 'rotate-180' : 'rotate-0'
                                  }`}
                                  aria-hidden="true"
                                />
                              </span>
                            </Disclosure.Button>
                          </h3>
                          <Disclosure.Panel className="pt-6">
                            <div className="space-y-6">
                              {section.options.map((option, optionIdx) => (
                                <div key={option.value} className="flex items-center">
                                  <input
                                    id={`filter-mobile-${section.id}-${optionIdx}`}
                                    name={`${section.id}[]`}
                                    defaultValue={option.value}
                                    type="checkbox"
                                    defaultChecked={selectedFilters[section.id]?.includes(
                                      option.value
                                    )}
                                    onChange={() =>
                                      handleFilterChange(section.id, option.value)
                                    }
                                    className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                                  />
                                  <label
                                    htmlFor={`filter-mobile-${section.id}-${optionIdx}`}
                                    className="ml-3 text-sm text-gray-600"
                                  >
                                    {option.label} ({option.count})
                                  </label>
                                </div>
                              ))}
                            </div>
                          </Disclosure.Panel>
                        </>
                      )}
                    </Disclosure>
                  ))}
                </form>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </Dialog>
      </Transition.Root>

      {/* Desktop filter dialog */}
      <div>
        {/* Mobile filter button */}
        <div className="flex lg:hidden">
          <button
            type="button"
            className="text-gray-400 hover:text-gray-500 sm:ml-6"
            onClick={() => setMobileFiltersOpen(true)}
          >
            <span className="sr-only">Filters</span>
            <FilterIcon className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Desktop filters */}
        <div className="hidden lg:block">
          <form className="space-y-10">
            {filterSections.map((section) => (
              <div key={section.id}>
                <h3 className="flow-root font-medium text-gray-900">
                  <Disclosure defaultOpen={true}>
                    {({ open }) => (
                      <>
                        <Disclosure.Button className="flex w-full items-center justify-between text-left text-gray-400 hover:text-gray-500">
                          <span className="font-medium text-gray-900">
                            {section.name}
                          </span>
                          <span className="ml-6 flex items-center">
                            <ChevronUpDownIcon
                              className={`h-5 w-5 transform ${
                                open ? 'rotate-180' : 'rotate-0'
                              }`}
                              aria-hidden="true"
                            />
                          </span>
                        </Disclosure.Button>
                        <Disclosure.Panel className="pt-6">
                          <div className="space-y-4">
                            {section.options.map((option, optionIdx) => (
                              <div key={option.value} className="flex items-center">
                                <input
                                  id={`filter-${section.id}-${optionIdx}`}
                                  name={`${section.id}[]`}
                                  defaultValue={option.value}
                                  type="checkbox"
                                  checked={selectedFilters[section.id]?.includes(
                                    option.value
                                  )}
                                  onChange={() =>
                                    handleFilterChange(section.id, option.value)
                                  }
                                  className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                                />
                                <label
                                  htmlFor={`filter-${section.id}-${optionIdx}`}
                                  className="ml-3 text-sm text-gray-600"
                                >
                                  {option.label} ({option.count})
                                </label>
                              </div>
                            ))}
                          </div>
                        </Disclosure.Panel>
                      </>
                    )}
                  </Disclosure>
                </h3>
              </div>
            ))}
          </form>
        </div>
      </div>
    </div>
  )
}