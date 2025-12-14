import { useState, useEffect } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { mockApi } from '@/api/mockApi'
import { useToast } from '@/hooks/useToast'
import { formatCurrency } from '@/lib/formatters'
import type { Installment, PaymentArrangement } from '@/types'

interface MarkInstallmentPaidModalProps {
  isOpen: boolean
  onClose: () => void
  installment: Installment
  arrangement: PaymentArrangement
  onSuccess?: () => void
}

/**
 * Format date for input (YYYY-MM-DD)
 */
function formatDateForInput(dateString?: string): string {
  if (!dateString) {
    const today = new Date()
    const year = today.getFullYear()
    const month = String(today.getMonth() + 1).padStart(2, '0')
    const day = String(today.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }
  return dateString.split('T')[0]
}

export function MarkInstallmentPaidModal({
  isOpen,
  onClose,
  installment,
  arrangement,
  onSuccess,
}: MarkInstallmentPaidModalProps) {
  const queryClient = useQueryClient()
  const { showToast } = useToast()

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    amount_paid: installment.amount_paid > 0 ? String(installment.amount_paid) : String(installment.amount_due),
    paid_date: formatDateForInput(installment.paid_date),
  })
  const [errors, setErrors] = useState<{
    amount_paid?: string
    paid_date?: string
  }>({})

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setFormData({
        amount_paid: installment.amount_paid > 0 ? String(installment.amount_paid) : String(installment.amount_due),
        paid_date: formatDateForInput(installment.paid_date),
      })
      setErrors({})
    }
  }, [isOpen, installment])

  if (!isOpen) return null

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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

    const amount = parseFloat(formData.amount_paid)
    if (!formData.amount_paid || isNaN(amount) || amount <= 0) {
      newErrors.amount_paid = 'Amount paid must be greater than 0'
    } else if (amount > installment.amount_due) {
      newErrors.amount_paid = `Amount paid cannot exceed amount due (${formatCurrency(installment.amount_due)})`
    }

    if (!formData.paid_date) {
      newErrors.paid_date = 'Paid date is required'
    } else {
      const paidDate = new Date(formData.paid_date)
      const today = new Date()
      today.setHours(23, 59, 59, 999) // Set to end of today
      if (paidDate > today) {
        newErrors.paid_date = 'Paid date cannot be in the future'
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
      const amountPaid = parseFloat(formData.amount_paid)
      const paidDate = formData.paid_date

      await mockApi.arrangements.updateInstallment(
        installment.installment_id,
        amountPaid,
        paidDate
      )

      // Show success toast
      showToast('Installment payment recorded successfully!', 'success')

      // Invalidate and refetch data
      queryClient.invalidateQueries({ queryKey: ['arrangementInstallments', arrangement.arrangement_id] })
      queryClient.invalidateQueries({ queryKey: ['arrangement', arrangement.arrangement_id] })
      queryClient.invalidateQueries({ queryKey: ['arrangements'] })

      // Call success callback
      if (onSuccess) {
        onSuccess()
      }

      // Close modal
      onClose()
    } catch (error) {
      console.error('Error updating installment:', error)
      showToast(
        error instanceof Error
          ? error.message
          : 'Failed to record payment. Please try again.',
        'error'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const remainingAmount = installment.amount_due - installment.amount_paid
  const suggestedAmount = remainingAmount > 0 ? remainingAmount : installment.amount_due

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md mx-4 z-50">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-navy">Mark Installment as Paid</h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-6">
            {/* Installment Info */}
            <div className="bg-gray-50 rounded-lg p-4 space-y-2">
              <div className="text-sm font-medium text-gray-700">Installment Details</div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-gray-600">Installment #</div>
                  <div className="font-semibold text-navy">#{installment.installment_number}</div>
                </div>
                <div>
                  <div className="text-gray-600">Due Date</div>
                  <div className="font-semibold text-navy">
                    {new Date(installment.due_date).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </div>
                </div>
                <div>
                  <div className="text-gray-600">Amount Due</div>
                  <div className="font-semibold text-navy">
                    {formatCurrency(installment.amount_due)}
                  </div>
                </div>
                <div>
                  <div className="text-gray-600">Amount Paid</div>
                  <div className="font-semibold text-navy">
                    {formatCurrency(installment.amount_paid)}
                  </div>
                </div>
              </div>
              {remainingAmount > 0 && (
                <div className="pt-2 border-t border-gray-200">
                  <div className="text-sm text-gray-600">
                    Remaining: <span className="font-semibold text-red">{formatCurrency(remainingAmount)}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Amount Paid */}
            <div>
              <label htmlFor="amount_paid" className="block text-sm font-medium text-gray-700 mb-1">
                Amount Paid <span className="text-red">*</span>
              </label>
              <Input
                id="amount_paid"
                name="amount_paid"
                type="number"
                step="0.01"
                min="0"
                max={installment.amount_due}
                value={formData.amount_paid}
                onChange={handleChange}
                className={`mt-1 ${errors.amount_paid ? 'border-red' : ''}`}
                placeholder={formatCurrency(suggestedAmount)}
              />
              {errors.amount_paid && (
                <p className="mt-1 text-sm text-red">{errors.amount_paid}</p>
              )}
              <p className="mt-1 text-xs text-gray-500">
                Maximum: {formatCurrency(installment.amount_due)}
              </p>
            </div>

            {/* Paid Date */}
            <div>
              <label htmlFor="paid_date" className="block text-sm font-medium text-gray-700 mb-1">
                Paid Date <span className="text-red">*</span>
              </label>
              <Input
                id="paid_date"
                name="paid_date"
                type="date"
                value={formData.paid_date}
                onChange={handleChange}
                max={new Date().toISOString().split('T')[0]}
                className={`mt-1 ${errors.paid_date ? 'border-red' : ''}`}
              />
              {errors.paid_date && (
                <p className="mt-1 text-sm text-red">{errors.paid_date}</p>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200">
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
              className="bg-cyan hover:bg-cyan/90 text-white"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Recording...' : 'Record Payment'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

