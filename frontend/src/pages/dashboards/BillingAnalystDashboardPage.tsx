import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useMemo } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { 
  TrendingUp, 
  TrendingDown,
  Clock,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  PieChart,
  ArrowRight,
  Eye,
} from 'lucide-react'
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  LineChart,
  Line,
  Pie,
  Cell,
} from 'recharts'
import { mockApi } from '@/api/mockApi'
import { useAuthStore } from '@/store/authStore'
import { formatDate } from '@/lib/formatters'
import type { BillingRequest, BillingRequestType, BillingRequestPriority } from '@/types'

// SLA benchmarks in hours
const SLA_BENCHMARKS: Record<BillingRequestType, number> = {
  RESEND_INVOICE: 4,
  UPDATE_BILLING_EMAIL: 2,
  UPDATE_BILLING_SPOC: 4,
  INCLUDE_FAID_TO_BILLING: 24,
  POST_PAYMENT: 8,
  ADJUST_PAYMENT: 24,
}

const REQUEST_TYPE_LABELS: Record<BillingRequestType, string> = {
  RESEND_INVOICE: 'Resend Invoice',
  UPDATE_BILLING_EMAIL: 'Update Billing Email',
  UPDATE_BILLING_SPOC: 'Update Billing Contact',
  INCLUDE_FAID_TO_BILLING: 'Include FAID to Billing',
  POST_PAYMENT: 'Post Payment',
  ADJUST_PAYMENT: 'Adjust Payment',
}

const REQUEST_TYPE_COLORS: Record<BillingRequestType, string> = {
  RESEND_INVOICE: '#3B82F6', // blue
  POST_PAYMENT: '#10B981', // green
  UPDATE_BILLING_EMAIL: '#F59E0B', // amber
  ADJUST_PAYMENT: '#EF4444', // red
  UPDATE_BILLING_SPOC: '#8B5CF6', // purple
  INCLUDE_FAID_TO_BILLING: '#EC4899', // pink
}

function formatDuration(hours: number): string {
  if (hours < 1) {
    const minutes = Math.round(hours * 60)
    return `${minutes}m`
  }
  if (hours < 24) {
    return `${hours.toFixed(1)} hrs`
  }
  const days = Math.floor(hours / 24)
  const remainingHours = hours % 24
  if (remainingHours < 1) {
    return `${days} day${days !== 1 ? 's' : ''}`
  }
  return `${days}.${Math.floor(remainingHours)} days`
}

function formatAge(createdAt: string): string {
  const created = new Date(createdAt)
  const now = new Date()
  const diffMs = now.getTime() - created.getTime()
  const diffHours = diffMs / (1000 * 60 * 60)
  const diffDays = Math.floor(diffHours / 24)
  
  if (diffDays > 0) {
    return `${diffDays} day${diffDays !== 1 ? 's' : ''}`
  }
  const hours = Math.floor(diffHours)
  if (hours > 0) {
    return `${hours} hour${hours !== 1 ? 's' : ''}`
  }
  const minutes = Math.floor(diffHours * 60)
  return `${minutes} minute${minutes !== 1 ? 's' : ''}`
}

function getPriorityBadge(priority: BillingRequestPriority) {
  const colors: Record<BillingRequestPriority, string> = {
    LOW: 'bg-gray-100 text-gray-800 border-gray-300',
    MEDIUM: 'bg-blue-100 text-blue-800 border-blue-300',
    HIGH: 'bg-orange-100 text-orange-800 border-orange-300',
    URGENT: 'bg-red-100 text-red-800 border-red-300',
  }
  return (
    <Badge variant="outline" className={colors[priority]}>
      {priority}
    </Badge>
  )
}

