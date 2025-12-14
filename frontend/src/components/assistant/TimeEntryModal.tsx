import { useState, useEffect, useMemo } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { X, Phone, PhoneCall, Mail, MessageSquare, Search, FileText, Calculator, Clock, AlertTriangle, Users, Coffee, BookOpen, MoreHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { mockApi } from '@/api/mockApi'
import { useAuthStore } from '@/store/authStore'
import { useToast } from '@/hooks/useToast'
import type { TimeLogEntry, TimeLogActivity, AccountAssignment } from '@/types'

interface TimeEntryModalProps {
  isOpen: boolean
  onClose: () => void
  entry?: TimeLogEntry
  defaultDate?: string
  defaultFaid?: string
}

const ACTIVITY_TYPES: Array<{ value: TimeLogActivity; label: string; icon: React.ReactNode }> = [
  { value: 'CALL_ATTEMPT', label: 'Call Attempt', icon: <Phone className="h-4 w-4" /> },
  { value: 'CALL_CONNECTED', label: 'Call Connected', icon: <PhoneCall className="h-4 w-4" /> },
  { value: 'EMAIL_SENT', label: 'Email Sent', icon: <Mail className="h-4 w-4" /> },
  { value: 'SMS_SENT', label: 'SMS Sent', icon: <MessageSquare className="h-4 w-4" /> },
  { value: 'RESEARCH', label: 'Research', icon: <Search className="h-4 w-4" /> },
  { value: 'DOCUMENTATION', label: 'Documentation', icon: <FileText className="h-4 w-4" /> },
  { value: 'RECONCILIATION', label: 'Reconciliation', icon: <Calculator className="h-4 w-4" /> },
  { value: 'PTP_FOLLOWUP', label: 'PTP Follow-up', icon: <Clock className="h-4 w-4" /> },
  { value: 'ESCALATION_HANDLING', label: 'Escalation Handling', icon: <AlertTriangle className="h-4 w-4" /> },
  { value: 'MEETING', label: 'Meeting', icon: <Users className="h-4 w-4" /> },
  { value: 'BREAK', label: 'Break', icon: <Coffee className="h-4 w-4" /> },
  { value: 'TRAINING', label: 'Training', icon: <BookOpen className="h-4 w-4" /> },
  { value: 'OTHER', label: 'Other', icon: <MoreHorizontal className="h-4 w-4" /> },
]

const CALL_OUTCOMES = [
  'Connected',
  'No Answer',
  'Busy',
  'Voicemail',
  'Wrong Number',
  'Callback Scheduled',
]

const ACTIVITY_PLACEHOLDERS: Record<TimeLogActivity, string> = {
  CALL_ATTEMPT: 'Describe the call attempt...',
  CALL_CONNECTED: 'Discussed payment plan options...',
  EMAIL_SENT: 'Sent statement of account...',
  SMS_SENT: 'Payment reminder sent...',
  RESEARCH: 'Reviewed account history...',
  DOCUMENTATION: 'Updated account notes...',
  RECONCILIATION: 'Reconciling payment records, verifying posted payments, matching invoices...',
  PTP_FOLLOWUP: 'Following up on promise to pay...',
  ESCALATION_HANDLING: 'Handling escalated issue...',
  MEETING: 'Meeting with...',
  BREAK: 'Break',
  TRAINING: 'Training session on...',
  OTHER: 'Describe activity...',
}

export function TimeEntryModal({
  isOpen,
  onClose,
  entry,
  defaultDate,
  defaultFaid,
}: TimeEntryModalProps) {
  const queryClient = useQueryClient()
  const currentUser = useAuthStore((state) => state.currentUser)
  const { showToast } = useToast()

  const isEditMode = !!entry
  const today = new Date().toISOString().split('T')[0]
  const currentMonth = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`

  // Get assigned accounts for the assistant
  const { data: assignedAccounts } = useQuery({
    queryKey: ['accountAssignments', 'assistant', currentUser?.id, currentMonth],
    queryFn: () => {
      if (!currentUser?.id) return []
      return mockApi.accountAssignments.getByAssistant(String(currentUser.id), currentMonth)
    },
    enabled: !!currentUser?.id && isOpen,
  })

  const [formData, setFormData] = useState({
    log_date: defaultDate || today,
    faid: defaultFaid || '',
    activity_type: '' as TimeLogActivity | '',
    start_time: '',
    end_time: '',
    description: '',
    outcome: '',
  })

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Calculate duration
  const duration = useMemo(() => {
    if (!formData.start_time || !formData.end_time) return 0

    const [startHours, startMinutes] = formData.start_time.split(':').map(Number)
    const [endHours, endMinutes] = formData.end_time.split(':').map(Number)

    const startTotal = startHours * 60 + startMinutes
    const endTotal = endHours * 60 + endMinutes

    if (endTotal <= startTotal) return 0

    return endTotal - startTotal
  }, [formData.start_time, formData.end_time])

  const durationDisplay = useMemo(() => {
    if (duration === 0) return '0 minutes'
    const hours = Math.floor(duration / 60)
    const minutes = duration % 60
    if (hours === 0) return `${minutes} minute${minutes !== 1 ? 's' : ''}`
    if (minutes === 0) return `${hours} hour${hours !== 1 ? 's' : ''}`
    return `${hours} hour${hours !== 1 ? 's' : ''} ${minutes} minute${minutes !== 1 ? 's' : ''}`
  }, [duration])

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      if (entry) {
        // Edit mode
        setFormData({
          log_date: entry.log_date,
          faid: entry.faid || '',
          activity_type: entry.activity_type,
          start_time: entry.start_time,
          end_time: entry.end_time,
          description: entry.description,
          outcome: entry.outcome || '',
        })
      } else {
        // Create mode - get last entry's end time as default start time
        const lastEntry = queryClient.getQueryData<TimeLogEntry[]>(['timeLogs', currentUser?.id, defaultDate || today])
        const lastEndTime = lastEntry && lastEntry.length > 0
          ? lastEntry[lastEntry.length - 1].end_time
          : ''

        const now = new Date()
        const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`

        setFormData({
          log_date: defaultDate || today,
          faid: defaultFaid || '',
          activity_type: '',
          start_time: lastEndTime || currentTime,
          end_time: currentTime,
          description: '',
          outcome: '',
        })
      }
      setErrors({})
    }
  }, [isOpen, entry, defaultDate, defaultFaid, today, currentUser?.id, queryClient])

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.log_date) {
      newErrors.log_date = 'Date is required'
    }

    // Account is required unless it's a non-account activity
    const isNonAccountActivity = formData.activity_type === 'BREAK' || formData.activity_type === 'TRAINING'
    if (!isNonAccountActivity && !formData.faid) {
      newErrors.faid = 'Account is required for this activity'
    }

    if (!formData.activity_type) {
      newErrors.activity_type = 'Activity type is required'
    }

    if (!formData.start_time) {
      newErrors.start_time = 'Start time is required'
    }

    if (!formData.end_time) {
      newErrors.end_time = 'End time is required'
    }

    if (formData.start_time && formData.end_time) {
      const [startHours, startMinutes] = formData.start_time.split(':').map(Number)
      const [endHours, endMinutes] = formData.end_time.split(':').map(Number)
      const startTotal = startHours * 60 + startMinutes
      const endTotal = endHours * 60 + endMinutes

      if (endTotal <= startTotal) {
        newErrors.end_time = 'End time must be after start time'
      }

      // Check if end time is in the future
      const now = new Date()
      const entryDate = new Date(formData.log_date)
      const isToday = entryDate.toDateString() === now.toDateString()
      if (isToday) {
        const currentTotal = now.getHours() * 60 + now.getMinutes()
        if (endTotal > currentTotal) {
          newErrors.end_time = 'End time cannot be in the future'
        }
      }
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Description is required'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validate()) {
      return
    }

    if (!currentUser) {
      showToast('Please log in to create time entries', 'error')
      return
    }

    setIsSubmitting(true)

    try {
      const selectedAccount = assignedAccounts?.find((a) => a.faid === formData.faid)
      const isNonAccountActivity = formData.activity_type === 'BREAK' || formData.activity_type === 'TRAINING'

      // Get corporation name if available
      let corpName: string | undefined
      if (selectedAccount?.corp_id) {
        // Try to get from account assignment or fetch from API
        // For now, we'll leave it undefined and populate it in mock data
        corpName = undefined
      }

      const entryData = {
        user_id: String(currentUser.id),
        user_name: currentUser.name,
        log_date: formData.log_date,
        faid: isNonAccountActivity ? null : (formData.faid || null),
        account_name: selectedAccount?.account_name,
        corp_id: selectedAccount?.corp_id,
        corp_name: corpName,
        activity_type: formData.activity_type as TimeLogActivity,
        start_time: formData.start_time,
        end_time: formData.end_time,
        duration_minutes: duration,
        description: formData.description.trim(),
        outcome: formData.activity_type === 'CALL_ATTEMPT' || formData.activity_type === 'CALL_CONNECTED'
          ? formData.outcome
          : undefined,
      }

      if (isEditMode && entry) {
        await mockApi.timeLogs.update(entry.entry_id, entryData)
        showToast('Time entry updated successfully', 'success')
      } else {
        await mockApi.timeLogs.create(entryData)
        showToast('Time entry created successfully', 'success')
      }

      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: ['timeLogs'] })
      queryClient.invalidateQueries({ queryKey: ['timeLogSummary'] })

      onClose()
    } catch (error) {
      console.error('Error saving time entry:', error)
      showToast(
        error instanceof Error ? error.message : 'Failed to save time entry',
        'error'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const showOutcome = formData.activity_type === 'CALL_ATTEMPT' || formData.activity_type === 'CALL_CONNECTED'
  const isNonAccountActivity = formData.activity_type === 'BREAK' || formData.activity_type === 'TRAINING'
  const selectedActivity = ACTIVITY_TYPES.find((a) => a.value === formData.activity_type)

  if (!isOpen) return null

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
          <h2 className="text-2xl font-semibold text-navy">
            {isEditMode ? 'Edit Time Entry' : 'Log Time'}
          </h2>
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
          {/* Date */}
          <div>
            <label htmlFor="log_date" className="block text-sm font-medium text-gray-700 mb-1">
              Date <span className="text-red-500">*</span>
            </label>
            <Input
              id="log_date"
              name="log_date"
              type="date"
              value={formData.log_date}
              onChange={handleChange}
              required
              max={today}
              className={errors.log_date ? 'border-red-500' : ''}
            />
            {errors.log_date && (
              <p className="text-sm text-red-500 mt-1">{errors.log_date}</p>
            )}
          </div>

          {/* Account */}
          <div>
            <label htmlFor="faid" className="block text-sm font-medium text-gray-700 mb-1">
              Account {!isNonAccountActivity && <span className="text-red-500">*</span>}
            </label>
            <select
              id="faid"
              name="faid"
              value={formData.faid}
              onChange={handleChange}
              required={!isNonAccountActivity}
              disabled={isNonAccountActivity}
              className={`flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${errors.faid ? 'border-red-500' : ''} ${isNonAccountActivity ? 'bg-gray-50 cursor-not-allowed' : ''}`}
            >
              <option value="">{isNonAccountActivity ? 'Non-account activity' : 'Select account'}</option>
              {assignedAccounts?.map((acc) => (
                <option key={acc.faid} value={acc.faid}>
                  {acc.faid} - {acc.account_name} {acc.corp_id ? `(${acc.corp_id})` : ''}
                </option>
              ))}
            </select>
            {errors.faid && (
              <p className="text-sm text-red-500 mt-1">{errors.faid}</p>
            )}
          </div>

          {/* Activity Type */}
          <div>
            <label htmlFor="activity_type" className="block text-sm font-medium text-gray-700 mb-1">
              Activity Type <span className="text-red-500">*</span>
            </label>
            <select
              id="activity_type"
              name="activity_type"
              value={formData.activity_type}
              onChange={handleChange}
              required
              className={`flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${errors.activity_type ? 'border-red-500' : ''}`}
            >
              <option value="">Select activity type</option>
              {ACTIVITY_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
            {selectedActivity && (
              <div className="mt-2 flex items-center gap-2">
                <div className="text-cyan">{selectedActivity.icon}</div>
                <Badge variant="outline">{selectedActivity.label}</Badge>
              </div>
            )}
            {errors.activity_type && (
              <p className="text-sm text-red-500 mt-1">{errors.activity_type}</p>
            )}
          </div>

          {/* Time Fields */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="start_time" className="block text-sm font-medium text-gray-700 mb-1">
                Start Time <span className="text-red-500">*</span>
              </label>
              <Input
                id="start_time"
                name="start_time"
                type="time"
                value={formData.start_time}
                onChange={handleChange}
                required
                className={errors.start_time ? 'border-red-500' : ''}
              />
              {errors.start_time && (
                <p className="text-sm text-red-500 mt-1">{errors.start_time}</p>
              )}
            </div>

            <div>
              <label htmlFor="end_time" className="block text-sm font-medium text-gray-700 mb-1">
                End Time <span className="text-red-500">*</span>
              </label>
              <Input
                id="end_time"
                name="end_time"
                type="time"
                value={formData.end_time}
                onChange={handleChange}
                required
                min={formData.start_time || undefined}
                className={errors.end_time ? 'border-red-500' : ''}
              />
              {errors.end_time && (
                <p className="text-sm text-red-500 mt-1">{errors.end_time}</p>
              )}
            </div>
          </div>

          {/* Duration Display */}
          <div>
            <Card className="bg-gray-50">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">Duration:</span>
                  <span className="text-lg font-semibold text-navy">{durationDisplay}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Description */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
              Description <span className="text-red-500">*</span>
            </label>
            <Textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              required
              rows={4}
              placeholder={
                formData.activity_type
                  ? ACTIVITY_PLACEHOLDERS[formData.activity_type as TimeLogActivity]
                  : 'Describe the activity...'
              }
              className={errors.description ? 'border-red-500' : ''}
            />
            {errors.description && (
              <p className="text-sm text-red-500 mt-1">{errors.description}</p>
            )}
          </div>

          {/* Outcome (for calls only) */}
          {showOutcome && (
            <div>
              <label htmlFor="outcome" className="block text-sm font-medium text-gray-700 mb-1">
                Outcome
              </label>
              <select
                id="outcome"
                name="outcome"
                value={formData.outcome}
                onChange={handleChange}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <option value="">Select outcome</option>
                {CALL_OUTCOMES.map((outcome) => (
                  <option key={outcome} value={outcome}>
                    {outcome}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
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
              className="bg-yellow text-navy hover:bg-yellow/90"
            >
              {isSubmitting ? 'Saving...' : isEditMode ? 'Update Entry' : 'Create Entry'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
