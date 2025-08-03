'use client'

interface PaymentStatusBadgeProps {
  status: 'pending' | 'partial' | 'paid'
}

export default function PaymentStatusBadge({ status }: PaymentStatusBadgeProps) {
  const getStatusConfig = () => {
    switch (status) {
      case 'pending':
        return {
          text: 'Pending',
          bgColor: 'bg-yellow-100',
          textColor: 'text-yellow-800'
        }
      case 'partial':
        return {
          text: 'Partially Paid',
          bgColor: 'bg-blue-100',
          textColor: 'text-blue-800'
        }
      case 'paid':
        return {
          text: 'Paid',
          bgColor: 'bg-green-100',
          textColor: 'text-green-800'
        }
      default:
        return {
          text: 'Unknown',
          bgColor: 'bg-gray-100',
          textColor: 'text-gray-800'
        }
    }
  }

  const config = getStatusConfig()

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.bgColor} ${config.textColor}`}>
      {config.text}
    </span>
  )
} 