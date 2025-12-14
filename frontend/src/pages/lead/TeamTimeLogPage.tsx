import { useState, useMemo, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Cell,
} from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { mockApi } from '@/api/mockApi'
import { useAuthStore } from '@/store/authStore'
import type { TimeLogEntry, TimeLogActivity } from '@/types'
import {
  Calendar,
  Download,
  Clock,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'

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

const formatHours = (hours: number): string => {
  const h = Math.floor(hours)
  const m = Math.round((hours - h) * 60)
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}

const formatDuration = (minutes: number): string => {
  if (minutes < 60) return `${minutes}m`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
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
  ESCALATION_HANDLING: 'Escalation',
  MEETING: 'Meeting',
  BREAK: 'Break',
  TRAINING: 'Training',
  OTHER: 'Other',
}

const ACTIVITY_COLORS: Record<TimeLogActivity, string> = {
  CALL_ATTEMPT: '#F59E0B',
  CALL_CONNECTED: '#10B981',
  EMAIL_SENT: '#4ABFED',
  SMS_SENT: '#4ABFED',
  RESEARCH: '#6366F1',
  DOCUMENTATION: '#8B5CF6',
  RECONCILIATION: '#EC4899',
  PTP_FOLLOWUP: '#F97316',
  ESCALATION_HANDLING: '#EF4444',
  MEETING: '#14B8A6',
  BREAK: '#94A3B8',
  TRAINING: '#64748B',
  OTHER: '#6B7280',
}

export default function TeamTimeLogPage() {
  const navigate = useNavigate()
  const currentUser = useAuthStore((state) => state.currentUser)
  const [selectedWeekStart, setSelectedWeekStart] = useState(() => getWeekStart(new Date()))
  const [selectedAnalystId, setSelectedAnalystId] = useState<string>('all')
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<'all' | 'ANALYST' | 'COLLECTION_ASSISTANT'>('all')
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null)
  const [showNoActivityOnly, setShowNoActivityOnly] = useState(false)

  const weekStartString = formatDate(selectedWeekStart)
  const weekEnd = addDays(selectedWeekStart, 6)
  const weekEndString = formatDate(weekEnd)

  // Get team ID from current user
  const teamId = currentUser?.teamId ? String(currentUser.teamId) : null

  // Fetch team members
  const { data: teamMembers = [], isLoading: isLoadingMembers } = useQuery({
    queryKey: ['teams', teamId, 'members'],
    queryFn: () => {
      if (!teamId) return []
      return mockApi.teams.getMembers(teamId)
    },
    enabled: !!teamId && currentUser?.role === 'LEAD',
  })

  // Filter team members based on role filter
  const filteredTeamMembers = useMemo(() => {
    if (selectedRoleFilter === 'all') return teamMembers
    return teamMembers.filter((m) => m.role === selectedRoleFilter)
  }, [teamMembers, selectedRoleFilter])

  // Get analysts and assistants separately
  const analysts = useMemo(() => teamMembers.filter((m) => m.role === 'ANALYST'), [teamMembers])
  const assistants = useMemo(() => teamMembers.filter((m) => m.role === 'COLLECTION_ASSISTANT'), [teamMembers])

  // Fetch time logs for all team members in date range
  const { data: allTimeLogs = [], isLoading: isLoadingLogs } = useQuery({
    queryKey: ['timeLogs', 'team', teamId, weekStartString, weekEndString],
    queryFn: async () => {
      if (!teamId) return []
      // Get time logs for all team members
      const memberIds = teamMembers.map((m) => m.user_id)
      const allLogs: TimeLogEntry[] = []
      
      for (const memberId of memberIds) {
        const logs = await mockApi.timeLogs.getByDateRange(memberId, weekStartString, weekEndString)
        allLogs.push(...logs)
      }
      
      return allLogs
    },
    enabled: !!teamId && teamMembers.length > 0,
  })

  // Filter time logs by selected analyst/assistant
  const filteredTimeLogs = useMemo(() => {
    if (selectedAnalystId === 'all') return allTimeLogs
    return allTimeLogs.filter((log) => log.user_id === selectedAnalystId)
  }, [allTimeLogs, selectedAnalystId])

  // Calculate team summary stats
  const teamSummary = useMemo(() => {
    const totalMinutes = filteredTimeLogs.reduce((sum, entry) => sum + entry.duration_minutes, 0)
    const totalHours = totalMinutes / 60
    
    // Group by user and day
    const userDayMap = new Map<string, Map<string, number>>()
    filteredTimeLogs.forEach((entry) => {
      const userKey = entry.user_id
      const dayKey = entry.log_date
      
      if (!userDayMap.has(userKey)) {
        userDayMap.set(userKey, new Map())
      }
      const dayMap = userDayMap.get(userKey)!
      const current = dayMap.get(dayKey) || 0
      dayMap.set(dayKey, current + entry.duration_minutes / 60)
    })

    // Calculate average hours per person per day
    const uniqueUsers = new Set(filteredTimeLogs.map((e) => e.user_id)).size
    const uniqueDays = new Set(filteredTimeLogs.map((e) => e.log_date)).size
    const avgHoursPerPersonPerDay = uniqueUsers > 0 && uniqueDays > 0
      ? totalHours / uniqueUsers / uniqueDays
      : 0

    // Count team members below target (< 8h average)
    let belowTargetCount = 0
    userDayMap.forEach((dayMap) => {
      const userTotal = Array.from(dayMap.values()).reduce((sum, hours) => sum + hours, 0)
      const userDays = dayMap.size
      const userAvg = userDays > 0 ? userTotal / userDays : 0
      if (userAvg < 8) belowTargetCount++
    })

    // Find most productive day
    const dayTotals = new Map<string, number>()
    filteredTimeLogs.forEach((entry) => {
      const current = dayTotals.get(entry.log_date) || 0
      dayTotals.set(entry.log_date, current + entry.duration_minutes / 60)
    })
    
    let mostProductiveDay = ''
    let maxHours = 0
    dayTotals.forEach((hours, day) => {
      if (hours > maxHours) {
        maxHours = hours
        mostProductiveDay = day
      }
    })

    return {
      totalHours,
      avgHoursPerPersonPerDay,
      belowTargetCount,
      mostProductiveDay: mostProductiveDay ? formatDateDisplay(new Date(mostProductiveDay)) : 'N/A',
    }
  }, [filteredTimeLogs])

  // Prepare data for team hours chart
  const teamHoursChartData = useMemo(() => {
    const userTotals = new Map<string, number>()
    filteredTimeLogs.forEach((entry) => {
      const current = userTotals.get(entry.user_id) || 0
      userTotals.set(entry.user_id, current + entry.duration_minutes / 60)
    })

    return filteredTeamMembers.map((member) => {
      const hours = userTotals.get(member.user_id) || 0
      return {
        name: member.full_name,
        hours: Number(hours.toFixed(1)),
        target: 8 * 5, // 8 hours * 5 days (assuming weekdays)
      }
    })
  }, [filteredTimeLogs, filteredTeamMembers])

  // Prepare data for activity distribution chart
  const activityDistributionData = useMemo(() => {
    const userActivityMap = new Map<string, Map<TimeLogActivity, number>>()
    
    filteredTimeLogs.forEach((entry) => {
      if (!userActivityMap.has(entry.user_id)) {
        userActivityMap.set(entry.user_id, new Map())
      }
      const activityMap = userActivityMap.get(entry.user_id)!
      const current = activityMap.get(entry.activity_type) || 0
      activityMap.set(entry.activity_type, current + entry.duration_minutes / 60)
    })

    // Get unique activity types
    const activityTypes = Array.from(new Set(filteredTimeLogs.map((e) => e.activity_type)))

    return filteredTeamMembers.map((member) => {
      const activityMap = userActivityMap.get(member.user_id) || new Map()
      const data: Record<string, number> = { name: member.full_name }
      
      activityTypes.forEach((activity) => {
        data[ACTIVITY_LABELS[activity]] = activityMap.get(activity) || 0
      })
      
      return data
    })
  }, [filteredTimeLogs, filteredTeamMembers])

  // Prepare attendance/compliance table data
  const attendanceData = useMemo(() => {
    const weekDays = getWeekDays(selectedWeekStart)
    const userDayMap = new Map<string, Map<string, number>>()
    
    filteredTimeLogs.forEach((entry) => {
      const userKey = entry.user_id
      const dayKey = entry.log_date
      
      if (!userDayMap.has(userKey)) {
        userDayMap.set(userKey, new Map())
      }
      const dayMap = userDayMap.get(userKey)!
      const current = dayMap.get(dayKey) || 0
      dayMap.set(dayKey, current + entry.duration_minutes / 60)
    })

    return filteredTeamMembers.map((member) => {
      const dayMap = userDayMap.get(member.user_id) || new Map()
      const dayHours = weekDays.map((day) => {
        const dayString = formatDate(day)
        return dayMap.get(dayString) || 0
      })
      
      const total = dayHours.reduce((sum, h) => sum + h, 0)
      const average = dayHours.filter((h) => h > 0).length > 0
        ? total / dayHours.filter((h) => h > 0).length
        : 0

      return {
        member,
        dayHours,
        total,
        average,
      }
    })
  }, [filteredTimeLogs, filteredTeamMembers, selectedWeekStart])

  // Prepare account coverage data
  const accountCoverageData = useMemo(() => {
    const accountMap = new Map<string, {
      accountName: string
      assignedTo: string
      assignedToName: string
      timeSpent: number
      lastActivityDate: string
      entries: TimeLogEntry[]
    }>()

    filteredTimeLogs.forEach((entry) => {
      if (!entry.faid) return
      
      const key = entry.faid
      if (!accountMap.has(key)) {
        const member = teamMembers.find((m) => m.user_id === entry.user_id)
        accountMap.set(key, {
          accountName: entry.account_name || entry.faid,
          assignedTo: entry.user_id,
          assignedToName: member?.full_name || entry.user_name,
          timeSpent: 0,
          lastActivityDate: entry.log_date,
          entries: [],
        })
      }
      
      const account = accountMap.get(key)!
      account.timeSpent += entry.duration_minutes / 60
      if (entry.log_date > account.lastActivityDate) {
        account.lastActivityDate = entry.log_date
      }
      account.entries.push(entry)
    })

    let accounts = Array.from(accountMap.values())
    
    // Filter to show only accounts with no activity if filter is enabled
    if (showNoActivityOnly) {
      // Get all assigned accounts for the team
      // For now, we'll show accounts that have no time logged in the period
      // In a real implementation, we'd fetch assigned accounts from the API
      accounts = accounts.filter((acc) => acc.timeSpent === 0)
    }

    return accounts.sort((a, b) => {
      if (showNoActivityOnly) {
        // Sort by last activity date (oldest first)
        return a.lastActivityDate.localeCompare(b.lastActivityDate)
      }
      // Sort by time spent (descending)
      return b.timeSpent - a.timeSpent
    })
  }, [filteredTimeLogs, teamMembers, showNoActivityOnly])

  // Get time logs for selected member (for drill-down)
  const selectedMemberLogs = useMemo(() => {
    if (!selectedMemberId) return []
    return allTimeLogs.filter((log) => log.user_id === selectedMemberId)
  }, [allTimeLogs, selectedMemberId])

  // Handle date navigation
  const handlePreviousWeek = () => {
    setSelectedWeekStart(addDays(selectedWeekStart, -7))
  }

  const handleNextWeek = () => {
    const nextWeek = addDays(selectedWeekStart, 7)
    if (getWeekEnd(nextWeek) <= new Date()) {
      setSelectedWeekStart(nextWeek)
    }
  }

  const handleWeekChange = (date: Date) => {
    setSelectedWeekStart(getWeekStart(date))
  }

  // Handle export
  const handleExport = () => {
    const headers = [
      'Date',
      'Team Member',
      'Role',
      'Account',
      'Activity Type',
      'Start Time',
      'End Time',
      'Duration (Hours)',
      'Description',
      'Outcome',
    ]

    const rows = allTimeLogs.map((entry) => {
      const member = teamMembers.find((m) => m.user_id === entry.user_id)
      return [
        entry.log_date,
        member?.full_name || entry.user_name,
        member?.role || '',
        entry.account_name || 'N/A',
        ACTIVITY_LABELS[entry.activity_type],
        entry.start_time,
        entry.end_time,
        (entry.duration_minutes / 60).toFixed(2),
        entry.description,
        entry.outcome || '',
      ]
    })

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')),
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `team-time-logs-${weekStartString}-${weekEndString}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
  }

  // Get cell color based on hours
  const getCellColor = (hours: number): string => {
    if (hours >= 8) return 'bg-green/20 text-green-700'
    if (hours >= 6) return 'bg-amber/20 text-amber-700'
    return 'bg-red/20 text-red-700'
  }

  if (!currentUser || currentUser.role !== 'LEAD') {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <p className="text-gray-600">This page is only available for Collection Leads.</p>
          </div>
        </div>
      </div>
    )
  }

  const weekDays = getWeekDays(selectedWeekStart)
  const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Section 1 - Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-navy mb-2">Team Time Logs</h1>
            <p className="text-gray-600">Monitor your team's time utilization and productivity</p>
          </div>
          <Button onClick={handleExport} className="bg-cyan hover:bg-cyan/90">
            <Download className="h-4 w-4 mr-2" />
            Export Report
          </Button>
        </div>

        {/* Date Range Picker and Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-center gap-4">
              {/* Date Range */}
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePreviousWeek}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="flex items-center gap-2 px-3 py-2 border rounded-md">
                  <Calendar className="h-4 w-4 text-gray-500" />
                  <Input
                    type="date"
                    value={weekStartString}
                    onChange={(e) => {
                      if (e.target.value) {
                        handleWeekChange(new Date(e.target.value))
                      }
                    }}
                    className="w-auto border-0 p-0 h-auto"
                    max={formatDate(new Date())}
                  />
                  <span className="text-sm text-gray-600">to</span>
                  <span className="text-sm font-medium">{formatDateDisplay(weekEnd)}</span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleNextWeek}
                  disabled={weekEnd >= new Date()}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              {/* Filter by Role */}
              <select
                value={selectedRoleFilter}
                onChange={(e) => setSelectedRoleFilter(e.target.value as 'all' | 'ANALYST' | 'COLLECTION_ASSISTANT')}
                className="px-3 py-2 border rounded-md bg-white text-sm"
              >
                <option value="all">All Roles</option>
                <option value="ANALYST">Analyst</option>
                <option value="COLLECTION_ASSISTANT">Assistant</option>
              </select>

              {/* Filter by Team Member */}
              <select
                value={selectedAnalystId}
                onChange={(e) => setSelectedAnalystId(e.target.value)}
                className="px-3 py-2 border rounded-md bg-white text-sm"
              >
                <option value="all">All Team Members</option>
                {filteredTeamMembers.map((member) => (
                  <option key={member.user_id} value={member.user_id}>
                    {member.full_name}
                  </option>
                ))}
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Section 2 - Team Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Total Team Hours</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-navy">{formatHours(teamSummary.totalHours)}</div>
              <p className="text-sm text-gray-500 mt-1">This week</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Average Hours/Person/Day</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-navy">{formatHours(teamSummary.avgHoursPerPersonPerDay)}</div>
              <p className="text-sm text-gray-500 mt-1">Per team member</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Below Target</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red">{teamSummary.belowTargetCount}</div>
              <p className="text-sm text-gray-500 mt-1">Members &lt; 8h average</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Most Productive Day</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green">{teamSummary.mostProductiveDay}</div>
              <p className="text-sm text-gray-500 mt-1">Highest hours logged</p>
            </CardContent>
          </Card>
        </div>

        {/* Section 3 - Team Hours Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Team Hours</CardTitle>
            <CardDescription>Total hours logged by team member</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingLogs ? (
              <div className="text-center py-8 text-gray-500">Loading chart data...</div>
            ) : teamHoursChartData.length === 0 ? (
              <div className="text-center py-8 text-gray-500">No time log data available</div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={teamHoursChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                  <YAxis label={{ value: 'Hours', angle: -90, position: 'insideLeft' }} />
                  <Tooltip formatter={(value: number) => formatHours(value)} />
                  <Legend />
                  <Bar dataKey="hours" fill="#4ABFED" name="Hours Logged" />
                  <Bar dataKey="target" fill="#10B981" fillOpacity={0.3} stroke="#10B981" strokeDasharray="5 5" name="Target (40h)" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Section 4 - Activity Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Activity Distribution</CardTitle>
            <CardDescription>How each team member spends their time</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingLogs ? (
              <div className="text-center py-8 text-gray-500">Loading chart data...</div>
            ) : activityDistributionData.length === 0 ? (
              <div className="text-center py-8 text-gray-500">No activity data available</div>
            ) : (
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={activityDistributionData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                  <YAxis label={{ value: 'Hours', angle: -90, position: 'insideLeft' }} />
                  <Tooltip formatter={(value: number) => formatHours(value)} />
                  <Legend />
                  {Array.from(new Set(filteredTimeLogs.map((e) => e.activity_type))).map((activity) => (
                    <Bar
                      key={activity}
                      dataKey={ACTIVITY_LABELS[activity]}
                      stackId="a"
                      fill={ACTIVITY_COLORS[activity]}
                      name={ACTIVITY_LABELS[activity]}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Section 5 - Attendance/Compliance Table */}
        <Card>
          <CardHeader>
            <CardTitle>Attendance & Compliance</CardTitle>
            <CardDescription>Daily hours per team member</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingLogs ? (
              <div className="text-center py-8 text-gray-500">Loading attendance data...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Team Member</th>
                      {weekDays.map((day, idx) => (
                        <th key={idx} className="text-center py-3 px-2 text-sm font-semibold text-gray-700">
                          {dayLabels[idx]}
                        </th>
                      ))}
                      <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Total</th>
                      <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Average</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendanceData.map((row) => (
                      <tr
                        key={row.member.user_id}
                        className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer"
                        onClick={() => setSelectedMemberId(row.member.user_id)}
                      >
                        <td className="py-3 px-4">
                          <div>
                            <div className="font-medium text-navy">{row.member.full_name}</div>
                            <div className="text-xs text-gray-500">{row.member.role}</div>
                          </div>
                        </td>
                        {row.dayHours.map((hours, idx) => (
                          <td
                            key={idx}
                            className={`text-center py-3 px-2 ${getCellColor(hours)}`}
                          >
                            {hours > 0 ? formatHours(hours) : '—'}
                          </td>
                        ))}
                        <td className="text-center py-3 px-4 font-medium">{formatHours(row.total)}</td>
                        <td className={`text-center py-3 px-4 font-medium ${getCellColor(row.average)}`}>
                          {formatHours(row.average)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Section 6 - Account Coverage Report */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Account Coverage Report</CardTitle>
                <CardDescription>Accounts that received attention this week</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="noActivityFilter"
                  checked={showNoActivityOnly}
                  onChange={(e) => setShowNoActivityOnly(e.target.checked)}
                  className="rounded"
                />
                <label htmlFor="noActivityFilter" className="text-sm text-gray-600 cursor-pointer">
                  Show only accounts with no activity
                </label>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoadingLogs ? (
              <div className="text-center py-8 text-gray-500">Loading account coverage data...</div>
            ) : accountCoverageData.length === 0 ? (
              <div className="text-center py-8 text-gray-500">No account data available</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Account Name</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Assigned To</th>
                      <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Time Spent</th>
                      <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Last Activity</th>
                      <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {accountCoverageData.map((account, idx) => {
                      const hasNoActivity = account.timeSpent === 0
                      const lastActivityDate = new Date(account.lastActivityDate)
                      const isThisWeek = lastActivityDate >= selectedWeekStart && lastActivityDate <= weekEnd
                      
                      return (
                        <tr key={idx} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 px-4 font-medium text-navy">{account.accountName}</td>
                          <td className="py-3 px-4">{account.assignedToName}</td>
                          <td className="text-center py-3 px-4">{formatHours(account.timeSpent)}</td>
                          <td className="text-center py-3 px-4">
                            {formatDateDisplay(lastActivityDate)}
                          </td>
                          <td className="text-center py-3 px-4">
                            {hasNoActivity || !isThisWeek ? (
                              <Badge className="bg-red text-white">No activity this week</Badge>
                            ) : (
                              <Badge className="bg-green text-white">Active</Badge>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Section 7 - Detailed Drill-Down */}
        {selectedMemberId && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>
                    {teamMembers.find((m) => m.user_id === selectedMemberId)?.full_name || 'Team Member'} - Detailed Time Log
                  </CardTitle>
                  <CardDescription>Full time log entries for selected period</CardDescription>
                </div>
                <Button variant="outline" onClick={() => setSelectedMemberId(null)}>
                  Close
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {selectedMemberLogs.length === 0 ? (
                <div className="text-center py-8 text-gray-500">No time log entries for this member</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Time</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Duration</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Account</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Activity</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Description</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Outcome</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedMemberLogs
                        .sort((a, b) => {
                          const dateCompare = a.log_date.localeCompare(b.log_date)
                          if (dateCompare !== 0) return dateCompare
                          return a.start_time.localeCompare(b.start_time)
                        })
                        .map((entry) => (
                          <tr key={entry.entry_id} className="border-b border-gray-100 hover:bg-gray-50">
                            <td className="py-3 px-4">{formatDateDisplay(new Date(entry.log_date))}</td>
                            <td className="py-3 px-4">
                              {entry.start_time} - {entry.end_time}
                            </td>
                            <td className="py-3 px-4">{formatDuration(entry.duration_minutes)}</td>
                            <td className="py-3 px-4">{entry.account_name || 'N/A'}</td>
                            <td className="py-3 px-4">
                              <Badge className="bg-cyan text-white text-xs">
                                {ACTIVITY_LABELS[entry.activity_type]}
                              </Badge>
                            </td>
                            <td className="py-3 px-4">{entry.description}</td>
                            <td className="py-3 px-4">{entry.outcome || '—'}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Click on team member in attendance table to view details */}
        {!selectedMemberId && (
          <div className="text-sm text-gray-500 text-center">
            Click on a team member in the attendance table to view their detailed time log
          </div>
        )}
      </div>
    </div>
  )
}
