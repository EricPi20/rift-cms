import { useState, useMemo } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
// Date utility functions
const formatDate = (date: Date): string => {
  return date.toISOString().split('T')[0]
}

const formatDateDisplay = (date: Date): string => {
  return date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
}

const addDays = (date: Date, days: number): Date => {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

const subDays = (date: Date, days: number): Date => {
  return addDays(date, -days)
}

const parseISO = (dateString: string): Date => {
  return new Date(dateString + 'T00:00:00')
}

const isToday = (date: Date): boolean => {
  const today = new Date()
  return date.toDateString() === today.toDateString()
}

const isSameDay = (date1: Date, date2: Date): boolean => {
  return date1.toDateString() === date2.toDateString()
}
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Phone,
  PhoneCall,
  Mail,
  MessageSquare,
  Search,
  FileText,
  Calculator,
  AlertTriangle,
  Users,
  Coffee,
  BookOpen,
  MoreHorizontal,
  Plus,
  Edit,
  Trash2,
  Play,
  Square,
  Calendar,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { mockApi } from '@/api/mockApi'
import { useAuthStore } from '@/store/authStore'
import { TimeEntryModal } from '@/components/assistant/TimeEntryModal'
import type { TimeLogEntry, TimeLogActivity, DailyTimeSummary } from '@/types'

const ACTIVITY_ICONS: Record<TimeLogActivity, React.ReactNode> = {
  CALL_ATTEMPT: <Phone className="h-4 w-4" />,
  CALL_CONNECTED: <PhoneCall className="h-4 w-4" />,
  EMAIL_SENT: <Mail className="h-4 w-4" />,
  SMS_SENT: <MessageSquare className="h-4 w-4" />,
  RESEARCH: <Search className="h-4 w-4" />,
  DOCUMENTATION: <FileText className="h-4 w-4" />,
  RECONCILIATION: <Calculator className="h-4 w-4" />,
  PTP_FOLLOWUP: <Clock className="h-4 w-4" />,
  ESCALATION_HANDLING: <AlertTriangle className="h-4 w-4" />,
  MEETING: <Users className="h-4 w-4" />,
  BREAK: <Coffee className="h-4 w-4" />,
  TRAINING: <BookOpen className="h-4 w-4" />,
  OTHER: <MoreHorizontal className="h-4 w-4" />,
}

const ACTIVITY_LABELS: Record<TimeLogActivity, string> = {
  CALL_ATTEMPT: 'Call Attempt',
  CALL_CONNECTED: 'Call Connected',
  EMAIL_SENT: 'Email Sent',
  SMS_SENT: 'SMS Sent',
  RESEARCH: 'Research',
  DOCUMENTATION: 'Documentation',
  RECONCILIATION: 'Reconciliation',
  PTP_FOLLOWUP: 'PTP Follow-up',
  ESCALATION_HANDLING: 'Escalation Handling',
  MEETING: 'Meeting',
  BREAK: 'Break',
  TRAINING: 'Training',
  OTHER: 'Other',
}

export default function DailyTimeLogPage() {
  const navigate = useNavigate()
  const currentUser = useAuthStore((state) => state.currentUser)
  const queryClient = useQueryClient()

  const [selectedDate, setSelectedDate] = useState(new Date())
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingEntry, setEditingEntry] = useState<TimeLogEntry | undefined>()
  const [deletingEntryId, setDeletingEntryId] = useState<string | null>(null)

  const dateString = formatDate(selectedDate)

  // Fetch time log entries for selected date
  const { data: timeLogEntries = [], isLoading } = useQuery({
    queryKey: ['timeLogs', currentUser?.id, dateString],
    queryFn: () => {
      if (!currentUser?.id) return []
      return mockApi.timeLogs.getByDate(String(currentUser.id), dateString)
    },
    enabled: !!currentUser?.id,
  })

  // Fetch daily summary
  const { data: dailySummary } = useQuery({
    queryKey: ['timeLogSummary', 'daily', currentUser?.id, dateString],
    queryFn: () => {
      if (!currentUser?.id) return null
      return mockApi.timeLogs.getDailySummary(String(currentUser.id), dateString)
    },
    enabled: !!currentUser?.id,
  })

  // Fetch active timer
  const { data: activeTimer } = useQuery({
    queryKey: ['timeLogs', 'active', currentUser?.id],
    queryFn: () => {
      if (!currentUser?.id) return null
      return mockApi.timeLogs.getActiveEntry(String(currentUser.id))
    },
    enabled: !!currentUser?.id,
    refetchInterval: 1000, // Update every second for live timer
  })

  // Calculate summary stats from entries if summary not available
  const summary = useMemo(() => {
    if (dailySummary) return dailySummary

    const totalMinutes = timeLogEntries.reduce((sum, entry) => sum + entry.duration_minutes, 0)
    const productiveMinutes = timeLogEntries
      .filter((e) => e.activity_type !== 'BREAK' && e.activity_type !== 'TRAINING')
      .reduce((sum, entry) => sum + entry.duration_minutes, 0)

    const accountsWorked = new Set(timeLogEntries.filter((e) => e.faid).map((e) => e.faid)).size
    const callsMade = timeLogEntries.filter(
      (e) => e.activity_type === 'CALL_ATTEMPT' || e.activity_type === 'CALL_CONNECTED'
    ).length
    const callsConnected = timeLogEntries.filter((e) => e.activity_type === 'CALL_CONNECTED').length
    const emailsSent = timeLogEntries.filter((e) => e.activity_type === 'EMAIL_SENT').length

    return {
      log_date: dateString,
      user_id: String(currentUser?.id || ''),
      total_hours: totalMinutes / 60,
      productive_hours: productiveMinutes / 60,
      accounts_worked: accountsWorked,
      calls_made: callsMade,
      calls_connected: callsConnected,
      emails_sent: emailsSent,
      entries: timeLogEntries,
    }
  }, [dailySummary, timeLogEntries, dateString, currentUser?.id])

  // Format hours display
  const formatHours = (hours: number): string => {
    const h = Math.floor(hours)
    const m = Math.round((hours - h) * 60)
    if (m === 0) return `${h}h`
    return `${h}h ${m}m`
  }

  // Format duration
  const formatDuration = (minutes: number): string => {
    if (minutes < 60) return `${minutes}m`
    const h = Math.floor(minutes / 60)
    const m = minutes % 60
    if (m === 0) return `${h}h`
    return `${h}h ${m}m`
  }

  // Get progress color
  const getProgressColor = (hours: number): string => {
    if (hours >= 8) return 'bg-green'
    if (hours >= 6) return 'bg-amber'
    return 'bg-red'
  }

  // Handle date navigation
  const handlePreviousDay = () => {
    setSelectedDate(subDays(selectedDate, 1))
  }

  const handleNextDay = () => {
    const tomorrow = addDays(selectedDate, 1)
    if (isToday(tomorrow) || tomorrow < new Date()) {
      setSelectedDate(tomorrow)
    }
  }

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newDate = parseISO(e.target.value)
    if (newDate <= new Date()) {
      setSelectedDate(newDate)
    }
  }

  // Handle entry actions
  const handleEdit = (entry: TimeLogEntry) => {
    setEditingEntry(entry)
    setIsModalOpen(true)
  }

  const handleDelete = async (entryId: string) => {
    if (!confirm('Are you sure you want to delete this time entry?')) return

    setDeletingEntryId(entryId)
    try {
      await mockApi.timeLogs.delete(entryId)
      queryClient.invalidateQueries({ queryKey: ['timeLogs'] })
      queryClient.invalidateQueries({ queryKey: ['timeLogSummary'] })
    } catch (error) {
      console.error('Error deleting entry:', error)
      alert('Failed to delete entry')
    } finally {
      setDeletingEntryId(null)
    }
  }

  const handleStartTimer = async (faid: string | null, activityType: TimeLogActivity) => {
    if (!currentUser?.id) return

    try {
      await mockApi.timeLogs.startTimer(String(currentUser.id), faid, activityType)
      queryClient.invalidateQueries({ queryKey: ['timeLogs', 'active'] })
    } catch (error) {
      console.error('Error starting timer:', error)
      alert('Failed to start timer')
    }
  }

  const handleStopTimer = async (entryId: string) => {
    try {
      await mockApi.timeLogs.stopTimer(entryId)
      queryClient.invalidateQueries({ queryKey: ['timeLogs'] })
      queryClient.invalidateQueries({ queryKey: ['timeLogSummary'] })
      queryClient.invalidateQueries({ queryKey: ['timeLogs', 'active'] })
    } catch (error) {
      console.error('Error stopping timer:', error)
      alert('Failed to stop timer')
    }
  }

  // Group entries by account
  const entriesByAccount = useMemo(() => {
    const grouped = new Map<string, { entries: TimeLogEntry[]; totalMinutes: number }>()
    const nonAccountEntries: TimeLogEntry[] = []

    timeLogEntries.forEach((entry) => {
      if (!entry.faid) {
        nonAccountEntries.push(entry)
        return
      }

      const key = entry.faid
      if (!grouped.has(key)) {
        grouped.set(key, { entries: [], totalMinutes: 0 })
      }
      const group = grouped.get(key)!
      group.entries.push(entry)
      group.totalMinutes += entry.duration_minutes
    })

    return { grouped, nonAccountEntries }
  }, [timeLogEntries])

  // Activity type breakdown
  const activityBreakdown = useMemo(() => {
    const breakdown = new Map<TimeLogActivity, number>()
    timeLogEntries.forEach((entry) => {
      const current = breakdown.get(entry.activity_type) || 0
      breakdown.set(entry.activity_type, current + entry.duration_minutes)
    })
    return breakdown
  }, [timeLogEntries])

  if (!currentUser || currentUser.role !== 'COLLECTION_ASSISTANT') {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-navy mb-4">My Time Log</h1>
          <p className="text-gray-600">This page is only available for Collection Assistants.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-navy">My Time Log</h1>
            <p className="text-gray-600 mt-1">Track your daily activities and time spent</p>
          </div>
          <Button
            onClick={() => navigate('/assistant/weekly-summary')}
            variant="outline"
          >
            View Weekly Summary
          </Button>
        </div>

        {/* Date Navigation */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <Button
                variant="outline"
                size="icon"
                onClick={handlePreviousDay}
                disabled={isToday(selectedDate) && isSameDay(selectedDate, new Date())}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <div className="flex items-center gap-2 flex-1">
                <Calendar className="h-5 w-5 text-gray-500" />
                <input
                  type="date"
                  value={dateString}
                  onChange={handleDateChange}
                  max={formatDate(new Date())}
                  className="text-lg font-semibold text-navy border-none bg-transparent focus:outline-none cursor-pointer"
                />
                <span className="text-gray-500">
                  {formatDateDisplay(selectedDate)}
                </span>
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={handleNextDay}
                disabled={!isToday(selectedDate) || isSameDay(selectedDate, new Date())}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Daily Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Hours */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Total Hours</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-navy mb-2">
                {formatHours(summary.total_hours)}
              </div>
              <Progress
                value={(summary.total_hours / 8) * 100}
                className="h-2 mb-2"
              />
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>Target: 8h</span>
                <span className={getProgressColor(summary.total_hours)}>
                  {((summary.total_hours / 8) * 100).toFixed(0)}%
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Productive Hours */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Productive Hours</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-cyan mb-2">
                {formatHours(summary.productive_hours)}
              </div>
              <div className="text-sm text-gray-500">
                {summary.total_hours > 0
                  ? `${((summary.productive_hours / summary.total_hours) * 100).toFixed(0)}% of total`
                  : '0% of total'}
              </div>
            </CardContent>
          </Card>

          {/* Accounts Worked */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Accounts Worked</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-navy mb-2">
                {summary.accounts_worked}
              </div>
              <div className="text-sm text-gray-500">Unique accounts</div>
            </CardContent>
          </Card>

          {/* Calls Made */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Calls Made</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-cyan mb-2">
                {summary.calls_made}
              </div>
              <div className="text-sm text-gray-500">
                {summary.calls_connected} connected
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Timer Section */}
        {activeTimer ? (
          <Card className="bg-yellow/10 border-yellow">
            <CardHeader>
              <CardTitle className="text-navy">Active Timer</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">
                    Currently working on: <span className="font-semibold">{activeTimer.account_name || 'Non-account activity'}</span>
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="outline" className="flex items-center gap-1">
                      {ACTIVITY_ICONS[activeTimer.activity_type]}
                      {ACTIVITY_LABELS[activeTimer.activity_type]}
                    </Badge>
                    <span className="text-2xl font-bold text-navy">
                      {formatDuration(
                        Math.floor((new Date().getTime() - new Date(activeTimer.created_at).getTime()) / 60000)
                      )}
                    </span>
                  </div>
                </div>
                <Button
                  onClick={() => handleStopTimer(activeTimer.entry_id)}
                  variant="destructive"
                  className="bg-red text-white"
                >
                  <Square className="h-4 w-4 mr-2" />
                  Stop Timer
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Quick Timer</CardTitle>
              <CardDescription>Start a timer to track your work</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3">
                <Button
                  onClick={() => setIsModalOpen(true)}
                  className="bg-yellow text-navy hover:bg-yellow/90"
                >
                  <Play className="h-4 w-4 mr-2" />
                  Start Timer
                </Button>
                <span className="text-gray-500">or</span>
                <Button
                  onClick={() => setIsModalOpen(true)}
                  variant="outline"
                >
                  Log without timer
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Time Log Entry Form - Collapsible */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Add Entry</CardTitle>
          </CardHeader>
          <CardContent>
            <Button
              onClick={() => setIsModalOpen(true)}
              className="w-full bg-yellow text-navy hover:bg-yellow/90"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Time Entry
            </Button>
          </CardContent>
        </Card>

        {/* Today's Time Entries Table */}
        <Card>
          <CardHeader>
            <CardTitle>Time Entries</CardTitle>
            <CardDescription>
              {timeLogEntries.length} entries for {selectedDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-gray-500">Loading entries...</div>
            ) : timeLogEntries.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No time entries for this date. Start logging your time!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Time</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Duration</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Account</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Activity</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Description</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Outcome</th>
                      <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {timeLogEntries.map((entry) => (
                      <tr key={entry.entry_id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4 text-sm">
                          {entry.start_time} - {entry.end_time}
                        </td>
                        <td className="py-3 px-4 text-sm font-medium">{formatDuration(entry.duration_minutes)}</td>
                        <td className="py-3 px-4 text-sm">
                          {entry.account_name || <span className="text-gray-400">---</span>}
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant="outline" className="flex items-center gap-1 w-fit">
                            {ACTIVITY_ICONS[entry.activity_type]}
                            {ACTIVITY_LABELS[entry.activity_type]}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-600 max-w-xs truncate">
                          {entry.description}
                        </td>
                        <td className="py-3 px-4">
                          {entry.outcome && (
                            <Badge variant="outline" className="text-xs">
                              {entry.outcome}
                            </Badge>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEdit(entry)}
                              className="h-8 w-8"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(entry.entry_id)}
                              disabled={deletingEntryId === entry.entry_id}
                              className="h-8 w-8 text-red hover:text-red"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-gray-50 font-semibold">
                      <td className="py-3 px-4 text-sm">Total</td>
                      <td className="py-3 px-4 text-sm">{formatDuration(
                        timeLogEntries.reduce((sum, e) => sum + e.duration_minutes, 0)
                      )}</td>
                      <td colSpan={5} className="py-3 px-4 text-sm text-gray-600">
                        Activity breakdown: {Array.from(activityBreakdown.entries())
                          .map(([type, mins]) => `${ACTIVITY_LABELS[type]}: ${formatDuration(mins)}`)
                          .join(', ')}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Time by Account Summary */}
        {entriesByAccount.grouped.size > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Time by Account</CardTitle>
              <CardDescription>Time spent per account today</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Array.from(entriesByAccount.grouped.entries())
                  .sort((a, b) => b[1].totalMinutes - a[1].totalMinutes)
                  .map(([faid, data]) => {
                    const entry = data.entries[0]
                    const percentage = summary.total_hours > 0
                      ? (data.totalMinutes / (summary.total_hours * 60)) * 100
                      : 0

                    return (
                      <div key={faid} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex-1">
                          <div className="font-semibold text-navy">{entry.account_name}</div>
                          <div className="text-sm text-gray-600">{data.entries.length} activities</div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold text-navy">{formatDuration(data.totalMinutes)}</div>
                          <div className="text-sm text-gray-600">{percentage.toFixed(1)}% of day</div>
                        </div>
                      </div>
                    )
                  })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Time Entry Modal */}
        <TimeEntryModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false)
            setEditingEntry(undefined)
          }}
          entry={editingEntry}
          defaultDate={dateString}
        />
      </div>
    </div>
  )
}
