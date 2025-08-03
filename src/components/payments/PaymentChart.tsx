'use client'

import { useState } from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
  ChartOptions,
  ChartData,
} from 'chart.js'
import { Bar, Pie } from 'react-chartjs-2'

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement
)

interface Payment {
  _id: string
  amount: number
  paymentType: 'advance' | 'partial' | 'final'
  status: 'pending' | 'partial' | 'paid'
  paymentDate: string
}

interface PaymentChartProps {
  payments: Payment[]
  className?: string
}

type ChartType = 'bar' | 'pie'

export default function PaymentChart({ payments, className = '' }: PaymentChartProps) {
  const [chartType, setChartType] = useState<ChartType>('bar')

  // Prepare data for charts
  const paymentTypes = payments.reduce(
    (acc, payment) => {
      acc[payment.paymentType] = (acc[payment.paymentType] || 0) + payment.amount
      return acc
    },
    {} as Record<string, number>
  )

  const paymentStatuses = payments.reduce(
    (acc, payment) => {
      acc[payment.status] = (acc[payment.status] || 0) + payment.amount
      return acc
    },
    {} as Record<string, number>
  )

  const barData: ChartData<'bar'> = {
    labels: ['Advance', 'Partial', 'Final'],
    datasets: [
      {
        label: 'Amount by Payment Type',
        data: [
          paymentTypes.advance || 0,
          paymentTypes.partial || 0,
          paymentTypes.final || 0,
        ],
        backgroundColor: [
          'rgba(59, 130, 246, 0.5)', // blue
          'rgba(234, 179, 8, 0.5)', // yellow
          'rgba(168, 85, 247, 0.5)', // purple
        ],
        borderColor: [
          'rgb(59, 130, 246)',
          'rgb(234, 179, 8)',
          'rgb(168, 85, 247)',
        ],
        borderWidth: 1,
      },
    ],
  }

  const pieData: ChartData<'pie'> = {
    labels: ['Pending', 'Partial', 'Paid'],
    datasets: [
      {
        data: [
          paymentStatuses.pending || 0,
          paymentStatuses.partial || 0,
          paymentStatuses.paid || 0,
        ],
        backgroundColor: [
          'rgba(234, 179, 8, 0.5)', // yellow
          'rgba(59, 130, 246, 0.5)', // blue
          'rgba(34, 197, 94, 0.5)', // green
        ],
        borderColor: [
          'rgb(234, 179, 8)',
          'rgb(59, 130, 246)',
          'rgb(34, 197, 94)',
        ],
        borderWidth: 1,
      },
    ],
  }

  const barOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: true,
        text: 'Payment Amount by Type',
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            const value = context.raw as number
            return `₹${value.toLocaleString()}`
          },
        },
      },
    },
    scales: {
      y: {
        type: 'linear',
        beginAtZero: true,
        ticks: {
          callback: function(value) {
            return `₹${Number(value).toLocaleString()}`
          },
        },
      },
    },
  }

  const pieOptions: ChartOptions<'pie'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: true,
        text: 'Payment Amount by Status',
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            const value = context.raw as number
            const total = context.dataset.data.reduce((a: number, b: number) => a + b, 0)
            const percentage = ((value / total) * 100).toFixed(1)
            return `${context.label}: ₹${value.toLocaleString()} (${percentage}%)`
          },
        },
      },
    },
  }

  return (
    <div className={`bg-white shadow rounded-lg p-6 ${className}`}>
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-medium text-gray-900">Payment Analytics</h3>
        <div className="flex space-x-2">
          <button
            type="button"
            onClick={() => setChartType('bar')}
            className={`px-3 py-1 text-sm font-medium rounded-md ${
              chartType === 'bar'
                ? 'bg-indigo-100 text-indigo-700'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            By Type
          </button>
          <button
            type="button"
            onClick={() => setChartType('pie')}
            className={`px-3 py-1 text-sm font-medium rounded-md ${
              chartType === 'pie'
                ? 'bg-indigo-100 text-indigo-700'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            By Status
          </button>
        </div>
      </div>
      <div className="h-80">
        {chartType === 'bar' ? (
          <Bar data={barData} options={barOptions} />
        ) : (
          <Pie data={pieData} options={pieOptions} />
        )}
      </div>
    </div>
  )
} 