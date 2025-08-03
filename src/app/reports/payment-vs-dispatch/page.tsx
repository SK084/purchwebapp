'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatCurrency, formatDate } from '@/lib/utils'
import { toast } from 'react-hot-toast'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Download, ArrowUpDown, Search, FileText, ExternalLink } from 'lucide-react'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Badge } from "@/components/ui/badge"
import { useRouter } from 'next/navigation'

interface PaymentVsDispatchData {
  _id: string
  poNo: string
  poDate: Date
  vendorName: string
  materials: string
  totalAmount: number
  paidAmount: number
  balanceAmount: number
  paymentStatus: string
  payments: Array<{ amount: number }>
  dispatches: Array<{ status: string, remarks?: string }>
}

type SortField = 'poNo' | 'poDate' | 'totalAmount' | 'balanceAmount'
type SortOrder = 'asc' | 'desc'

export default function PaymentVsDispatchReport() {
  const [data, setData] = useState<PaymentVsDispatchData[]>([])
  const [filteredData, setFilteredData] = useState<PaymentVsDispatchData[]>([])
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [sortField, setSortField] = useState<SortField>('poDate')
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc')
  const [searchFilters, setSearchFilters] = useState({
    vendor: '',
    material: '',
    minAmount: '',
    maxAmount: '',
    paymentStatus: '',
    dispatchStatus: ''
  })
  const router = useRouter()

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    filterAndSortData()
  }, [data, searchTerm, sortField, sortOrder, searchFilters])

  async function fetchData() {
    try {
      setLoading(true)
      const response = await fetch('/api/reports/payment-vs-dispatch')
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to fetch data')
      }

      const result = await response.json()
      setData(result.purchaseOrders || [])
    } catch (error) {
      console.error('Error fetching data:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to fetch report data')
      setData([])
    } finally {
      setLoading(false)
    }
  }

  function filterAndSortData() {
    if (!data || data.length === 0) {
      setFilteredData([])
      return
    }

    let result = [...data]

    // Apply search filters
    if (searchTerm || Object.values(searchFilters).some(value => value !== '')) {
      result = result.filter(item => {
        const matchesSearch = searchTerm ? (
          item.poNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.vendorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.materials.toLowerCase().includes(searchTerm.toLowerCase())
        ) : true

        const matchesVendor = searchFilters.vendor ? 
          item.vendorName.toLowerCase().includes(searchFilters.vendor.toLowerCase()) : true

        const matchesMaterial = searchFilters.material ? 
          item.materials.toLowerCase().includes(searchFilters.material.toLowerCase()) : true

        const matchesAmount = (
          (!searchFilters.minAmount || item.totalAmount >= Number(searchFilters.minAmount)) &&
          (!searchFilters.maxAmount || item.totalAmount <= Number(searchFilters.maxAmount))
        )

        const matchesPaymentStatus = searchFilters.paymentStatus === 'all' || !searchFilters.paymentStatus ? 
          true : item.paymentStatus === searchFilters.paymentStatus

        const dispatchInfo = getDispatchStatus(item.dispatches)
        const matchesDispatchStatus = searchFilters.dispatchStatus === 'all' || !searchFilters.dispatchStatus ? 
          true : dispatchInfo.status === searchFilters.dispatchStatus

        return matchesSearch && matchesVendor && matchesMaterial && 
               matchesAmount && matchesPaymentStatus && matchesDispatchStatus
      })
    }

    // Apply sorting
    result.sort((a, b) => {
      let comparison = 0
      switch (sortField) {
        case 'poNo':
          comparison = a.poNo.localeCompare(b.poNo)
          break
        case 'poDate':
          comparison = new Date(a.poDate).getTime() - new Date(b.poDate).getTime()
          break
        case 'totalAmount':
          comparison = a.totalAmount - b.totalAmount
          break
        case 'balanceAmount':
          comparison = a.balanceAmount - b.balanceAmount
          break
      }
      return sortOrder === 'asc' ? comparison : -comparison
    })

    setFilteredData(result)
  }

  function getPaymentStatus(totalAmount: number, payments: Array<{ amount: number }>) {
    const totalPaid = payments.reduce((sum, payment) => sum + payment.amount, 0)
    const balance = totalAmount - totalPaid
    return balance <= 0 ? 'Paid' : 'Due'
  }

  function getDispatchStatus(dispatches: Array<{ status: string, remarks?: string }>) {
    if (!dispatches || dispatches.length === 0) return { status: 'No Dispatches', remarks: 'No dispatches created' }
    
    const allReceived = dispatches.every(d => d.status === 'received')
    const anyReceived = dispatches.some(d => d.status === 'received')

    if (allReceived) {
      return { status: 'Received', remarks: 'All materials received' }
    } else if (anyReceived) {
      return { status: 'Partial', remarks: 'Some materials received' }
    } else {
      return { status: 'Pending', remarks: 'Materials pending receipt' }
    }
  }

  function handleSort(field: SortField) {
    const isAsc = sortField === field && sortOrder === 'asc'
    setSortOrder(isAsc ? 'desc' : 'asc')
    setSortField(field)
  }

  function exportToCSV() {
    const headers = [
      'S.No',
      'PO Number',
      'PO Date',
      'Purchase Order Value',
      'Paid Amount',
      'Balance Amount',
      'Payment Status',
      'Dispatch Status',
      'Remarks'
    ]

    const csvData = filteredData.map((item, index) => {
      const totalPaid = item.payments.reduce((sum, payment) => sum + payment.amount, 0)
      const balance = item.totalAmount - totalPaid
      const dispatchInfo = getDispatchStatus(item.dispatches)

      return [
        (index + 1).toString(),
        item.poNo,
        formatDate(item.poDate),
        formatCurrency(item.totalAmount),
        formatCurrency(totalPaid),
        formatCurrency(balance),
        getPaymentStatus(item.totalAmount, item.payments),
        dispatchInfo.status,
        dispatchInfo.remarks
      ]
    })

    const csvContent = [
      headers.join(','),
      ...csvData.map(row => row.join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', 'payment-vs-dispatch-report.csv')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Payment vs Dispatch Report</h1>
        <div className="flex items-center gap-4">
          <Button onClick={fetchData} disabled={loading}>
            {loading ? 'Loading...' : 'Refresh'}
          </Button>
          <Button onClick={exportToCSV} className="flex items-center gap-2">
            <Download className="w-4 h-4" />
            Export CSV
          </Button>
        </div>
      </div>

      <div className="grid gap-4">
        {/* Main Search */}
        <div className="relative flex-1">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by PO Number..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-8"
          />
        </div>

        {/* Advanced Filters */}
        <div className="grid grid-cols-3 gap-4">
          <Input
            placeholder="Filter by Vendor"
            value={searchFilters.vendor}
            onChange={(e) => setSearchFilters(prev => ({ ...prev, vendor: e.target.value }))}
          />
          <Input
            placeholder="Filter by Material"
            value={searchFilters.material}
            onChange={(e) => setSearchFilters(prev => ({ ...prev, material: e.target.value }))}
          />
          <div className="flex gap-2">
            <Input
              type="number"
              placeholder="Min Amount"
              value={searchFilters.minAmount}
              onChange={(e) => setSearchFilters(prev => ({ ...prev, minAmount: e.target.value }))}
            />
            <Input
              type="number"
              placeholder="Max Amount"
              value={searchFilters.maxAmount}
              onChange={(e) => setSearchFilters(prev => ({ ...prev, maxAmount: e.target.value }))}
            />
          </div>
          <Select
            value={searchFilters.paymentStatus}
            onValueChange={(value) => setSearchFilters(prev => ({ ...prev, paymentStatus: value }))}
          >
            <SelectTrigger>
              <SelectValue placeholder="Filter by Payment Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Payment Statuses</SelectItem>
              <SelectItem value="Paid">Paid</SelectItem>
              <SelectItem value="Due">Due</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={searchFilters.dispatchStatus}
            onValueChange={(value) => setSearchFilters(prev => ({ ...prev, dispatchStatus: value }))}
          >
            <SelectTrigger>
              <SelectValue placeholder="Filter by Dispatch Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Dispatch Statuses</SelectItem>
              <SelectItem value="No Dispatches">No Dispatches</SelectItem>
              <SelectItem value="Pending">Pending</SelectItem>
              <SelectItem value="Partial">Partial</SelectItem>
              <SelectItem value="Received">Received</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Sort Controls */}
        <div className="flex items-center gap-4">
          <Select value={sortField} onValueChange={(value) => setSortField(value as SortField)}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="poNo">PO Number</SelectItem>
              <SelectItem value="poDate">PO Date</SelectItem>
              <SelectItem value="totalAmount">PO Amt.</SelectItem>
              <SelectItem value="balanceAmount">Balance Amount</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
          >
            <ArrowUpDown className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-40">
          <p>Loading report data...</p>
        </div>
      ) : filteredData.length === 0 ? (
        <div className="text-center py-10 text-gray-500">
          No data found for the selected filters.
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Report Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>S.No</TableHead>
                    <TableHead className="cursor-pointer" onClick={() => handleSort('poNo')}>
                      PO Number <ArrowUpDown className="ml-1 h-4 w-4 inline" />
                    </TableHead>
                    <TableHead className="cursor-pointer" onClick={() => handleSort('poDate')}>
                      PO Date <ArrowUpDown className="ml-1 h-4 w-4 inline" />
                    </TableHead>
                    <TableHead className="text-right cursor-pointer" onClick={() => handleSort('totalAmount')}>
                      Purchase Order Value <ArrowUpDown className="ml-1 h-4 w-4 inline" />
                    </TableHead>
                    <TableHead className="text-right">Paid Amount</TableHead>
                    <TableHead className="text-right cursor-pointer" onClick={() => handleSort('balanceAmount')}>
                      Balance Amount <ArrowUpDown className="ml-1 h-4 w-4 inline" />
                    </TableHead>
                    <TableHead className="text-center">Payment Status</TableHead>
                    <TableHead className="text-center">Dispatch Status</TableHead>
                    <TableHead>Remarks</TableHead>
                    <TableHead className="text-center">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredData.map((item, index) => {
                    const totalPaid = item.payments.reduce((sum, payment) => sum + payment.amount, 0)
                    const balance = item.totalAmount - totalPaid
                    const paymentStatus = getPaymentStatus(item.totalAmount, item.payments)
                    const dispatchInfo = getDispatchStatus(item.dispatches)

                    return (
                      <TableRow key={item._id}>
                        <TableCell>{index + 1}</TableCell>
                        <TableCell className="font-medium">
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span
                                  onClick={() => router.push(`/purchase-orders/${item._id}`)}
                                  className="cursor-pointer text-blue-600 hover:underline"
                                >
                                  {item.poNo}
                                </span>
                              </TooltipTrigger>
                              <TooltipContent>
                                View Purchase Order
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </TableCell>
                        <TableCell>{formatDate(item.poDate)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(item.totalAmount)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(totalPaid)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(balance)}</TableCell>
                        <TableCell className="text-center">
                          <Badge variant={paymentStatus === 'Paid' ? 'success' : 'error'}>
                            {paymentStatus}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant={
                            dispatchInfo.status === 'Received' ? 'success' :
                            dispatchInfo.status === 'Partial' ? 'warning' :
                            dispatchInfo.status === 'No Dispatches' ? 'default' :
                            'default'
                          }>
                            {dispatchInfo.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{dispatchInfo.remarks}</TableCell>
                        <TableCell className="text-center">
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => router.push(`/reports/payment-vs-dispatch/${item._id}/details`)}
                                >
                                  <ExternalLink className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                View Details
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
} 