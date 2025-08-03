interface StatusBadgeProps {
  status: 'pending' | 'partially_paid' | 'paid'
  className?: string
}

const statusStyles = {
  pending: 'bg-yellow-100 text-yellow-800',
  partially_paid: 'bg-blue-100 text-blue-800',
  paid: 'bg-green-100 text-green-800',
}

const statusLabels = {
  pending: 'Pending',
  partially_paid: 'Partially Paid',
  paid: 'Paid',
}

export default function InvoiceStatusBadge({ status, className = '' }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusStyles[status]} ${className}`}
    >
      {statusLabels[status]}
    </span>
  )
} 