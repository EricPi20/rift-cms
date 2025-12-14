import { useState, useEffect } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { mockApi } from '@/api/mockApi'
import { useToast } from '@/hooks/useToast'
import { formatCurrency } from '@/lib/formatters'
import type { PaymentArrangement } from '@/types'

interface RecordPaymentModalProps {
  isOpen: boolean
  onClose: () => void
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

export function RecordPaymentModal({
  isOpen,
  onClose,
  arrangement,
  onSuccess,
}: RecordPaymentModalProps) {
  const queryClient = useQueryClient()
  const { showToast } = useToast()

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    payment_amount: String(arrangement.total_amount),
    payment_date: formatDateForInput(),
    payment_reference_number: '',
    payment_method: '',
  })
  const [errors, setErrors] = useState<{
    payment_amount?: string
    payment_date?: string
    payment_reference_number?: string
    payment_method?: string
  }>({})

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setFormData({
        payment_amount: String(arrangement.total_amount),
        payment_date: formatDateForInput(),
        payment_reference_number: '',
        payment_method: '',
      })
      setErrors({})
    }
  }, [isOpen, arrangement])

  if (!isOpen) return null

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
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

    const amount = parseFloat(formData.payment_amount)
    if (!formData.payment_amount || isNaN(amount) || amount <= 0) {
      newErrors.payment_amount = 'Payment amount must be greater than 0'
    } else if (amount > arrangement.total_amount) {
      newErrors.payment_amount = `Payment amount cannot exceed final amount (${formatCurrency(arrangement.total_amount)})`
    }

    if (!formData.payment_date) {
      newErrors.payment_date = 'Payment date is required'
    } else {
      const paymentDate = new Date(formData.payment_date)
      const today = new Date()
      today.setHours(23, 59, 59, 999)
      if (paymentDate > today) {
        newErrors.payment_date = 'Payment date cannot be in the future'
      }
    }

    if (!formData.payment_reference_number || formData.payment_reference_number.trim() === '') {
      newErrors.payment_reference_number = 'Payment reference number is required'
    }

    if (!formData.payment_method || formData.payment_method.trim() === '') {
      newErrors.payment_method = 'Payment method is required'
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
      // TODO: Update arrangement with payment details via API
      // For now, we'll use a mock update
      const updatedArrangement = {
        ...arrangement,
        payment_amount: parseFloat(formData.payment_amount),
        payment_date: formData.payment_date,
        payment_reference_number: formData.payment_reference_number,
        payment_method: formData.payment_method,
        payment_status: 'PAID' as const,
        status: 'COMPLETED' as const,
      }

      // In a real implementation, this would be an API call
      // await mockApi.arrangements.recordPayment(arrangement.arrangement_id, {
      //   payment_amount: parseFloat(formData.payment_amount),
      //   payment_date: formData.payment_date,
      //   payment_reference_number: formData.payment_reference_number,
      //   payment_method: formData.payment_method,
      // })

      // Show success toast
      showToast('Payment recorded successfully!', 'success')

      // Invalidate and refetch data
      queryClient.invalidateQueries({ queryKey: ['arrangement', arrangement.arrangement_id] })
      queryClient.invalidateQueries({ queryKey: ['arrangements'] })

      // Call success callback
      if (onSuccess) {
        onSuccess()
      }

      // Close modal
      onClose()
    } catch (error) {
      console.error('Error recording payment:', error)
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

  const finalAmount = arrangement.total_amount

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
          <h2 className="text-xl font-semibold text-navy">Record Payment</h2>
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
            {/* Arrangement Info */}
            <div className="bg-gray-50 rounded-lg p-4 space-y-2">
              <div className="text-sm font-medium text-gray-700">Arrangement Details</div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-gray-600">Arrangement ID</div>
                  <div className="font-semibold text-navy">#{arrangement.arrangement_id}</div>
                </div>
                <div>
                  <div className="text-gray-600">Final Amount</div>
                  <div className="font-semibold text-navy">
                    {formatCurrency(finalAmount)}
                  </div>
                </div>
              </div>
            </div>

            {/* Payment Amount */}
            <div>
              <label htmlFor="payment_amount" className="block text-sm font-medium text-gray-700 mb-1">
                Payment Amount <span className="text-red">*</span>
              </label>
              <Input
                id="payment_amount"
                name="payment_amount"
                type="number"
                step="0.01"
                min="0"
                max={finalAmount}
                value={formData.payment_amount}
                onChange={handleChange}
                className={`mt-1 ${errors.payment_amount ? 'border-red' : ''}`}
                placeholder={formatCurrency(finalAmount)}
              />
              {errors.payment_amount && (
                <p className="mt-1 text-sm text-red">{errors.payment_amount}</p>
              )}
              <p className="mt-1 text-xs text-gray-500">
                Maximum: {formatCurrency(finalAmount)}
              </p>
            </div>

            {/* Payment Date */}
            <div>
              <label htmlFor="payment_date" className="block text-sm font-medium text-gray-700 mb-1">
                Payment Date <span className="text-red">*</span>
              </label>
              <Input
                id="payment_date"
                name="payment_date"
                type="date"
                value={formData.payment_date}
                onChange={handleChange}
                max={new Date().toISOString().split('T')[0]}
                className={`mt-1 ${errors.payment_date ? 'border-red' : ''}`}
              />
              {errors.payment_date && (
                <p className="mt-1 text-sm text-red">{errors.payment_date}</p>
              )}
            </div>

            {/* Payment Reference Number */}
            <div>
              <label htmlFor="payment_reference_number" className="block text-sm font-medium text-gray-700 mb-1">
                Payment Reference Number <span className="text-red">*</span>
              </label>
              <Input
                id="payment_reference_number"
                name="payment_reference_number"
                type="text"
                value={formData.payment_reference_number}
                onChange={handleChange}
                className={`mt-1 ${errors.payment_reference_number ? 'border-red' : ''}`}
                placeholder="Enter reference number"
              />
              {errors.payment_reference_number && (
                <p className="mt-1 text-sm text-red">{errors.payment_reference_number}</p>
              )}
            </div>

            {/* Payment Method */}
            <div>
              <label htmlFor="payment_method" className="block text-sm font-medium text-gray-700 mb-1">
                Payment Method <span className="text-red">*</span>
              </label>
              <select
                id="payment_method"
                name="payment_method"
                value={formData.payment_method}
                onChange={handleChange}
                className={`mt-1 w-full px-3 py-2 border rounded-md ${
                  errors.payment_method ? 'border-red' : 'border-gray-300'
                } focus:outline-none focus:ring-2 focus:ring-cyan focus:border-transparent`}
              >
                <option value="">Select payment method</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="CHECK">Check</option>
                <option value="CASH">Cash</option>
                <option value="CREDIT_CARD">Credit Card</option>
                <option value="ONLINE_PAYMENT">Online Payment</option>
                <option value="OTHER">Other</option>
              </select>
              {errors.payment_method && (
                <p className="mt-1 text-sm text-red">{errors.payment_method}</p>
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

