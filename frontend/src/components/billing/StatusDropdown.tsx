import { Badge } from '@/components/ui/badge'
import type { BillingRequestStatus } from '@/types'

interface StatusDropdownProps {
  currentStatus: BillingRequestStatus
  onStatusChange: (status: BillingRequestStatus) => void
  disabled?: boolean
}

const statusLabels: Record<BillingRequestStatus, string> = {
  PENDING: 'Pending',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
}

const statusClasses: Record<BillingRequestStatus, string> = {
  PENDING: 'bg-gray-100 text-gray-700',
  IN_PROGRESS: 'bg-blue-100 text-blue-700',
  COMPLETED: 'bg-green-100 text-green-700',
  REJECTED: 'bg-red-100 text-red-700',
  CANCELLED: 'bg-gray-100 text-gray-500',
}

export function StatusDropdown({
  currentStatus,
  onStatusChange,
  disabled = false,
}: StatusDropdownProps) {
  const getStatusOptions = (): BillingRequestStatus[] => {
    if (currentStatus === 'PENDING') {
      return ['IN_PROGRESS', 'COMPLETED', 'REJECTED']
    }
    if (currentStatus === 'IN_PROGRESS') {
      return ['COMPLETED', 'REJECTED']
    }
    return []
  }

  const options = getStatusOptions()

  if (disabled || options.length === 0) {
    return (
      <Badge className={statusClasses[currentStatus]}>
        {statusLabels[currentStatus]}
      </Badge>
    )
  }

  return (
    <select
      className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan bg-white"
      value={currentStatus}
      onChange={(e) => onStatusChange(e.target.value as BillingRequestStatus)}
      disabled={disabled}
    >
      <option value={currentStatus}>{statusLabels[currentStatus]}</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {statusLabels[option]}
        </option>
      ))}
    </select>
  )
}
