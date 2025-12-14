import { useState, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { X, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { mockApi } from '@/api/mockApi'
import { useToast } from '@/hooks/useToast'
import { useAuthStore } from '@/store/authStore'
import { formatCurrency } from '@/lib/formatters'
import type { PTP } from '@/types'

interface DeletePTPModalProps {
  isOpen: boolean
  onClose: () => void
  ptp: PTP
}

type DeletionReason =
  | 'DUPLICATE_ENTRY'
  | 'INCORRECT_AMOUNT'
  | 'INCORRECT_DATE'
  | 'WRONG_ACCOUNT'
  | 'CANCELLED_BY_CUSTOMER'
  | 'DATA_ERROR'
  | 'OTHER'

const deletionReasons: Array<{ value: DeletionReason; label: string }> = [
  { value: 'DUPLICATE_ENTRY', label: 'Duplicate Entry' },
  { value: 'INCORRECT_AMOUNT', label: 'Incorrect Amount' },
  { value: 'INCORRECT_DATE', label: 'Incorrect Date' },
  { value: 'WRONG_ACCOUNT', label: 'Wrong Account' },
  { value: 'CANCELLED_BY_CUSTOMER', label: 'Cancelled by Customer' },
  { value: 'DATA_ERROR', label: 'Data Error' },
  { value: 'OTHER', label: 'Other' },
]

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function DeletePTPModal({
  isOpen,
  onClose,
  ptp,
}: DeletePTPModalProps) {
  const queryClient = useQueryClient()
  const { showToast } = useToast()
  const currentUser = useAuthStore((state) => state.currentUser)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    reason: '' as DeletionReason | '',
    notes: '',
  })
  const [errors, setErrors] = useState<{
    reason?: string
    notes?: string
  }>({})

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setFormData({
        reason: '',
        notes: '',
      })
      setErrors({})
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleChange = (
    e: React.ChangeEvent<HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
    // Clear error when user starts typing
    if (errors[name as keyof typeof errors]) {
      setErrors((prev) => ({
        ...prev,
        [name]: undefined,
      }))
    }
  }

  const validateForm = (): boolean => {
    const newErrors: typeof errors = {}

    // Reason is required
    if (!formData.reason) {
      newErrors.reason = 'Deletion reason is required'
    }

    // Notes are mandatory
    if (!formData.notes || formData.notes.trim() === '') {
      newErrors.notes = 'Notes are required to explain the deletion'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    setIsSubmitting(true)

    try {
      const userId = currentUser?.id ? String(currentUser.id) : undefined
      await mockApi.ptps.delete(ptp.ptp_id, formData.reason as DeletionReason, formData.notes, userId)

      // Show success toast
      showToast('PTP deleted successfully!', 'success')

      // Invalidate and refetch data to refresh PTP list and activities
      queryClient.invalidateQueries({ queryKey: ['account', ptp.faid] })
      queryClient.invalidateQueries({ queryKey: ['ptps', ptp.faid] })
      queryClient.invalidateQueries({ queryKey: ['ptps'] })
      queryClient.invalidateQueries({ queryKey: ['activities'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })

      // Close modal
      onClose()
    } catch (error) {
      console.error('Error deleting PTP:', error)
      showToast(
        error instanceof Error
          ? error.message
          : 'Failed to delete PTP. Please try again.',
        'error'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-lg w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 sticky top-0 bg-white z-10">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-full">
              <Trash2 className="h-5 w-5 text-red-600" />
            </div>
            <h2 className="text-2xl font-semibold text-navy">Delete PTP</h2>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Warning Message */}
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-sm text-red-800 font-medium">
              ⚠️ Warning: This action cannot be undone. The PTP will be permanently deleted.
            </p>
          </div>

          {/* PTP Details */}
          <div className="bg-gray-50 rounded-lg p-4 space-y-3 border border-gray-200">
            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
              PTP Details
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">
                  PTP ID
                </label>
                <p className="text-sm font-medium text-gray-900">
                  #{ptp.ptp_id}
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">
                  Status
                </label>
                <p className="text-sm font-medium text-gray-900">
                  {ptp.status}
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">
                  Promised Amount
                </label>
                <p className="text-sm font-medium text-navy">
                  {formatCurrency(ptp.promised_amount)}
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">
                  Promised Date
                </label>
                <p className="text-sm text-gray-700">
                  {formatDate(ptp.promised_date)}
                </p>
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-medium text-gray-500 mb-1">
                  Account (FAID)
                </label>
                <p className="text-sm text-gray-700">
                  {ptp.faid}
                </p>
              </div>
            </div>
          </div>

          {/* Deletion Reason */}
          <div>
            <label
              htmlFor="reason"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Reason for Deletion <span className="text-red-500">*</span>
            </label>
            <select
              id="reason"
              name="reason"
              value={formData.reason}
              onChange={handleChange}
              className={`flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 ${
                errors.reason ? 'border-red-500' : ''
              }`}
            >
              <option value="">Select a reason</option>
              {deletionReasons.map((reason) => (
                <option key={reason.value} value={reason.value}>
                  {reason.label}
                </option>
              ))}
            </select>
            {errors.reason && (
              <p className="mt-1 text-sm text-red-500">{errors.reason}</p>
            )}
          </div>

          {/* Notes (Mandatory) */}
          <div>
            <label
              htmlFor="notes"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Notes <span className="text-red-500">*</span>
            </label>
            <textarea
              id="notes"
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              rows={4}
              placeholder="Please provide detailed notes explaining why this PTP is being deleted..."
              className={`flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
                errors.notes ? 'border-red-500' : ''
              }`}
            />
            {errors.notes && (
              <p className="mt-1 text-sm text-red-500">{errors.notes}</p>
            )}
            <p className="mt-1 text-xs text-gray-500">
              Notes are required to document the reason for deletion.
            </p>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {isSubmitting ? 'Deleting...' : 'Delete PTP'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

