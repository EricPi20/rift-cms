import { useState, useEffect, useMemo } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { mockApi } from '@/api/mockApi'
import { useAuthStore } from '@/store/authStore'
import { useToast } from '@/hooks/useToast'
import { formatCurrency } from '@/lib/formatters'
import type { Account, PTP } from '@/types'

interface CreatePTPModalProps {
  isOpen: boolean
  onClose: () => void
  faid: string
  accountName: string
  activityId?: string
  corporationName?: string
  selectedFaids?: Set<string>
  allCorporationAccounts?: Account[]
}

// Helper to get minimum date (tomorrow) for date input
const getMinDate = () => {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const year = tomorrow.getFullYear()
  const month = String(tomorrow.getMonth() + 1).padStart(2, '0')
  const day = String(tomorrow.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function CreatePTPModal({
  isOpen,
  onClose,
  faid,
  accountName,
  activityId,
  corporationName,
  selectedFaids,
  allCorporationAccounts,
}: CreatePTPModalProps) {
  const queryClient = useQueryClient()
  const currentUser = useAuthStore((state) => state.currentUser)
  const { showToast } = useToast()

  // Determine which FAIDs are included in this PTP
  const includedFaids = useMemo(() => {
    if (selectedFaids && selectedFaids.size > 0) {
      return Array.from(selectedFaids)
    }
    return [faid]
  }, [selectedFaids, faid])

  // Check if all accounts are selected
  const isAllAccountsSelected = useMemo(() => {
    if (!allCorporationAccounts || !selectedFaids) return false
    const allFaids = new Set(allCorporationAccounts.map(acc => acc.faid))
    return selectedFaids.size === allFaids.size && 
           Array.from(selectedFaids).every(f => allFaids.has(f))
  }, [allCorporationAccounts, selectedFaids])

  // Get account details for included FAIDs
  const includedAccounts = useMemo(() => {
    if (!allCorporationAccounts) return []
    return allCorporationAccounts.filter(acc => includedFaids.includes(acc.faid))
  }, [allCorporationAccounts, includedFaids])
  
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    promised_amount: '',
    promised_date: getMinDate(),
    notes: '',
  })
  const [errors, setErrors] = useState<{
    promised_amount?: string
    promised_date?: string
  }>({})

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setFormData({
        promised_amount: '',
        promised_date: getMinDate(),
        notes: '',
      })
      setErrors({})
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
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

    // Validate amount
    const amount = parseFloat(formData.promised_amount)
    if (!formData.promised_amount || formData.promised_amount.trim() === '') {
      newErrors.promised_amount = 'Amount is required'
    } else if (isNaN(amount) || amount <= 0) {
      newErrors.promised_amount = 'Amount must be greater than 0'
    }

    // Validate date is in the future
    if (!formData.promised_date) {
      newErrors.promised_date = 'Date is required'
    } else {
      const selectedDate = new Date(formData.promised_date)
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      selectedDate.setHours(0, 0, 0, 0)
      
      if (selectedDate <= today) {
        newErrors.promised_date = 'Date must be in the future'
      }
    }

    setErrors(newErrors)
    const isValid = Object.keys(newErrors).length === 0
    if (!isValid) {
      console.log('Validation errors:', newErrors)
    }
    return isValid
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    console.log('Form submitted', { formData, faid, includedFaids })
    
    if (!currentUser) {
      showToast('User not authenticated', 'error')
      return
    }

    // Role check: Only ANALYST can create PTPs
    if (currentUser.role !== 'ANALYST') {
      showToast('Only Collection Analysts can create Promise to Pay records', 'error')
      return
    }

    if (!validateForm()) {
      console.log('Validation failed', errors)
      return
    }

    setIsSubmitting(true)

    try {
      const promisedAmount = parseFloat(formData.promised_amount)

      // Create PTPs for all included FAIDs
      const faidsToProcess = includedFaids.length > 0 ? includedFaids : [faid]
      const createdPTPs: PTP[] = []
      const creationErrors: string[] = []

      for (const targetFaid of faidsToProcess) {
        try {
          // Create PTP payload
          const ptpPayload = {
            faid: targetFaid,
            activity_id: activityId || undefined,
            promised_amount: promisedAmount,
            promised_date: formData.promised_date,
            status: 'PENDING' as const,
            notes: formData.notes || undefined,
            created_by: String(currentUser.id),
          }

          const createdPTP = await mockApi.ptps.create(ptpPayload)
          createdPTPs.push(createdPTP)
        } catch (error) {
          console.error(`Error creating PTP for ${targetFaid}:`, error)
          creationErrors.push(`${targetFaid}: ${error instanceof Error ? error.message : 'Failed to create PTP'}`)
        }
      }

      // Invalidate and refetch data to refresh PTP list for all affected accounts
      faidsToProcess.forEach(targetFaid => {
        queryClient.invalidateQueries({ queryKey: ['account', targetFaid] })
        queryClient.invalidateQueries({ queryKey: ['ptps', targetFaid] })
      })
      queryClient.invalidateQueries({ queryKey: ['ptps'] })

      // Show results
      if (createdPTPs.length > 0) {
        if (createdPTPs.length === 1) {
          showToast('PTP created successfully!', 'success')
          // Show AI prediction message for single PTP
          setTimeout(() => {
            showToast(
              `AI predicts ${createdPTPs[0].break_probability}% chance of this PTP being broken based on payment history.`,
              'info'
            )
          }, 500)
        } else {
          showToast(`Successfully created ${createdPTPs.length} PTPs!`, 'success')
        }
      }

      if (creationErrors.length > 0) {
        showToast(
          `Created ${createdPTPs.length} PTP(s), but ${creationErrors.length} failed: ${creationErrors.join('; ')}`,
          'error'
        )
      }

      // Reset form
      setFormData({
        promised_amount: '',
        promised_date: getMinDate(),
        notes: '',
      })

      // Close modal only if all succeeded or at least one succeeded
      if (createdPTPs.length > 0) {
        onClose()
      }
    } catch (error) {
      console.error('Error creating PTP:', error)
      showToast(
        error instanceof Error ? error.message : 'Failed to create PTP. Please try again.',
        'error'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  // Format amount for display (remove non-numeric characters except decimal)
  const formatAmountInput = (value: string): string => {
    // Remove all non-numeric characters except decimal point
    const cleaned = value.replace(/[^\d.]/g, '')
    // Ensure only one decimal point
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
      promised_amount: formatted,
    }))
    if (errors.promised_amount) {
      setErrors((prev) => ({
        ...prev,
        promised_amount: undefined,
      }))
    }
  }

  // Get formatted amount display
  const getAmountDisplay = (): string => {
    if (!formData.promised_amount) return ''
    const amount = parseFloat(formData.promised_amount)
    if (isNaN(amount)) return ''
    return formatCurrency(amount)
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
          <h2 className="text-2xl font-semibold text-navy">Create Promise to Pay</h2>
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
          {/* Company Name */}
          {corporationName && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Company Name
              </label>
              <Input
                type="text"
                value={corporationName}
                disabled
                readOnly
                className="bg-gray-50 cursor-not-allowed font-semibold"
              />
            </div>
          )}

          {/* Account Selection Info */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Accounts Included
            </label>
            <div className="bg-gray-50 rounded-md p-4 border border-gray-200">
              {/* Show badge only if there are multiple accounts to choose from */}
              {allCorporationAccounts && allCorporationAccounts.length > 1 && (
                <div className="flex items-center gap-2 mb-3">
                  <Badge 
                    variant={isAllAccountsSelected ? "default" : "secondary"}
                    className={isAllAccountsSelected ? "bg-cyan text-white" : ""}
                  >
                    {isAllAccountsSelected ? "All Accounts Selected" : "Selected Accounts Only"}
                  </Badge>
                  <span className="text-sm text-gray-600">
                    ({includedFaids.length} of {allCorporationAccounts.length} {allCorporationAccounts.length === 1 ? 'account' : 'accounts'})
                  </span>
                </div>
              )}
              {allCorporationAccounts && allCorporationAccounts.length === 1 && (
                <div className="mb-3">
                  <span className="text-sm text-gray-600">
                    Single account for this company
                  </span>
                </div>
              )}
              <div className="space-y-2">
                {includedAccounts.length > 0 ? (
                  includedAccounts.map((account) => (
                    <div 
                      key={account.faid}
                      className="flex items-center justify-between p-2 bg-white rounded border border-gray-200"
                    >
                      <div className="flex-1">
                        <div className="text-sm font-medium text-gray-900">{account.faid}</div>
                        <div className="text-xs text-gray-500">{account.accountName}</div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="flex items-center justify-between p-2 bg-white rounded border border-gray-200">
                    <div className="flex-1">
                      <div className="text-sm font-medium text-gray-900">{faid}</div>
                      <div className="text-xs text-gray-500">{accountName}</div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Promised Amount */}
          <div>
            <label htmlFor="promised_amount" className="block text-sm font-medium text-gray-700 mb-1">
              Promised Amount <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Input
                id="promised_amount"
                name="promised_amount"
                type="text"
                value={formData.promised_amount}
                onChange={handleAmountChange}
                placeholder="0.00"
                className={errors.promised_amount ? 'border-red-500' : ''}
              />
              {formData.promised_amount && (
                <div className="mt-1 text-sm text-gray-600">
                  {getAmountDisplay()}
                </div>
              )}
            </div>
            {errors.promised_amount && (
              <p className="mt-1 text-sm text-red-500">{errors.promised_amount}</p>
            )}
          </div>

          {/* Promised Date */}
          <div>
            <label htmlFor="promised_date" className="block text-sm font-medium text-gray-700 mb-1">
              Promised Date <span className="text-red-500">*</span>
            </label>
            <Input
              id="promised_date"
              name="promised_date"
              type="date"
              value={formData.promised_date}
              onChange={handleChange}
              min={getMinDate()}
              className={errors.promised_date ? 'border-red-500' : ''}
              required
            />
            {errors.promised_date && (
              <p className="mt-1 text-sm text-red-500">{errors.promised_date}</p>
            )}
          </div>

          {/* Notes */}
          <div>
            <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-1">
              Notes (Optional)
            </label>
            <textarea
              id="notes"
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              rows={4}
              placeholder="Enter notes about this promise to pay..."
              className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            />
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
              {isSubmitting ? 'Creating...' : 'Create PTP'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
