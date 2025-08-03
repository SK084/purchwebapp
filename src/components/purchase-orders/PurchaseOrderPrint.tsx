import { useEffect } from 'react'
import { format } from 'date-fns'
import { IPurchaseOrder } from '@/types/purchase-order'
import { ISupplier } from '@/models/Supplier'
import { Types } from 'mongoose'

interface IContactPerson {
  name: string
  contactNo: string
  email: string
  remarks?: string
}

interface Material {
  name: string
  description: string
  quantity: number
  unit: string
  baseAmount: number
  gstPercentage: number
  totalAmount: number
}

type PopulatedPurchaseOrder = Omit<IPurchaseOrder, 'vendor'> & {
  _id: Types.ObjectId
  vendor: ISupplier
  status: 'Draft' | 'Pending' | 'Approved' | 'Rejected' | 'Completed'
  division: string
  materials: Material[]
  amountWithGst: number
  advancePercentage: number
  advanceAmount: number
  paymentTerm: string
  poDate: Date
  deliveryDate: Date
}

interface PurchaseOrderPrintProps {
  purchaseOrder: PopulatedPurchaseOrder
  companyInfo: {
    name: string
    address: string
    logo: string
    phone: string
    email: string
    website: string
  }
}

export default function PurchaseOrderPrint({
  purchaseOrder: po,
  companyInfo,
}: PurchaseOrderPrintProps) {
  useEffect(() => {
    // Auto-print when component mounts
    if (typeof window !== 'undefined') {
      window.print()
    }
  }, [])

  return (
    <div className="max-w-4xl mx-auto p-8 bg-white print:p-4">
      {/* Header */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <img
            src={companyInfo.logo}
            alt="Company Logo"
            className="h-16 object-contain"
          />
          <h1 className="text-2xl font-bold mt-2">{companyInfo.name}</h1>
          <p className="text-gray-600">{companyInfo.address}</p>
          <p className="text-gray-600">
            Phone: {companyInfo.phone} | Email: {companyInfo.email}
          </p>
          <p className="text-gray-600">Website: {companyInfo.website}</p>
        </div>
        <div className="text-right">
          <h2 className="text-xl font-bold mb-2">PURCHASE ORDER</h2>
          <p className="text-gray-600">PO Number: {po.poNo}</p>
          <div className="grid grid-cols-2 gap-4 mb-8">
            <div>
              <p className="font-medium">PO Date:</p>
              <p>{format(new Date(po.poDate), 'dd/MM/yyyy')}</p>
            </div>
            <div>
              <p className="font-medium">Expected Delivery:</p>
              <p>{format(new Date(po.deliveryDate), 'dd/MM/yyyy')}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Vendor Information */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold mb-2">Vendor Information</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="font-medium">Name:</p>
            <p>{po.vendor.vendorName}</p>
            <p>{po.vendor.address}</p>
            <p>GSTIN: {po.vendor.gstNumber}</p>
          </div>
          <div>
            <p className="font-medium">Contact Person:</p>
            {po.vendor.contactPersons[0] && (
              <>
                <p>{po.vendor.contactPersons[0].name}</p>
                <p>{po.vendor.contactPersons[0].email}</p>
                <p>{po.vendor.contactPersons[0].phone}</p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Materials Table */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold mb-2">Materials</h3>
        <table className="w-full border-collapse border">
          <thead>
            <tr className="bg-gray-50">
              <th className="px-4 py-2 border text-left">Description</th>
              <th className="px-4 py-2 border text-right">Quantity</th>
              <th className="px-4 py-2 border text-right">Unit</th>
              <th className="px-4 py-2 border text-right">Total Base Amount</th>
              <th className="px-4 py-2 border text-right">GST %</th>
              <th className="px-4 py-2 border text-right">Total Amount</th>
            </tr>
          </thead>
          <tbody>
            {po.materials.map((material, index) => (
              <tr key={index}>
                <td className="px-4 py-2 border">{material.description}</td>
                <td className="px-4 py-2 border text-right">{material.quantity}</td>
                <td className="px-4 py-2 border text-right">{material.unit}</td>
                <td className="px-4 py-2 border text-right">
                  ₹{material.baseAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="px-4 py-2 border text-right">
                  {material.gstPercentage}%
                </td>
                <td className="px-4 py-2 border text-right">
                  ₹{material.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-gray-50">
              <td colSpan={5} className="px-4 py-2 border text-right font-medium">
                Total Amount:
              </td>
              <td className="px-4 py-2 border text-right">
                ₹{po.amountWithGst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </td>
            </tr>
            <tr>
              <td colSpan={5} className="px-4 py-2 border text-right">
                Advance Payment ({po.advancePercentage}%):
              </td>
              <td className="px-4 py-2 border text-right">
                ₹{po.advanceAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Terms and Conditions */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold mb-2">Terms and Conditions</h3>
        <div className="border p-4 rounded">
          <p className="mb-2">
            <span className="font-medium">Payment Terms:</span> {po.paymentTerm}
          </p>
          <p className="mb-2">
            <span className="font-medium">Delivery Date:</span>{' '}
            {format(new Date(po.deliveryDate), 'dd/MM/yyyy')}
          </p>
          <p className="mb-2">
            <span className="font-medium">Division:</span> {po.division}
          </p>
        </div>
      </div>

      {/* Signatures */}
      <div className="grid grid-cols-2 gap-8 mt-16">
        <div>
          <div className="border-t border-gray-400 pt-2">
            <p className="text-center">Authorized Signatory</p>
            <p className="text-center text-sm text-gray-600">{companyInfo.name}</p>
          </div>
        </div>
        <div>
          <div className="border-t border-gray-400 pt-2">
            <p className="text-center">Vendor's Acceptance</p>
            <p className="text-center text-sm text-gray-600">
              {po.vendor.vendorName}
            </p>
          </div>
        </div>
      </div>

      {/* Print Styles */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 1cm;
          }
          body {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
        }
      `}</style>
    </div>
  )
} 