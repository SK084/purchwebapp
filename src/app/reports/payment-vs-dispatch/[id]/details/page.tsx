'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatCurrency, formatDate } from '@/lib/utils'
import { toast } from 'react-hot-toast'
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import LoadingSpinner from '@/components/common/LoadingSpinner'

interface Payment {
  _id: string
  date: string
  amount: number
  paymentMode: string
  referenceNo: string
  remarks?: string
}

interface Dispatch {
  _id: string
  date: string
  quantity: number
  status: string
  remarks?: string
}

interface PurchaseOrder {
  _id: string
  poNo: string
  poDate: string
  vendorName: string
  materials: string
  totalAmount: number
  paidAmount: number
  balanceAmount: number
  paymentStatus: string
}

interface DetailData {
  purchaseOrder: PurchaseOrder
  payments: Payment[]
  dispatches: Dispatch[]
}

export default function PODetails({ params }: { params: { id: string } }) {
  const router = useRouter()
  const { data: session, status } = useSession()
  const [data, setData] = useState<DetailData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true)
        setError(null)
        
        if (status === 'unauthenticated') {
          router.push('/auth/signin')
          return
        }

        if (status === 'loading') {
          return
        }
        
        console.log('Fetching PO details for ID:', params.id)
        const response = await fetch(`/api/reports/payment-vs-dispatch/${params.id}/details`, {
          headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate'
          }
        })
        
        console.log('Response status:', response.status)
        const contentType = response.headers.get('content-type')
        console.log('Response content type:', contentType)

        if (!response.ok) {
          const errorData = await response.json()
          console.error('API error response:', errorData)
          throw new Error(errorData.error || 'Failed to fetch data')
        }

        const result = await response.json()
        console.log('API response data:', {
          hasPurchaseOrder: !!result.purchaseOrder,
          payments: result.payments?.length,
          dispatches: result.dispatches?.length
        })
        
        setData(result)
      } catch (error) {
        console.error('Error fetching details:', error)
        const message = error instanceof Error ? error.message : 'Failed to fetch details'
        setError(message)
        toast.error(message)
      } finally {
        setLoading(false)
      }
    }

    if (params.id) {
      fetchData()
    }
  }, [params.id, status, router])

  const handlePrint = () => {
    window.print()
  }

  const handleExport = () => {
    if (!data) return

    const csvContent = [
      ['Purchase Order Details'],
      ['PO Number', data.purchaseOrder.poNo],
      ['PO Date', formatDate(new Date(data.purchaseOrder.poDate))],
      ['Vendor', data.purchaseOrder.vendorName],
      ['Materials', data.purchaseOrder.materials],
      ['Total Amount', formatCurrency(data.purchaseOrder.totalAmount)],
      ['Paid Amount', formatCurrency(data.purchaseOrder.paidAmount)],
      ['Balance Amount', formatCurrency(data.purchaseOrder.balanceAmount)],
      ['Payment Status', data.purchaseOrder.paymentStatus],
      [],
      ['Payment History'],
      ['Date', 'Amount', 'Payment Mode', 'Reference No.', 'Remarks'],
      ...data.payments.map(payment => [
        formatDate(new Date(payment.date)),
        formatCurrency(payment.amount),
        payment.paymentMode,
        payment.referenceNo,
        payment.remarks || ''
      ]),
      [],
      ['Dispatch History'],
      ['Date', 'Quantity', 'Status', 'Remarks'],
      ...data.dispatches.map(dispatch => [
        formatDate(new Date(dispatch.date)),
        dispatch.quantity.toString(),
        dispatch.status,
        dispatch.remarks || ''
      ])
    ]
      .map(row => row.join(','))
      .join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `PO_${data.purchaseOrder.poNo}_details.csv`
    link.click()
  }

  if (status === 'loading' || loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (status === 'unauthenticated') {
    return null
  }

  if (error || !data) {
    return (
      <div className="container mx-auto py-6">
        <Card>
          <CardContent className="p-6">
            <div className="text-center text-red-500">
              {error || 'No data available'}
            </div>
            <div className="mt-4 text-center">
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.back()}
              >
                <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const { purchaseOrder, payments, dispatches } = data

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.back()}
          >
            <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </Button>
          <h1 className="text-3xl font-bold">Purchase Order Details</h1>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrint}
          >
            <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            Print
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExport}
          >
            <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Export
          </Button>
        </div>
      </div>

      {/* PO Summary */}
      <Card className="print:shadow-none">
        <CardHeader>
          <CardTitle>Purchase Order Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <div className="text-sm text-muted-foreground">PO Number</div>
              <div className="font-medium">{purchaseOrder.poNo}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">PO Date</div>
              <div className="font-medium">{formatDate(new Date(purchaseOrder.poDate))}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Vendor</div>
              <div className="font-medium">{purchaseOrder.vendorName}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Materials</div>
              <div className="font-medium">{purchaseOrder.materials}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Total Amount</div>
              <div className="font-medium">{formatCurrency(purchaseOrder.totalAmount)}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Paid Amount</div>
              <div className="font-medium">{formatCurrency(purchaseOrder.paidAmount)}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Balance Amount</div>
              <div className="font-medium">{formatCurrency(purchaseOrder.balanceAmount)}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Payment Status</div>
              <Badge variant={purchaseOrder.paymentStatus === 'Paid' ? 'success' : 'error'}>
                {purchaseOrder.paymentStatus}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payments */}
      <Card className="print:shadow-none">
        <CardHeader>
          <CardTitle>Payment History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Payment Mode</TableHead>
                  <TableHead>Reference No.</TableHead>
                  <TableHead>Remarks</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      No payments recorded
                    </TableCell>
                  </TableRow>
                ) : (
                  payments.map((payment) => (
                    <TableRow key={payment._id}>
                      <TableCell>{formatDate(new Date(payment.date))}</TableCell>
                      <TableCell>{formatCurrency(payment.amount)}</TableCell>
                      <TableCell>{payment.paymentMode}</TableCell>
                      <TableCell>{payment.referenceNo}</TableCell>
                      <TableCell>{payment.remarks || '-'}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Dispatches */}
      <Card className="print:shadow-none">
        <CardHeader>
          <CardTitle>Dispatch History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Remarks</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dispatches.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground">
                      No dispatches recorded
                    </TableCell>
                  </TableRow>
                ) : (
                  dispatches.map((dispatch) => (
                    <TableRow key={dispatch._id}>
                      <TableCell>{formatDate(new Date(dispatch.date))}</TableCell>
                      <TableCell>{dispatch.quantity}</TableCell>
                      <TableCell>
                        <Badge variant={dispatch.status === 'completed' ? 'success' : 'warning'}>
                          {dispatch.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{dispatch.remarks || '-'}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <style jsx global>{`
        @media print {
          .container { max-width: 100%; padding: 0; }
          .print\\:shadow-none { box-shadow: none; }
          button { display: none; }
        }
      `}</style>
    </div>
  )
} 