export default function BillingAnalystDashboardPage() {
  const navigate = useNavigate()
  const currentUser = useAuthStore((state) => state.currentUser)

  // Early returns
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <p className="text-gray-600">Please log in to view the dashboard</p>
          </div>
        </div>
      </div>
    )
  }

  if (currentUser.role !== 'BILLING_ANALYST') {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 font-semibold text-lg mb-2">Dashboard not available</p>
            <p className="text-gray-500">This dashboard is only available for Billing Analysts.</p>
            <p className="text-gray-500 mt-2">Your role: {currentUser.role}</p>
          </div>
        </div>
      </div>
    )
  }

  // Fetch all billing requests assigned to this analyst
  const { data: allRequestsResponse, isLoading, isFetching } = useQuery({
    queryKey: ['billingRequests', 'dashboard', currentUser.id],
    queryFn: async () => {
      return await mockApi.billingRequests.getAll({
        assigned_to: String(currentUser.id),
        page: 1,
        pageSize: 10000, // Get all for calculations
      })
    },
    enabled: !!currentUser.id,
    staleTime: 5 * 60 * 1000, // Consider data fresh for 5 minutes
    gcTime: 10 * 60 * 1000, // Keep data in cache for 10 minutes (formerly cacheTime)
    refetchOnMount: true, // Refetch on mount if data is stale, but show cached data immediately
    refetchOnWindowFocus: false, // Don't refetch on window focus to prevent unnecessary requests
    placeholderData: (previousData) => previousData, // Keep showing previous data while fetching new data
  })

  const allRequests = allRequestsResponse?.items || []

  // Show loading skeleton only on initial load (when there's no cached data)
  const isInitialLoading = isLoading && !allRequestsResponse

  // Calculate metrics
  const metrics = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const todayStr = today.toISOString().split('T')[0]
    
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    const yesterdayStr = yesterday.toISOString().split('T')[0]

    const lastWeek = new Date(today)
    lastWeek.setDate(lastWeek.getDate() - 7)

    const lastMonth = new Date(today)
    lastMonth.setMonth(lastMonth.getMonth() - 1)

    // Requests completed today
    const completedToday = allRequests.filter(
      (r) => r.status === 'COMPLETED' && r.resolved_at && r.resolved_at.startsWith(todayStr)
    ).length

    // Requests completed yesterday
    const completedYesterday = allRequests.filter(
      (r) => r.status === 'COMPLETED' && r.resolved_at && r.resolved_at.startsWith(yesterdayStr)
    ).length

    // Average resolution time
    const completedRequests = allRequests.filter(
      (r) => r.status === 'COMPLETED' && r.resolved_at
    )
    let avgResolutionTime = 0
    if (completedRequests.length > 0) {
      const totalHours = completedRequests.reduce((sum, r) => {
        const created = new Date(r.created_at)
        const resolved = new Date(r.resolved_at!)
        const hours = (resolved.getTime() - created.getTime()) / (1000 * 60 * 60)
        return sum + hours
      }, 0)
      avgResolutionTime = totalHours / completedRequests.length
    }

    // Average resolution time last week
    const completedLastWeek = allRequests.filter(
      (r) => r.status === 'COMPLETED' && r.resolved_at && new Date(r.resolved_at) >= lastWeek
    )
    let avgResolutionTimeLastWeek = 0
    if (completedLastWeek.length > 0) {
      const totalHours = completedLastWeek.reduce((sum, r) => {
        const created = new Date(r.created_at)
        const resolved = new Date(r.resolved_at!)
        const hours = (resolved.getTime() - created.getTime()) / (1000 * 60 * 60)
        return sum + hours
      }, 0)
      avgResolutionTimeLastWeek = totalHours / completedLastWeek.length
    }

    // Pending queue
    const pendingRequests = allRequests.filter(
      (r) => r.status === 'PENDING' || r.status === 'IN_PROGRESS'
    )
    const urgentPending = pendingRequests.filter((r) => r.priority === 'URGENT').length
    const highPending = pendingRequests.filter((r) => r.priority === 'HIGH').length

    // Completion rate
    const resolvedRequests = allRequests.filter(
      (r) => r.status === 'COMPLETED' || r.status === 'REJECTED'
    )
    const completedCount = allRequests.filter((r) => r.status === 'COMPLETED').length
    const completionRate = resolvedRequests.length > 0 
      ? (completedCount / resolvedRequests.length) * 100 
      : 0

    // Completion rate last month
    const resolvedLastMonth = allRequests.filter(
      (r) => (r.status === 'COMPLETED' || r.status === 'REJECTED') && 
             r.resolved_at && 
             new Date(r.resolved_at) >= lastMonth
    )
    const completedLastMonth = resolvedLastMonth.filter((r) => r.status === 'COMPLETED').length
    const completionRateLastMonth = resolvedLastMonth.length > 0
      ? (completedLastMonth / resolvedLastMonth.length) * 100
      : 0

    return {
      completedToday,
      completedYesterday,
      avgResolutionTime,
      avgResolutionTimeLastWeek,
      pendingCount: pendingRequests.length,
      urgentPending,
      highPending,
      completionRate,
      completionRateLastMonth,
    }
  }, [allRequests])

  // Weekly performance data
  const weeklyData = useMemo(() => {
    const today = new Date()
    const currentDay = today.getDay()
    const startOfWeek = new Date(today)
    startOfWeek.setDate(today.getDate() - currentDay) // Sunday
    startOfWeek.setHours(0, 0, 0, 0)

    const weekData = []
    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek)
      date.setDate(startOfWeek.getDate() + i)
      const dateStr = date.toISOString().split('T')[0]
      
      const dayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][i]
      
      const completed = allRequests.filter(
        (r) => r.status === 'COMPLETED' && r.resolved_at && r.resolved_at.startsWith(dateStr)
      ).length
      
      const rejected = allRequests.filter(
        (r) => r.status === 'REJECTED' && r.resolved_at && r.resolved_at.startsWith(dateStr)
      ).length
      
      const received = allRequests.filter(
        (r) => r.created_at.startsWith(dateStr)
      ).length

      weekData.push({
        day: dayName,
        completed,
        rejected,
        received,
      })
    }
    return weekData
  }, [allRequests])

  // Requests by type (this month)
  const requestsByType = useMemo(() => {
    const today = new Date()
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
    
    const thisMonthRequests = allRequests.filter(
      (r) => new Date(r.created_at) >= startOfMonth
    )

    const typeCounts: Record<BillingRequestType, number> = {
      RESEND_INVOICE: 0,
      UPDATE_BILLING_EMAIL: 0,
      UPDATE_BILLING_SPOC: 0,
      INCLUDE_FAID_TO_BILLING: 0,
      POST_PAYMENT: 0,
      ADJUST_PAYMENT: 0,
    }

    thisMonthRequests.forEach((r) => {
      typeCounts[r.request_type] = (typeCounts[r.request_type] || 0) + 1
    })

    const total = thisMonthRequests.length
    return Object.entries(typeCounts).map(([type, count]) => ({
      name: REQUEST_TYPE_LABELS[type as BillingRequestType],
      value: count,
      percentage: total > 0 ? (count / total) * 100 : 0,
      type: type as BillingRequestType,
    })).filter((item) => item.value > 0)
  }, [allRequests])

  // Resolution time by type
  const resolutionTimeByType = useMemo(() => {
    const completedRequests = allRequests.filter(
      (r) => r.status === 'COMPLETED' && r.resolved_at
    )

    const typeTimes: Record<BillingRequestType, { total: number; count: number }> = {
      RESEND_INVOICE: { total: 0, count: 0 },
      UPDATE_BILLING_EMAIL: { total: 0, count: 0 },
      UPDATE_BILLING_SPOC: { total: 0, count: 0 },
      INCLUDE_FAID_TO_BILLING: { total: 0, count: 0 },
      POST_PAYMENT: { total: 0, count: 0 },
      ADJUST_PAYMENT: { total: 0, count: 0 },
    }

    completedRequests.forEach((r) => {
      const created = new Date(r.created_at)
      const resolved = new Date(r.resolved_at!)
      const hours = (resolved.getTime() - created.getTime()) / (1000 * 60 * 60)
      typeTimes[r.request_type].total += hours
      typeTimes[r.request_type].count += 1
    })

    return Object.entries(typeTimes)
      .map(([type, data]) => ({
        type: type as BillingRequestType,
        name: REQUEST_TYPE_LABELS[type as BillingRequestType],
        avgHours: data.count > 0 ? data.total / data.count : 0,
        sla: SLA_BENCHMARKS[type as BillingRequestType],
      }))
      .filter((item) => item.avgHours > 0)
      .sort((a, b) => b.avgHours - a.avgHours)
  }, [allRequests])

  // Monthly trend (last 6 months)
  const monthlyTrend = useMemo(() => {
    const months = []
    const today = new Date()
    
    for (let i = 5; i >= 0; i--) {
      const monthDate = new Date(today.getFullYear(), today.getMonth() - i, 1)
      const nextMonth = new Date(today.getFullYear(), today.getMonth() - i + 1, 1)
      
      const monthName = monthDate.toLocaleDateString('en-US', { month: 'short' })
      
      const received = allRequests.filter(
        (r) => {
          const created = new Date(r.created_at)
          return created >= monthDate && created < nextMonth
        }
      ).length
      
      const completed = allRequests.filter(
        (r) => {
          if (r.status !== 'COMPLETED' || !r.resolved_at) return false
          const resolved = new Date(r.resolved_at)
          return resolved >= monthDate && resolved < nextMonth
        }
      ).length
      
      const rejected = allRequests.filter(
        (r) => {
          if (r.status !== 'REJECTED' || !r.resolved_at) return false
          const resolved = new Date(r.resolved_at)
          return resolved >= monthDate && resolved < nextMonth
        }
      ).length

      months.push({
        month: monthName,
        received,
        completed,
        rejected,
      })
    }
    return months
  }, [allRequests])

  // Top requestors (this month)
  const topRequestors = useMemo(() => {
    const today = new Date()
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
    
    const thisMonthRequests = allRequests.filter(
      (r) => new Date(r.created_at) >= startOfMonth
    )

    const requestorMap = new Map<string, {
      name: string
      role: string
      submitted: number
      completed: number
      pending: number
    }>()

    thisMonthRequests.forEach((r) => {
      const key = r.requested_by
      if (!requestorMap.has(key)) {
        requestorMap.set(key, {
          name: r.requested_by_name,
          role: r.requested_by_role,
          submitted: 0,
          completed: 0,
          pending: 0,
        })
      }
      const data = requestorMap.get(key)!
      data.submitted += 1
      if (r.status === 'COMPLETED') {
        data.completed += 1
      } else if (r.status === 'PENDING' || r.status === 'IN_PROGRESS') {
        data.pending += 1
      }
    })

    return Array.from(requestorMap.values())
      .sort((a, b) => b.submitted - a.submitted)
      .slice(0, 5)
  }, [allRequests])

  // Oldest pending requests
  const oldestPending = useMemo(() => {
    return allRequests
      .filter((r) => r.status === 'PENDING' || r.status === 'IN_PROGRESS')
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
      .slice(0, 5)
  }, [allRequests])

  // Pending queue color indicator
  const getPendingQueueColor = () => {
    if (metrics.pendingCount <= 5) return 'text-green-600'
    if (metrics.pendingCount <= 15) return 'text-yellow-600'
    return 'text-red-600'
  }

  // Show loading skeleton on initial load
  if (isInitialLoading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          <div>
            <h1 className="text-3xl font-bold text-navy mb-2">Billing Analyst Dashboard</h1>
            <p className="text-gray-600">Performance metrics and productivity insights</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i}>
                <CardHeader className="pb-3">
                  <div className="h-4 bg-gray-200 rounded w-32 animate-pulse" />
                </CardHeader>
                <CardContent>
                  <div className="h-8 bg-gray-200 rounded w-24 mb-2 animate-pulse" />
                  <div className="h-4 bg-gray-200 rounded w-40 animate-pulse" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-navy mb-2">Billing Analyst Dashboard</h1>
          <p className="text-gray-600">Performance metrics and productivity insights</p>
          {isFetching && !isLoading && (
            <p className="text-sm text-gray-500 mt-1">Refreshing data...</p>
          )}
        </div>

        {/* Row 1 - Top KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Requests Completed Today */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-cyan" />
                Requests Completed Today
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-navy mb-2">
                {metrics.completedToday}
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-gray-600">vs {metrics.completedYesterday} yesterday</span>
                {metrics.completedToday > metrics.completedYesterday ? (
                  <TrendingUp className="h-4 w-4 text-green-600" />
                ) : metrics.completedToday < metrics.completedYesterday ? (
                  <TrendingDown className="h-4 w-4 text-red-600" />
                ) : null}
              </div>
            </CardContent>
          </Card>

          {/* Average Resolution Time */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <Clock className="h-4 w-4 text-cyan" />
                Average Resolution Time
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-navy mb-2">
                {formatDuration(metrics.avgResolutionTime)}
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-gray-600">vs {formatDuration(metrics.avgResolutionTimeLastWeek)} last week</span>
                {metrics.avgResolutionTime < metrics.avgResolutionTimeLastWeek ? (
                  <TrendingDown className="h-4 w-4 text-green-600" />
                ) : metrics.avgResolutionTime > metrics.avgResolutionTimeLastWeek ? (
                  <TrendingUp className="h-4 w-4 text-red-600" />
                ) : null}
              </div>
            </CardContent>
          </Card>

          {/* Pending Queue */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-cyan" />
                Pending Queue
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold mb-2 ${getPendingQueueColor()}`}>
                {metrics.pendingCount}
              </div>
              <div className="text-sm text-gray-600">
                {metrics.urgentPending} urgent, {metrics.highPending} high priority
              </div>
            </CardContent>
          </Card>

          {/* Completion Rate */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-cyan" />
                Completion Rate
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-navy mb-2">
                {metrics.completionRate.toFixed(0)}%
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-gray-600">vs {metrics.completionRateLastMonth.toFixed(0)}% last month</span>
                {metrics.completionRate > metrics.completionRateLastMonth ? (
                  <TrendingUp className="h-4 w-4 text-green-600" />
                ) : metrics.completionRate < metrics.completionRateLastMonth ? (
                  <TrendingDown className="h-4 w-4 text-red-600" />
                ) : null}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Row 2 - Weekly Performance Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-cyan" />
              Weekly Request Volume
            </CardTitle>
            <CardDescription>Daily breakdown for current week</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="day" stroke="#6b7280" style={{ fontSize: '12px' }} />
                <YAxis stroke="#6b7280" style={{ fontSize: '12px' }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
                />
                <Legend />
                <Bar dataKey="completed" stackId="a" fill="#10B981" name="Completed" />
                <Bar dataKey="rejected" stackId="a" fill="#EF4444" name="Rejected" />
                <Bar dataKey="received" stackId="a" fill="#3B82F6" name="Received" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Row 3 - Two Side-by-Side Sections */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left - Requests by Type (Pie Chart) */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PieChart className="h-5 w-5 text-cyan" />
                Requests by Type (This Month)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={requestsByType}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value, percentage }) => `${name}: ${value} (${percentage.toFixed(0)}%)`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {requestsByType.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={REQUEST_TYPE_COLORS[entry.type]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Right - Resolution Time by Type (Horizontal Bar Chart) */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-cyan" />
                Average Resolution Time by Type
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={resolutionTimeByType} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis type="number" stroke="#6b7280" style={{ fontSize: '12px' }} />
                  <YAxis dataKey="name" type="category" stroke="#6b7280" style={{ fontSize: '12px' }} width={150} />
                  <Tooltip 
                    formatter={(value: number) => formatDuration(value)}
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
                  />
                  <Bar dataKey="avgHours" radius={[0, 4, 4, 0]}>
                    {resolutionTimeByType.map((entry, index) => {
                      const isUnderSLA = entry.avgHours < entry.sla
                      const isNearSLA = entry.avgHours >= entry.sla && entry.avgHours <= entry.sla * 1.2
                      const color = isUnderSLA ? '#10B981' : isNearSLA ? '#F59E0B' : '#EF4444'
                      return <Cell key={`cell-${index}`} fill={color} />
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div className="mt-4 text-xs text-gray-600 space-y-1">
                {resolutionTimeByType.map((entry) => (
                  <div key={entry.type} className="flex items-center justify-between">
                    <span>{entry.name}:</span>
                    <span className="font-medium">{formatDuration(entry.avgHours)} (SLA: {formatDuration(entry.sla)})</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Row 4 - Monthly Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-cyan" />
              Monthly Performance Trend
            </CardTitle>
            <CardDescription>Last 6 months</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" stroke="#6b7280" style={{ fontSize: '12px' }} />
                <YAxis stroke="#6b7280" style={{ fontSize: '12px' }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
                />
                <Legend />
                <Line type="monotone" dataKey="received" stroke="#4ABFED" strokeWidth={2} name="Total Requests Received" />
                <Line type="monotone" dataKey="completed" stroke="#10B981" strokeWidth={2} name="Completed" />
                <Line type="monotone" dataKey="rejected" stroke="#EF4444" strokeWidth={2} name="Rejected" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Row 5 - Two Side-by-Side Tables */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left - Top Requestors */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-cyan" />
                Top Requestors (This Month)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-semibold text-navy">Rank</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-navy">Requestor</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-navy">Role</th>
                      <th className="text-right py-3 px-4 text-sm font-semibold text-navy">Submitted</th>
                      <th className="text-right py-3 px-4 text-sm font-semibold text-navy">Completed</th>
                      <th className="text-right py-3 px-4 text-sm font-semibold text-navy">Pending</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topRequestors.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center py-8 text-gray-500 text-sm">
                          No requests this month
                        </td>
                      </tr>
                    ) : (
                      topRequestors.map((requestor, index) => (
                        <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 px-4 text-sm text-gray-700 font-medium">{index + 1}</td>
                          <td className="py-3 px-4 text-sm text-gray-700">{requestor.name}</td>
                          <td className="py-3 px-4 text-sm">
                            <Badge variant="outline" className="text-xs">
                              {requestor.role}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-sm text-right font-semibold text-navy">{requestor.submitted}</td>
                          <td className="py-3 px-4 text-sm text-right text-green-600">{requestor.completed}</td>
                          <td className="py-3 px-4 text-sm text-right text-amber-600">{requestor.pending}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Right - Oldest Pending Requests */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-cyan" />
                Oldest Pending Requests
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-semibold text-navy">Request ID</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-navy">Type</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-navy">Account</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-navy">Requestor</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-navy">Priority</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-navy">Age</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-navy">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {oldestPending.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center py-8 text-gray-500 text-sm">
                          No pending requests
                        </td>
                      </tr>
                    ) : (
                      oldestPending.map((request) => {
                        const ageHours = (new Date().getTime() - new Date(request.created_at).getTime()) / (1000 * 60 * 60)
                        const isOld = ageHours > 24
                        return (
                          <tr 
                            key={request.request_id} 
                            className={`border-b border-gray-100 hover:bg-gray-50 ${isOld ? 'bg-amber-50' : ''}`}
                          >
                            <td className="py-3 px-4 text-sm text-cyan hover:underline cursor-pointer">
                              {request.request_id}
                            </td>
                            <td className="py-3 px-4 text-sm text-gray-700">
                              {REQUEST_TYPE_LABELS[request.request_type]}
                            </td>
                            <td className="py-3 px-4 text-sm text-gray-700">{request.account_name}</td>
                            <td className="py-3 px-4 text-sm text-gray-700">{request.requested_by_name}</td>
                            <td className="py-3 px-4 text-sm">
                              {getPriorityBadge(request.priority)}
                            </td>
                            <td className="py-3 px-4 text-sm text-gray-700">{formatAge(request.created_at)}</td>
                            <td className="py-3 px-4 text-sm">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => navigate('/billing/requests')}
                                className="text-cyan hover:text-cyan/80"
                              >
                                <Eye className="h-4 w-4 mr-1" />
                                View
                              </Button>
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Row 6 - Personal Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-cyan" />
              My Performance Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="text-sm text-gray-600 mb-2">Total Requests Handled</div>
                <div className="text-2xl font-bold text-navy">{allRequests.length}</div>
                <div className="text-xs text-gray-500 mt-1">
                  {allRequests.filter((r) => r.status === 'COMPLETED').length} completed,{' '}
                  {allRequests.filter((r) => r.status === 'REJECTED').length} rejected
                </div>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="text-sm text-gray-600 mb-2">Average Resolution Time</div>
                <div className="text-2xl font-bold text-navy">{formatDuration(metrics.avgResolutionTime)}</div>
                <div className="text-xs text-gray-500 mt-1">Across all completed requests</div>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="text-sm text-gray-600 mb-2">Completion Rate</div>
                <div className="text-2xl font-bold text-navy">{metrics.completionRate.toFixed(1)}%</div>
                <div className="text-xs text-gray-500 mt-1">
                  {allRequests.filter((r) => r.status === 'COMPLETED').length} of{' '}
                  {allRequests.filter((r) => r.status === 'COMPLETED' || r.status === 'REJECTED').length} resolved
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
