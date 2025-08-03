'use client'

interface PaymentTypeBadgeProps {
  type: 'advance' | 'balance' | 'partial' | 'final'
}

export default function PaymentTypeBadge({ type }: PaymentTypeBadgeProps) {
  const getTypeConfig = () => {
    switch (type) {
      case 'advance':
        return {
          text: 'Advance Payment',
          bgColor: 'bg-blue-100',
          textColor: 'text-blue-800'
        }
      case 'balance':
      case 'final':
        return {
          text: 'Full Payment',
          bgColor: 'bg-green-100',
          textColor: 'text-green-800'
        }
      case 'partial':
        return {
          text: 'Partial Payment',
          bgColor: 'bg-yellow-100',
          textColor: 'text-yellow-800'
        }
      default:
        return {
          text: 'Unknown',
          bgColor: 'bg-gray-100',
          textColor: 'text-gray-800'
        }
    }
  }

  const config = getTypeConfig()

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.bgColor} ${config.textColor}`}>
      {config.text}
    </span>
  )
} 