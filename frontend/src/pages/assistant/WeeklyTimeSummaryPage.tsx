import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Calendar, Clock, Phone, Mail } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'
import { mockApi } from '@/api/mockApi'
import { useAuthStore } from '@/store/authStore'
import type { TimeLogEntry, WeeklyTimeSummary } from '@/types'

// Date utility functions
const getWeekStart = (date: Date): Date => {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1) // Adjust to Monday
  return new Date(d.setDate(diff))
}

const formatDate = (date: Date): string => {
  return date.toISOString().split('T')[0]
}

const formatDateDisplay = (date: Date): string => {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

const addDays = (date: Date, days: number): Date => {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

const getWeekEnd = (weekStart: Date): Date => {
  return addDays(weekStart, 6)
}

const getWeekDays = (weekStart: Date): Date[] => {
  const days: Date[] = []
  for (let i = 0; i < 7; i++) {
    days.push(addDays(weekStart, i))
  }
  return days
}

export default function WeeklyTimeSummaryPage() {
  const navigate = useNavigate()
  const currentUser = useAuthStore((state) => state.currentUser)

  const [selectedWeekStart, setSelectedWeekStart] = useState(() => getWeekStart(new Date()))
  const weekStartString = formatDate(selectedWeekStart)
  const weekEnd = getWeekEnd(selectedWeekStart)
  const weekEndString = formatDate(weekEnd)

  // Fetch time log entries for the week
  const { data: timeLogEntries = [], isLoading } = useQuery({
    queryKey: ['timeLogs', currentUser?.id, weekStartString, weekEndString],
    queryFn: () => {
      if (!currentUser?.id) return []
      return mockApi.timeLogs.getByDateRange(String(currentUser.id), weekStartString, weekEndString)
    },
    enabled: !!currentUser?.id,
  })

  // Fetch weekly summary
  const { data: weeklySummary } = useQuery({
    queryKey: ['timeLogSummary', 'weekly', currentUser?.id, weekStartString],
    queryFn: () => {
      if (!currentUser?.id) return null
      return mockApi.timeLogs.getWeeklySummary(String(currentUser.id), weekStartString)
    },
    enabled: !!currentUser?.id,
  })

  // Calculate summary stats from entries if summary not available
  const summary = useMemo(() => {
    if (weeklySummary) return weeklySummary

    const totalMinutes = timeLogEntries.reduce((sum, entry) => sum + entry.duration_minutes, 0)
    const accountsWorked = new Set(timeLogEntries.filter((e) => e.faid).map((e) => e.faid)).size
    const callsMade = timeLogEntries.filter(
      (e) => e.activity_type === 'CALL_ATTEMPT' || e.activity_type === 'CALL_CONNECTED'
    ).length

    const daysWithEntries = new Set(timeLogEntries.map((e) => e.log_date)).size

    return {
      week_start_date: weekStartString,
      week_end_date: weekEndString,
      user_id: String(currentUser?.id || ''),
      total_hours: totalMinutes / 60,
      average_hours_per_day: daysWithEntries > 0 ? totalMinutes / 60 / daysWithEntries : 0,
      total_accounts_worked: accountsWorked,
      total_calls_made: callsMade,
      daily_summaries: [],
    }
  }, [weeklySummary, timeLogEntries, weekStartString, weekEndString, currentUser?.id])

  // Daily breakdown data for chart
  const dailyBreakdown = useMemo(() => {
    const weekDays = getWeekDays(selectedWeekStart)
    return weekDays.map((day) => {
      const dayString = formatDate(day)
      const dayEntries = timeLogEntries.filter((e) => e.log_date === dayString)
      const totalMinutes = dayEntries.reduce((sum, e) => sum + e.duration_minutes, 0)
      const productiveMinutes = dayEntries
        .filter((e) => e.activity_type !== 'BREAK' && e.activity_type !== 'TRAINING')
        .reduce((sum, e) => sum + e.duration_minutes, 0)

      return {
        day: day.toLocaleDateString('en-US', { weekday: 'short' }),
        date: day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        hours: totalMinutes / 60,
        productiveHours: productiveMinutes / 60,
        breakHours: (totalMinutes - productiveMinutes) / 60,
      }
    })
  }, [timeLogEntries, selectedWeekStart])

  // Activity type breakdown
  const activityBreakdown = useMemo(() => {
    const breakdown = new Map<string, { minutes: number; label: string; color: string }>()
    const colors = ['#4ABFED', '#10B981', '#F59E0B', '#EF4444', '#1E3A5F', '#FFD100', '#9333EA', '#EC4899']

    timeLogEntries.forEach((entry) => {
      const label = entry.activity_type.replace(/_/g, ' ').toLowerCase()
        .replace(/\b\w/g, (l) => l.toUpperCase())
      const current = breakdown.get(entry.activity_type) || { minutes: 0, label, color: '' }
      breakdown.set(entry.activity_type, {
        ...current,
        minutes: current.minutes + entry.duration_minutes,
        color: colors[breakdown.size % colors.length],
      })
    })

    return Array.from(breakdown.values())
      .sort((a, b) => b.minutes - a.minutes)
      .map((item, index) => ({
        ...item,
        color: colors[index % colors.length],
        hours: item.minutes / 60,
        percentage: timeLogEntries.reduce((sum, e) => sum + e.duration_minutes, 0) > 0
          ? (item.minutes / timeLogEntries.reduce((sum, e) => sum + e.duration_minutes, 0)) * 100
          : 0,
      }))
  }, [timeLogEntries])

  // Top accounts worked
  const topAccounts = useMemo(() => {
    const accountMap = new Map<string, { name: string; minutes: number; count: number; corpName?: string }>()

    timeLogEntries
      .filter((e) => e.faid)
      .forEach((entry) => {
        const key = entry.faid!
        const current = accountMap.get(key) || {
          name: entry.account_name || '',
          minutes: 0,
          count: 0,
          corpName: entry.corp_name,
        }
        accountMap.set(key, {
          ...current,
          minutes: current.minutes + entry.duration_minutes,
          count: current.count + 1,
        })
      })

    return Array.from(accountMap.entries())
      .map(([faid, data]) => ({
        faid,
        ...data,
        hours: data.minutes / 60,
        percentage: summary.total_hours > 0 ? (data.minutes / (summary.total_hours * 60)) * 100 : 0,
      }))
      .sort((a, b) => b.minutes - a.minutes)
      .slice(0, 10)
  }, [timeLogEntries, summary.total_hours])

  // Daily details
  const dailyDetails = useMemo(() => {
    const weekDays = getWeekDays(selectedWeekStart)
    return weekDays.map((day) => {
      const dayString = formatDate(day)
      const dayEntries = timeLogEntries
        .filter((e) => e.log_date === dayString)
        .sort((a, b) => {
          if (a.start_time < b.start_time) return -1
          if (a.start_time > b.start_time) return 1
          return 0
        })
      const totalMinutes = dayEntries.reduce((sum, e) => sum + e.duration_minutes, 0)

      return {
        date: day,
        dateString: dayString,
        entries: dayEntries,
        totalHours: totalMinutes / 60,
      }
    })
  }, [timeLogEntries, selectedWeekStart])

  const handlePreviousWeek = () => {
    setSelectedWeekStart(addDays(selectedWeekStart, -7))
  }

  const handleNextWeek = () => {
    const nextWeek = addDays(selectedWeekStart, 7)
    const today = new Date()
    if (nextWeek <= today) {
      setSelectedWeekStart(nextWeek)
    }
  }

  const formatHours = (hours: number): string => {
    const h = Math.floor(hours)
    const m = Math.round((hours - h) * 60)
    if (m === 0) return `${h}h`
    return `${h}h ${m}m`
  }

  if (!currentUser || currentUser.role !== 'COLLECTION_ASSISTANT') {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-navy mb-4">Weekly Summary</h1>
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
            <h1 className="text-3xl font-bold text-navy">Weekly Summary</h1>
            <p className="text-gray-600 mt-1">View your weekly time log summary and statistics</p>
          </div>
          <Button
            onClick={() => navigate('/assistant/time-log')}
            variant="outline"
          >
            View Daily Log
          </Button>
        </div>

        {/* Week Navigation */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <Button
                variant="outline"
                size="icon"
                onClick={handlePreviousWeek}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <div className="flex items-center gap-2 flex-1">
                <Calendar className="h-5 w-5 text-gray-500" />
                <span className="text-lg font-semibold text-navy">
                  {formatDateDisplay(selectedWeekStart)} - {formatDateDisplay(weekEnd)}
                </span>
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={handleNextWeek}
                disabled={getWeekEnd(addDays(selectedWeekStart, 7)) > new Date()}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Weekly Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Total Hours This Week</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-navy">
                {formatHours(summary.total_hours)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Average Hours Per Day</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-cyan">
                {formatHours(summary.average_hours_per_day)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Total Accounts Worked</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-navy">
                {summary.total_accounts_worked}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Total Calls Made</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-cyan">
                {summary.total_calls_made}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Daily Breakdown Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Daily Hours Breakdown</CardTitle>
            <CardDescription>Hours worked per day this week</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-gray-500">Loading data...</div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={dailyBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis label={{ value: 'Hours', angle: -90, position: 'insideLeft' }} />
                  <Tooltip
                    formatter={(value: number) => formatHours(value)}
                    labelFormatter={(label) => `Day: ${label}`}
                  />
                  <Bar dataKey="productiveHours" stackId="a" fill="#4ABFED" name="Productive" />
                  <Bar dataKey="breakHours" stackId="a" fill="#F59E0B" name="Break/Training" />
                  {/* 8-hour target line */}
                  <Bar dataKey={() => 8} fill="none" stroke="#10B981" strokeDasharray="5 5" name="8h Target" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Activity Type Breakdown */}
        {activityBreakdown.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Activity Type Breakdown</CardTitle>
                <CardDescription>Time distribution by activity type</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={activityBreakdown}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percentage }) => `${name}: ${percentage.toFixed(1)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="hours"
                    >
                      {activityBreakdown.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => formatHours(value)} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Top Accounts Worked */}
            <Card>
              <CardHeader>
                <CardTitle>Top Accounts Worked</CardTitle>
                <CardDescription>Accounts with most time spent this week</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {topAccounts.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">No account data for this week</div>
                  ) : (
                    topAccounts.map((account, index) => (
                      <div key={account.faid} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="w-8 h-8 flex items-center justify-center">
                              {index + 1}
                            </Badge>
                            <div>
                              <div className="font-semibold text-navy">{account.name}</div>
                              {account.corpName && (
                                <div className="text-sm text-gray-600">{account.corpName}</div>
                              )}
                            </div>
                          </div>
                          <div className="text-sm text-gray-500 mt-1">{account.count} activities</div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold text-navy">{formatHours(account.hours)}</div>
                          <div className="text-sm text-gray-600">{account.percentage.toFixed(1)}% of week</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Daily Details Accordion */}
        <Card>
          <CardHeader>
            <CardTitle>Daily Details</CardTitle>
            <CardDescription>Expand to see entries for each day</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {dailyDetails.map((day) => (
                <details key={day.dateString} className="border border-gray-200 rounded-lg">
                  <summary className="p-4 cursor-pointer hover:bg-gray-50 flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-navy">
                        {day.date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                      </span>
                      <span className="text-gray-600 ml-2">
                        ({day.entries.length} entries)
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-gray-500" />
                      <span className="font-semibold text-navy">{formatHours(day.totalHours)}</span>
                    </div>
                  </summary>
                  <div className="p-4 border-t border-gray-200 bg-gray-50">
                    {day.entries.length === 0 ? (
                      <div className="text-center py-4 text-gray-500">No entries for this day</div>
                    ) : (
                      <div className="space-y-2">
                        {day.entries.map((entry) => (
                          <div key={entry.entry_id} className="flex items-center justify-between p-2 bg-white rounded">
                            <div className="flex-1">
                              <div className="text-sm font-medium text-navy">
                                {entry.start_time} - {entry.end_time} ({formatHours(entry.duration_minutes / 60)})
                              </div>
                              <div className="text-sm text-gray-600">
                                {entry.account_name || 'Non-account activity'} • {entry.activity_type.replace(/_/g, ' ')}
                              </div>
                            </div>
                            <div className="text-sm text-gray-500 max-w-xs truncate">
                              {entry.description}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </details>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
