'use client'

interface PaymentMethodBadgeProps {
  method: string
  className?: string
}

export default function PaymentMethodBadge({ method, className = '' }: PaymentMethodBadgeProps) {
  const getMethodStyles = () => {
    switch (method.toLowerCase()) {
      case 'bank_transfer':
        return 'bg-indigo-100 text-indigo-800'
      case 'cheque':
        return 'bg-green-100 text-green-800'
      case 'cash':
        return 'bg-emerald-100 text-emerald-800'
      case 'upi':
        return 'bg-blue-100 text-blue-800'
      case 'card':
        return 'bg-purple-100 text-purple-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const formatMethod = (method: string) => {
    return method
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')
  }

  return (
    <span
      className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getMethodStyles()} ${className}`}
    >
      {formatMethod(method)}
    </span>
  )
} 