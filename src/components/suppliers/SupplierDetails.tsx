import { ISupplier } from '@/models/Supplier'
import { format } from 'date-fns'
import { 
  HomeIcon, 
  PhoneIcon, 
  EnvelopeIcon,
  BanknotesIcon,
  DocumentIcon,
  UserGroupIcon,
  XMarkIcon,
  CheckIcon
} from '@heroicons/react/24/outline'

// Extended supplier interface for details view
interface DetailableSupplier extends ISupplier {
  address?: string
  city?: string
  state?: string
  country?: string
  additionalInfo?: string
  bankDetails?: {
    accountName?: string
    accountNumber?: string
    bankName?: string
    branchName?: string
    ifscCode?: string
  }
}

interface SupplierDetailsProps {
  supplier: ISupplier
  onEdit?: () => void
  onClose: () => void
}

export default function SupplierDetails({
  supplier,
  onEdit,
  onClose,
}: SupplierDetailsProps) {
  return (
    <div className="max-h-[85vh] overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 bg-white z-10 pb-4 border-b border-gray-200">
        <div className="flex justify-between items-center">
          <div className="flex-1">
            <h2 className="text-2xl font-bold text-gray-900">{supplier.vendorName || supplier.name}</h2>
            <div className="mt-1 flex items-center">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                supplier.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
              }`}>
                {supplier.status || 'active'}
              </span>
              {supplier.vendorType && (
                <span className="ml-2 text-sm text-gray-500">• {supplier.vendorType}</span>
              )}
            </div>
          </div>
          <div className="flex items-center">
            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors mr-6"
              >
                Edit Details
              </button>
            )}
              <button
              type="button"
                onClick={onClose}
              className="inline-flex items-center p-2 border border-gray-300 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors -ml-3"
              >
              <XMarkIcon className="h-5 w-5" />
              </button>
          </div>
        </div>
      </div>
      
      <div className="mt-6 space-y-8">
        {/* Contact Persons Section */}
        {supplier.contactPersons && supplier.contactPersons.length > 0 && (
          <section aria-labelledby="contact-persons-title">
            <div className="flex items-center mb-4">
              <UserGroupIcon className="h-5 w-5 text-gray-400 mr-2" />
              <h3 id="contact-persons-title" className="text-lg font-medium text-gray-900">
                Contact Persons
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {supplier.contactPersons.map((person, index) => (
                <div
                  key={index}
                  className="bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-md transition-shadow"
                >
                  <div className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="text-base font-medium text-gray-900">{person.name}</h4>
                        {person.designation && (
                          <p className="text-sm text-gray-500">{person.designation}</p>
                        )}
                      </div>
                    </div>
                    <div className="mt-4 space-y-2">
                      {person.email && (
                        <a
                          href={`mailto:${person.email}`}
                          className="flex items-center text-sm text-gray-600 hover:text-indigo-600 group"
                        >
                          <EnvelopeIcon className="h-4 w-4 text-gray-400 group-hover:text-indigo-600 mr-2" />
                          {person.email}
                        </a>
                      )}
                      {person.phone && (
                        <a
                          href={`tel:${person.phone}`}
                          className="flex items-center text-sm text-gray-600 hover:text-indigo-600 group"
                        >
                          <PhoneIcon className="h-4 w-4 text-gray-400 group-hover:text-indigo-600 mr-2" />
                          {person.phone}
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Material Types & Brands Section */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {/* Material Types */}
          <section aria-labelledby="material-types-title">
            <div className="flex items-center mb-4">
              <DocumentIcon className="h-5 w-5 text-gray-400 mr-2" />
              <h3 id="material-types-title" className="text-lg font-medium text-gray-900">
                Material Types
              </h3>
              </div>
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              {supplier.typeOfMaterialSupply && supplier.typeOfMaterialSupply.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {supplier.typeOfMaterialSupply.map((type, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-3 py-0.5 rounded-full text-sm font-medium bg-blue-50 text-blue-700 border border-blue-100"
                    >
                      {type}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500">No material types specified</p>
              )}
            </div>
          </section>

          {/* Authorized Brands */}
          <section aria-labelledby="brands-title">
            <div className="flex items-center mb-4">
              <CheckIcon className="h-5 w-5 text-gray-400 mr-2" />
              <h3 id="brands-title" className="text-lg font-medium text-gray-900">
                Authorized Brands
              </h3>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              {supplier.authorizedBrands && supplier.authorizedBrands.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {supplier.authorizedBrands.map((brand, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-3 py-0.5 rounded-full text-sm font-medium bg-green-50 text-green-700 border border-green-100"
                    >
                      {brand}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500">No authorized brands specified</p>
              )}
            </div>
          </section>
          </div>

        {/* Address & Bank Details Section */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {/* Address Information */}
          {(supplier.address || supplier.city || supplier.state || supplier.country) && (
            <section aria-labelledby="address-title">
              <div className="flex items-center mb-4">
                <HomeIcon className="h-5 w-5 text-gray-400 mr-2" />
                <h3 id="address-title" className="text-lg font-medium text-gray-900">
                  Address
                </h3>
              </div>
              <div className="bg-white rounded-lg border border-gray-200 p-4">
                <address className="not-italic text-sm text-gray-600 space-y-1">
                  {supplier.address && <div>{supplier.address}</div>}
                  {supplier.city && <div>{supplier.city}</div>}
                  {supplier.state && <div>{supplier.state}</div>}
                  {supplier.country && <div>{supplier.country}</div>}
                </address>
              </div>
            </section>
          )}

          {/* Bank Details */}
          {supplier.bankDetails && (
            <section aria-labelledby="bank-details-title">
              <div className="flex items-center mb-4">
                <BanknotesIcon className="h-5 w-5 text-gray-400 mr-2" />
                <h3 id="bank-details-title" className="text-lg font-medium text-gray-900">
                  Bank Information
                </h3>
              </div>
              <div className="bg-white rounded-lg border border-gray-200 p-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-3">
                {supplier.bankDetails.accountName && (
                  <div>
                        <dt className="text-xs font-medium text-gray-500">Account Name</dt>
                    <dd className="mt-1 text-sm text-gray-900">{supplier.bankDetails.accountName}</dd>
                  </div>
                )}
                    {supplier.bankDetails.ifscCode && (
                  <div>
                        <dt className="text-xs font-medium text-gray-500">IFSC Code</dt>
                        <dd className="mt-1 text-sm text-gray-900">{supplier.bankDetails.ifscCode}</dd>
                  </div>
                )}
                {supplier.bankDetails.bankName && (
                  <div>
                        <dt className="text-xs font-medium text-gray-500">Bank Name</dt>
                    <dd className="mt-1 text-sm text-gray-900">{supplier.bankDetails.bankName}</dd>
                  </div>
                )}
                  </div>
                  <div className="space-y-3">
                    {supplier.bankDetails.accountNumber && (
                  <div>
                        <dt className="text-xs font-medium text-gray-500">Account Number</dt>
                        <dd className="mt-1 text-sm text-gray-900">{supplier.bankDetails.accountNumber}</dd>
                  </div>
                )}
                    {supplier.bankDetails.branchName && (
                      <div>
                        <dt className="text-xs font-medium text-gray-500">Branch</dt>
                        <dd className="mt-1 text-sm text-gray-900">{supplier.bankDetails.branchName}</dd>
                        </div>
                      )}
                  </div>
            </div>
                  </div>
            </section>
          )}
        </div>

        {/* Terms & Conditions Section */}
        <section aria-labelledby="terms-conditions-title">
          <div className="flex items-center mb-4">
            <DocumentIcon className="h-5 w-5 text-gray-400 mr-2" />
            <h3 id="terms-conditions-title" className="text-lg font-medium text-gray-900">
              Terms & Conditions
            </h3>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm font-medium text-gray-500">GST</dt>
                <dd className="mt-1 text-sm text-gray-900">{supplier.terms?.gst || 'N/A'}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Incoterms</dt>
                <dd className="mt-1 text-sm text-gray-900">{supplier.terms?.incoterms || 'N/A'}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Packaging & Forwarding</dt>
                <dd className="mt-1 text-sm text-gray-900">{supplier.terms?.packagingAndForwarding || 'N/A'}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Delivery</dt>
                <dd className="mt-1 text-sm text-gray-900">{supplier.terms?.delivery || 'N/A'}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Payment</dt>
                <dd className="mt-1 text-sm text-gray-900">{supplier.terms?.payment || 'N/A'}</dd>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
