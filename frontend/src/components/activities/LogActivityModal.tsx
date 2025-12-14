import { useState, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { mockApi } from '@/api/mockApi'
import { useAuthStore } from '@/store/authStore'
import type { ActivityType, Outcome } from '@/types'

interface LogActivityModalProps {
  accountId: number
  accountFaid: string
  isOpen: boolean
  onClose: () => void
}

const ACTIVITY_TYPES: { value: ActivityType; label: string }[] = [
  { value: 'CALL', label: 'Call' },
  { value: 'EMAIL', label: 'Email' },
  { value: 'SMS', label: 'SMS' },
  { value: 'VISIT', label: 'Visit' },
  { value: 'MEETING', label: 'Meeting' },
  { value: 'OTHER', label: 'Letter' }, // Using OTHER for Letter
  { value: 'FOLLOW_UP', label: 'Internal' }, // Using FOLLOW_UP for Internal
]

const OUTCOMES: { value: Outcome; label: string }[] = [
  { value: 'PROMISE_TO_PAY', label: 'Promise to Pay' },
  { value: 'PAYMENT_RECEIVED', label: 'Payment Received' },
  { value: 'NO_RESPONSE', label: 'No Response' },
  { value: 'DISPUTED', label: 'Disputed' },
  { value: 'ESCALATED', label: 'Escalated' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'FOLLOW_UP_REQUIRED', label: 'Follow-up Required' },
  { value: 'OTHER', label: 'Other' },
]

// Helper to get current datetime in format for datetime-local input
const getCurrentDateTime = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  return `${year}-${month}-${day}T${hours}:${minutes}`
}

export function LogActivityModal({
  accountId,
  accountFaid,
  isOpen,
  onClose,
}: LogActivityModalProps) {
  const queryClient = useQueryClient()
  const currentUser = useAuthStore((state) => state.currentUser)
  
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    activityType: '' as ActivityType | '',
    activityDate: getCurrentDateTime(),
    contactPerson: '',
    outcome: '' as Outcome | '',
    notes: '',
    followUpDate: '',
    followUpAction: '',
  })

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setFormData({
        activityType: '' as ActivityType | '',
        activityDate: getCurrentDateTime(),
        contactPerson: '',
        outcome: '' as Outcome | '',
        notes: '',
        followUpDate: '',
        followUpAction: '',
      })
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!currentUser) {
      alert('User not authenticated')
      return
    }

    if (!formData.activityType || !formData.outcome || !formData.activityDate) {
      alert('Please fill in all required fields')
      return
    }

    setIsSubmitting(true)

    try {
      // Format datetime for API
      const performedDate = new Date(formData.activityDate).toISOString()
      
      // Create activity payload
      const activityPayload = {
        accountId,
        performedById: currentUser.id,
        activityType: formData.activityType,
        outcome: formData.outcome,
        subject: formData.contactPerson ? `Contact: ${formData.contactPerson}` : undefined,
        description: formData.notes || undefined,
        performedDate,
        nextFollowUpDate: formData.followUpDate || undefined,
        isCompleted: true,
      }

      await mockApi.activities.create(activityPayload)

      // Show success message
      alert('Activity logged successfully!')

      // Reset form
      setFormData({
        activityType: '' as ActivityType | '',
        activityDate: getCurrentDateTime(),
        contactPerson: '',
        outcome: '' as Outcome | '',
        notes: '',
        followUpDate: '',
        followUpAction: '',
      })

      // Invalidate and refetch account data to refresh activity list
      queryClient.invalidateQueries({ queryKey: ['account', accountFaid] })

      // Close modal
      onClose()
    } catch (error) {
      console.error('Error logging activity:', error)
      alert('Failed to log activity. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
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
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-2xl font-semibold text-navy">Log Activity</h2>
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
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Activity Type */}
          <div>
            <label htmlFor="activityType" className="block text-sm font-medium text-gray-700 mb-1">
              Activity Type <span className="text-red-500">*</span>
            </label>
            <select
              id="activityType"
              name="activityType"
              value={formData.activityType}
              onChange={handleChange}
              required
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <option value="">Select activity type</option>
              {ACTIVITY_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          {/* Activity Date */}
          <div>
            <label htmlFor="activityDate" className="block text-sm font-medium text-gray-700 mb-1">
              Activity Date <span className="text-red-500">*</span>
            </label>
            <Input
              id="activityDate"
              name="activityDate"
              type="datetime-local"
              value={formData.activityDate}
              onChange={handleChange}
              required
            />
          </div>

          {/* Contact Person */}
          <div>
            <label htmlFor="contactPerson" className="block text-sm font-medium text-gray-700 mb-1">
              Contact Person
            </label>
            <Input
              id="contactPerson"
              name="contactPerson"
              type="text"
              value={formData.contactPerson}
              onChange={handleChange}
              placeholder="Enter contact person name"
            />
          </div>

          {/* Outcome */}
          <div>
            <label htmlFor="outcome" className="block text-sm font-medium text-gray-700 mb-1">
              Outcome <span className="text-red-500">*</span>
            </label>
            <select
              id="outcome"
              name="outcome"
              value={formData.outcome}
              onChange={handleChange}
              required
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <option value="">Select outcome</option>
              {OUTCOMES.map((outcome) => (
                <option key={outcome.value} value={outcome.value}>
                  {outcome.label}
                </option>
              ))}
            </select>
          </div>

          {/* Notes */}
          <div>
            <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-1">
              Notes
            </label>
            <textarea
              id="notes"
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              rows={4}
              placeholder="Enter activity notes..."
              className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>

          {/* Follow-up Date */}
          <div>
            <label htmlFor="followUpDate" className="block text-sm font-medium text-gray-700 mb-1">
              Follow-up Date
            </label>
            <Input
              id="followUpDate"
              name="followUpDate"
              type="date"
              value={formData.followUpDate}
              onChange={handleChange}
            />
          </div>

          {/* Follow-up Action */}
          <div>
            <label htmlFor="followUpAction" className="block text-sm font-medium text-gray-700 mb-1">
              Follow-up Action
            </label>
            <Input
              id="followUpAction"
              name="followUpAction"
              type="text"
              value={formData.followUpAction}
              onChange={handleChange}
              placeholder="Enter follow-up action"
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
              {isSubmitting ? 'Logging...' : 'Log Activity'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

