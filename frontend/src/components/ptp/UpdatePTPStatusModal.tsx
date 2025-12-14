import { useState, useEffect, useMemo } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { mockApi } from '@/api/mockApi'
import { useToast } from '@/hooks/useToast'
import { useAuthStore } from '@/store/authStore'
import { formatCurrency } from '@/lib/formatters'
import type { PTP, PTPStatus, Account } from '@/types'

interface UpdatePTPStatusModalProps {
  isOpen: boolean
  onClose: () => void
  ptp: PTP
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function UpdatePTPStatusModal({
  isOpen,
  onClose,
  ptp,
}: UpdatePTPStatusModalProps) {
  const queryClient = useQueryClient()
  const { showToast } = useToast()

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    status: '' as PTPStatus | '',
    actual_amount: '',
    actual_date: '',
    notes: '',
  })
  const [errors, setErrors] = useState<{
    status?: string
    actual_amount?: string
    actual_date?: string
  }>({})

  const currentUser = useAuthStore((state) => state.currentUser)

  // Fetch account name
  const { data: account } = useQuery({
    queryKey: ['account', ptp.faid, currentUser?.id],
    queryFn: () => {
      if (!currentUser) return null
      return mockApi.accounts.getById(ptp.faid, currentUser)
    },
    enabled: isOpen && !!ptp.faid && !!currentUser,
  })

  // Fetch all accounts for the corporation
  const { data: corporationAccounts } = useQuery({
    queryKey: ['corporationAccounts', account?.corporationId, currentUser?.id],
    queryFn: () => {
      if (!account?.corporationId) return []
      if (!currentUser) return []
      return mockApi.accounts.getByCorpId(account.corporationId, currentUser)
    },
    enabled: isOpen && !!account?.corporationId && !!currentUser,
  })

  // Find related PTPs (same promised date and amount, created around the same time)
  const { data: relatedPtps } = useQuery({
    queryKey: ['relatedPtps', ptp.ptp_id, account?.corporationId, ptp.promised_date, ptp.promised_amount],
    queryFn: async () => {
      if (!corporationAccounts) return []
      
      // Get all PTPs for corporation accounts
      const allPtps: PTP[] = []
      for (const acc of corporationAccounts) {
        const accountPtps = await mockApi.ptps.getByAccount(acc.faid)
        allPtps.push(...accountPtps)
      }

      // Find PTPs with same promised date and amount (likely created together)
      // Also check if created within a short time window (e.g., same day)
      const ptpCreatedDate = new Date(ptp.created_at)
      const ptpCreatedDateStr = ptpCreatedDate.toISOString().split('T')[0]
      
      return allPtps.filter((relatedPtp) => {
        if (relatedPtp.ptp_id === ptp.ptp_id) return true // Include current PTP
        if (relatedPtp.promised_date !== ptp.promised_date) return false
        if (relatedPtp.promised_amount !== ptp.promised_amount) return false
        
        // Check if created on the same day (within 24 hours)
        const relatedCreatedDate = new Date(relatedPtp.created_at)
        const relatedCreatedDateStr = relatedCreatedDate.toISOString().split('T')[0]
        return relatedCreatedDateStr === ptpCreatedDateStr
      })
    },
    enabled: isOpen && !!corporationAccounts && !!account?.corporationId,
  })

  // Get unique FAIDs from related PTPs
  const relatedFaids = useMemo(() => {
    if (!relatedPtps) return []
    const faids = new Set(relatedPtps.map(p => p.faid))
    return Array.from(faids)
  }, [relatedPtps])

  // Get account details for related FAIDs
  const relatedAccounts = useMemo(() => {
    if (!corporationAccounts || !relatedFaids.length) return []
    return corporationAccounts.filter(acc => relatedFaids.includes(acc.faid))
  }, [corporationAccounts, relatedFaids])

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setFormData({
        status: '',
        actual_amount: '',
        actual_date: '',
        notes: '',
      })
      setErrors({})
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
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

    // Status is required
    if (!formData.status) {
      newErrors.status = 'Status is required'
    }

    // For KEPT and PARTIAL, actual amount and date are required
    if (formData.status === 'KEPT' || formData.status === 'PARTIAL') {
      const amount = parseFloat(formData.actual_amount)
      if (!formData.actual_amount || isNaN(amount) || amount <= 0) {
        newErrors.actual_amount = 'Actual amount must be greater than 0'
      }

      if (!formData.actual_date) {
        newErrors.actual_date = 'Actual date is required'
      }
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
      const actualAmount =
        formData.status === 'KEPT' || formData.status === 'PARTIAL'
          ? parseFloat(formData.actual_amount)
          : undefined
      const actualDate =
        formData.status === 'KEPT' || formData.status === 'PARTIAL'
          ? formData.actual_date
          : undefined

      await mockApi.ptps.updateStatus(
        ptp.ptp_id,
        formData.status as PTPStatus,
        actualAmount,
        actualDate
      )

      // Show success toast
      showToast('PTP status updated successfully!', 'success')

      // Invalidate and refetch data to refresh PTP list
      queryClient.invalidateQueries({ queryKey: ['account', ptp.faid] })
      queryClient.invalidateQueries({ queryKey: ['ptps', ptp.faid] })
      queryClient.invalidateQueries({ queryKey: ['ptps'] })

      // Close modal
      onClose()
    } catch (error) {
      console.error('Error updating PTP status:', error)
      showToast(
        error instanceof Error
          ? error.message
          : 'Failed to update PTP status. Please try again.',
        'error'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  // Format amount for display (remove non-numeric characters except decimal)
  const formatAmountInput = (value: string): string => {
    const cleaned = value.replace(/[^\d.]/g, '')
    const parts = cleaned.split('.')
    if (parts.length > 2) {
      return parts[0] + '.' + parts.slice(1).join('')
    }
    return cleaned
  }

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatAmountInput(e.target.value)
    setFormData((prev) => ({
      ...prev,
      actual_amount: formatted,
    }))
    if (errors.actual_amount) {
      setErrors((prev) => ({
        ...prev,
        actual_amount: undefined,
      }))
    }
  }

  // Get formatted amount display
  const getAmountDisplay = (): string => {
    if (!formData.actual_amount) return ''
    const amount = parseFloat(formData.actual_amount)
    if (isNaN(amount)) return ''
    return formatCurrency(amount)
  }

  // Determine if actual amount/date fields should be shown
  const showActualFields =
    formData.status === 'KEPT' || formData.status === 'PARTIAL'

  // Get status badge color
  const getStatusColor = (status: PTPStatus): string => {
    switch (status) {
      case 'KEPT':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'PARTIAL':
        return 'bg-amber-100 text-amber-800 border-amber-200'
      case 'BROKEN':
        return 'bg-red-100 text-red-800 border-red-200'
      case 'PENDING':
        return 'bg-gray-100 text-gray-800 border-gray-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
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
          <h2 className="text-2xl font-semibold text-navy">Update PTP Status</h2>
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
          {/* Current PTP Details */}
          <div className="bg-gray-50 rounded-lg p-4 space-y-3 border border-gray-200">
            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
              Current PTP Details
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">
                  Account Name
                </label>
                <p className="text-sm font-medium text-gray-900">
                  {account?.accountName || ptp.faid}
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">
                  Current Status
                </label>
                <span
                  className={`inline-block px-2 py-1 text-xs font-semibold rounded border ${getStatusColor(
                    ptp.status
                  )}`}
                >
                  {ptp.status}
                </span>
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
            </div>

            {/* FAIDs List */}
            {relatedFaids.length > 0 && (
              <div className="mt-4 pt-4 border-t border-gray-300">
                <label className="block text-xs font-medium text-gray-500 mb-2">
                  Accounts Included ({relatedFaids.length} {relatedFaids.length === 1 ? 'account' : 'accounts'})
                </label>
                <div className="space-y-2">
                  {relatedAccounts.map((acc) => (
                    <div
                      key={acc.faid}
                      className={`flex items-center justify-between p-2 bg-white rounded border ${
                        acc.faid === ptp.faid
                          ? 'border-cyan-300 bg-cyan-50'
                          : 'border-gray-200'
                      }`}
                    >
                      <div className="flex-1">
                        <div className="text-sm font-medium text-gray-900">
                          {acc.faid}
                          {acc.faid === ptp.faid && (
                            <span className="ml-2 text-xs text-cyan-600 font-semibold">(Current)</span>
                          )}
                        </div>
                        <div className="text-xs text-gray-500">{acc.accountName}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Status Update Form */}
          <div className="space-y-6">
            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
              Status Update
            </h3>

            {/* New Status */}
            <div>
              <label
                htmlFor="status"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                New Status <span className="text-red-500">*</span>
              </label>
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                className={`flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan focus-visible:ring-offset-2 ${
                  errors.status ? 'border-red-500' : ''
                }`}
              >
                <option value="">Select status</option>
                <option value="KEPT">KEPT</option>
                <option value="PARTIAL">PARTIAL</option>
                <option value="BROKEN">BROKEN</option>
              </select>
              {errors.status && (
                <p className="mt-1 text-sm text-red-500">{errors.status}</p>
              )}
              {formData.status && (
                <p className="mt-1 text-xs text-gray-500">
                  {formData.status === 'KEPT' &&
                    'Full payment received. Actual amount and date required.'}
                  {formData.status === 'PARTIAL' &&
                    'Partial payment received. Actual amount and date required.'}
                  {formData.status === 'BROKEN' &&
                    'Payment not received. Notes are optional.'}
                </p>
              )}
            </div>

            {/* Actual Amount (shown for KEPT or PARTIAL) */}
            {showActualFields && (
              <div>
                <label
                  htmlFor="actual_amount"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Actual Amount <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Input
                    id="actual_amount"
                    name="actual_amount"
                    type="text"
                    value={formData.actual_amount}
                    onChange={handleAmountChange}
                    placeholder="0.00"
                    className={errors.actual_amount ? 'border-red-500' : ''}
                  />
                  {formData.actual_amount && (
                    <div className="mt-1 text-sm text-gray-600">
                      {getAmountDisplay()}
                    </div>
                  )}
                </div>
                {errors.actual_amount && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.actual_amount}
                  </p>
                )}
              </div>
            )}

            {/* Actual Date (shown for KEPT or PARTIAL) */}
            {showActualFields && (
              <div>
                <label
                  htmlFor="actual_date"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Actual Date <span className="text-red-500">*</span>
                </label>
                <Input
                  id="actual_date"
                  name="actual_date"
                  type="date"
                  value={formData.actual_date}
                  onChange={handleChange}
                  max={new Date().toISOString().split('T')[0]}
                  className={errors.actual_date ? 'border-red-500' : ''}
                  required
                />
                {errors.actual_date && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.actual_date}
                  </p>
                )}
              </div>
            )}

            {/* Notes (optional for all) */}
            <div>
              <label
                htmlFor="notes"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Notes (Optional)
              </label>
              <textarea
                id="notes"
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                rows={4}
                placeholder="Enter notes about this status update..."
                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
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
              className="bg-cyan hover:bg-cyan/90 text-white"
            >
              {isSubmitting ? 'Updating...' : 'Update Status'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

