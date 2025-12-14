import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Avatar } from '@/components/ui/avatar'
import { mockApi } from '@/api/mockApi'
import { useAuthStore } from '@/store/authStore'
import { formatCurrency, formatPercent, formatDate } from '@/lib/formatters'
import type { AccountAssignment, UserManagement, CollectionActivity, PTP, Account } from '@/types'
import {
  Users,
  Mail,
  UserCheck,
  TrendingUp,
  Phone,
  FileCheck,
  Eye,
  BarChart3,
  Calendar,
  ExternalLink,
  Medal,
} from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

/**
 * Get current month in YYYY-MM format
 */
function getCurrentMonth(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

/**
 * Format month for display
 */
function formatMonth(month: string): string {
  const [year, monthNum] = month.split('-')
  const date = new Date(parseInt(year), parseInt(monthNum) - 1, 1)
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

/**
 * Calculate performance metrics for an assistant or analyst
 */
function calculatePerformanceMetrics(
  assignments: AccountAssignment[],
  activities: CollectionActivity[],
  ptps: PTP[],
  accounts: Account[]
): {
  accountsAssigned: number
  totalAR: number
  collectionMTD: number
  achievement: number
  contactRate: number
  ptpRate: number
  ptpKeptRate: number
} {
  const accountsAssigned = assignments.length
  const totalAR = assignments.reduce((sum, a) => sum + a.total_overdue, 0)

  // Get FAIDs from assignments
  const faids = new Set(assignments.map(a => a.faid))
  // Get account objects that match the FAIDs
  const accountObjects = accounts.filter(acc => faids.has(acc.faid))
  // Create a map of account.id to faid for matching
  const accountIdToFaid = new Map(accountObjects.map(acc => [acc.id, acc.faid]))

  // Calculate collection MTD (month-to-date)
  const currentMonth = getCurrentMonth()
  const monthStart = new Date(currentMonth + '-01')
  const today = new Date()
  
  // Get PTPs that were kept/partial this month for these accounts
  const keptPtps = ptps.filter(
    ptp => 
      faids.has(ptp.faid) &&
      (ptp.status === 'KEPT' || ptp.status === 'PARTIAL') &&
      ptp.actual_date &&
      new Date(ptp.actual_date) >= monthStart &&
      new Date(ptp.actual_date) <= today
  )
  const collectionMTD = keptPtps.reduce((sum, ptp) => sum + (ptp.actual_amount || ptp.promised_amount || 0), 0)

  // Calculate achievement (collection MTD / target)
  // Target is typically 10% of total AR per month, but this can be customized
  const monthTarget = totalAR * 0.1 // 10% of AR as monthly target
  const achievement = monthTarget > 0 ? (collectionMTD / monthTarget) * 100 : 0

  // Calculate contact rate - match activities by accountId
  const accountIds = new Set(accountObjects.map(acc => acc.id))
  const totalActivities = activities.filter(
    act => act.accountId && accountIds.has(act.accountId)
  ).length
  const contactActivities = activities.filter(
    act =>
      act.accountId &&
      accountIds.has(act.accountId) &&
      ['CALL', 'EMAIL', 'VISIT', 'MEETING'].includes(act.activityType)
  ).length
  const contactRate = totalActivities > 0 ? (contactActivities / totalActivities) * 100 : 0

  // Calculate PTP rate
  const assistantPtps = ptps.filter(
    ptp => ptp.faid && faids.has(ptp.faid)
  )
  const ptpRate = accountsAssigned > 0 ? (assistantPtps.length / accountsAssigned) * 100 : 0

  // Calculate PTP kept rate
  const keptPtpsCount = assistantPtps.filter(ptp => ptp.status === 'KEPT' || ptp.status === 'PARTIAL').length
  const ptpKeptRate = assistantPtps.length > 0 ? (keptPtpsCount / assistantPtps.length) * 100 : 0

  return {
    accountsAssigned,
    totalAR,
    collectionMTD,
    achievement,
    contactRate,
    ptpRate,
    ptpKeptRate,
  }
}

/**
 * Generate collection trend data by day for the month
 */
function generateCollectionTrend(
  assignments: AccountAssignment[],
  ptps: PTP[],
  month: string
): Array<{ day: number; [key: string]: number | string }> {
  const [year, monthNum] = month.split('-')
  const daysInMonth = new Date(parseInt(year), parseInt(monthNum), 0).getDate()
  const today = new Date()
  const currentDay = today.getDate()
  const isCurrentMonth = month === getCurrentMonth()

  // Initialize data for all days
  const data: Array<{ day: number; [key: string]: number | string }> = []
  for (let day = 1; day <= daysInMonth; day++) {
    const dayData: { day: number; [key: string]: number | string } = { day }
    data.push(dayData)
  }

  // Get account IDs
  const accountIds = new Set(assignments.map(a => a.faid))

  // Process PTPs to get daily collections
  ptps.forEach(ptp => {
    if (!accountIds.has(ptp.faid)) return
    if (ptp.status !== 'KEPT' && ptp.status !== 'PARTIAL') return
    if (!ptp.actual_date) return

    const ptpDate = new Date(ptp.actual_date)
    const ptpMonth = `${ptpDate.getFullYear()}-${String(ptpDate.getMonth() + 1).padStart(2, '0')}`
    if (ptpMonth !== month) return

    const day = ptpDate.getDate()
    const amount = ptp.actual_amount || ptp.promised_amount || 0
    const assignee = assignments.find(a => a.faid === ptp.faid)?.assigned_to_name || 'Unassigned'
    
    if (data[day - 1]) {
      const currentAmount = (data[day - 1][assignee] as number) || 0
      data[day - 1][assignee] = currentAmount + amount
    }
  })

  return data
}

export default function MyAssistantsPage() {
  const navigate = useNavigate()
  const currentUser = useAuthStore((state) => state.currentUser)
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth())

  // Early return if user is not authenticated or not an ANALYST
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <p className="text-gray-600">Please log in to view assistants</p>
          </div>
        </div>
      </div>
    )
  }

  if (currentUser.role !== 'ANALYST') {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <p className="text-gray-600">This page is only accessible to Collection Analysts</p>
          </div>
        </div>
      </div>
    )
  }

  const analystId = String(currentUser.id)

  // Fetch account assignments
  const { data: assignments } = useQuery({
    queryKey: ['accountAssignments', analystId, selectedMonth],
    queryFn: () => mockApi.accountAssignments.getByAnalyst(analystId, selectedMonth),
  })

  // Fetch assistants assigned to this analyst
  const { data: assistantAssignments } = useQuery({
    queryKey: ['collectionAssistants', analystId, selectedMonth],
    queryFn: () => mockApi.collectionAssistants.getByAnalyst(analystId, selectedMonth),
  })

  // Fetch all assistants
  const { data: allAssistants } = useQuery({
    queryKey: ['collectionAssistants', 'all'],
    queryFn: () => mockApi.collectionAssistants.getAll(),
  })

  // Fetch activities for performance calculations
  const { data: activitiesData } = useQuery({
    queryKey: ['activities', 'dashboard', currentUser.id, currentUser.role],
    queryFn: async () => {
      if (!currentUser.id) return []
      return mockApi.activities.getForDashboard(currentUser.id, currentUser.role)
    },
    enabled: !!currentUser.id,
  })

  // Fetch PTPs for performance calculations
  const { data: ptpsData } = useQuery({
    queryKey: ['ptps', 'collector', currentUser.id],
    queryFn: async () => {
      if (!currentUser.id) return []
      return mockApi.ptps.getByCollector(String(currentUser.id))
    },
    enabled: !!currentUser.id,
  })

  const { data: accountsData } = useQuery({
    queryKey: ['accounts', currentUser],
    queryFn: () => mockApi.accounts.getAll(currentUser, {}),
  })

  const activities = activitiesData || []
  const ptps = ptpsData || []
  const accounts = accountsData?.items || []

  // Group assignments by assistant
  const assignmentsByAssistant = useMemo(() => {
    if (!assignments) return new Map<string, AccountAssignment[]>()
    
    const map = new Map<string, AccountAssignment[]>()
    assignments.forEach((assignment) => {
      if (assignment.assigned_to_role === 'COLLECTION_ASSISTANT') {
        const existing = map.get(assignment.assigned_to) || []
        existing.push(assignment)
        map.set(assignment.assigned_to, existing)
      } else if (assignment.assigned_to_role === 'ANALYST' && assignment.assigned_to === analystId) {
        const existing = map.get('SELF') || []
        existing.push(assignment)
        map.set('SELF', existing)
      }
    })
    return map
  }, [assignments, analystId])

  // Get assistant info
  const getAssistantInfo = (assistantId: string): UserManagement | undefined => {
    return allAssistants?.find(a => a.user_id === assistantId)
  }

  // Get assistants with their assignments
  const assistantsWithAssignments = useMemo(() => {
    if (!assistantAssignments || !allAssistants) return []
    
    return assistantAssignments
      .filter(aa => aa.status === 'ACTIVE')
      .map(aa => {
        const assistant = getAssistantInfo(aa.assistant_id)
        if (!assistant) return null
        const assistantAssignments = assignmentsByAssistant.get(aa.assistant_id) || []
        return {
          assistant,
          assignments: assistantAssignments,
        }
      })
      .filter((item): item is { assistant: UserManagement; assignments: AccountAssignment[] } => item !== null)
  }, [assistantAssignments, allAssistants, assignmentsByAssistant])

  // Calculate summary stats
  const summaryStats = useMemo(() => {
    if (!assignments) {
      return {
        totalAssistants: 0,
        totalAccountsDistributed: 0,
        totalARDistributed: 0,
        unassignedAccounts: 0,
      }
    }

    const assistantAssignments = assignments.filter(a => a.assigned_to_role === 'COLLECTION_ASSISTANT')
    const selfAssignments = assignments.filter(a => a.assigned_to_role === 'ANALYST' && a.assigned_to === analystId)
    const unassigned = assignments.filter(
      a => a.assigned_to_role === 'ANALYST' && a.assigned_to !== analystId && !a.assigned_to
    )

    return {
      totalAssistants: new Set(assistantAssignments.map(a => a.assigned_to)).size,
      totalAccountsDistributed: assistantAssignments.length + selfAssignments.length,
      totalARDistributed: assistantAssignments.reduce((sum, a) => sum + a.total_overdue, 0) +
                         selfAssignments.reduce((sum, a) => sum + a.total_overdue, 0),
      unassignedAccounts: unassigned.length,
    }
  }, [assignments, analystId])

  // Calculate performance for each assistant
  const assistantPerformance = useMemo(() => {
    return assistantsWithAssignments.map(({ assistant, assignments: assistantAssignments }) => {
      const metrics = calculatePerformanceMetrics(assistantAssignments, activities, ptps, accounts)
      return {
        assistant,
        ...metrics,
      }
    })
  }, [assistantsWithAssignments, activities, ptps, accounts])

  // Calculate self performance
  const selfAssignments = assignmentsByAssistant.get('SELF') || []
  const selfPerformance = useMemo(() => {
    return calculatePerformanceMetrics(selfAssignments, activities, ptps, accounts)
  }, [selfAssignments, activities, ptps, accounts])

  // Prepare comparison table data
  const comparisonData = useMemo(() => {
    const allPerformers = [
      ...assistantPerformance.map(perf => ({
        name: perf.assistant.full_name,
        type: 'assistant' as const,
        ...perf,
      })),
      {
        name: 'My Direct Accounts',
        type: 'self' as const,
        assistant: null,
        ...selfPerformance,
      },
    ]

    // Sort by achievement descending
    const sorted = [...allPerformers].sort((a, b) => b.achievement - a.achievement)

    // Add rank
    return sorted.map((item, index) => ({
      ...item,
      rank: index + 1,
    }))
  }, [assistantPerformance, selfPerformance])

  // Generate collection trend chart data
  const collectionTrendData = useMemo(() => {
    if (!assignments) return []
    
    // Combine all assignments for trend calculation
    const allAssignments = Array.from(assignmentsByAssistant.values()).flat()
    const trendData = generateCollectionTrend(allAssignments, ptps, selectedMonth)
    
    // Get unique assignee names for chart series
    const assigneeNames = new Set<string>()
    assignments.forEach(a => {
      if (a.assigned_to_name) assigneeNames.add(a.assigned_to_name)
    })
    if (selfAssignments.length > 0) assigneeNames.add(currentUser.name || 'My Direct Accounts')

    return { data: trendData, assignees: Array.from(assigneeNames) }
  }, [assignments, assignmentsByAssistant, ptps, selectedMonth, selfAssignments, currentUser.name])

  // Generate month options (current month and previous 2 months)
  const monthOptions = useMemo(() => {
    const options: string[] = []
    const current = new Date()
    for (let i = 0; i < 3; i++) {
      const date = new Date(current.getFullYear(), current.getMonth() - i, 1)
      const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      options.push(month)
    }
    return options
  }, [])

  return (
    <div className="bg-gray-50 p-6 min-h-full">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Section 1 - Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-navy mb-2">My Collection Assistants</h1>
            <p className="text-gray-600">View and manage your assigned assistants and their performance</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-gray-500" />
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md bg-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan"
              >
                {monthOptions.map(month => (
                  <option key={month} value={month}>
                    {formatMonth(month)}
                  </option>
                ))}
              </select>
            </div>
            <Button
              variant="outline"
              onClick={() => navigate('/account-assignments')}
              className="flex items-center gap-2"
            >
              <ExternalLink className="h-4 w-4" />
              Account Assignments
            </Button>
          </div>
        </div>

        {/* Section 2 - Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Total Assistants Assigned</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-navy">{summaryStats.totalAssistants}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Total Accounts Distributed</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-navy">{summaryStats.totalAccountsDistributed}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Total AR Distributed</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-navy">{formatCurrency(summaryStats.totalARDistributed)}</div>
            </CardContent>
          </Card>

          <Card className={summaryStats.unassignedAccounts > 0 ? 'border-red/50 bg-red/5' : ''}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Unassigned Accounts</CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${summaryStats.unassignedAccounts > 0 ? 'text-red' : 'text-gray-600'}`}>
                {summaryStats.unassignedAccounts}
              </div>
              {summaryStats.unassignedAccounts > 0 && (
                <p className="text-xs text-red mt-1">Action required</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Section 3 - Assistant Performance Cards */}
        {assistantPerformance.length > 0 && (
          <div>
            <h2 className="text-xl font-semibold text-navy mb-4">Assistant Performance</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {assistantPerformance.map((perf) => (
                <Card key={perf.assistant.user_id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-start gap-3">
                      <Avatar name={perf.assistant.full_name} className="h-10 w-10" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <CardTitle className="text-base font-semibold text-navy truncate">
                            {perf.assistant.full_name}
                          </CardTitle>
                          <Badge className="bg-green text-white text-xs">
                            <UserCheck className="h-3 w-3 mr-1" />
                            Active
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Mail className="h-4 w-4" />
                          <span className="truncate">{perf.assistant.email}</span>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Accounts Assigned</p>
                        <p className="text-lg font-semibold text-navy">{perf.accountsAssigned}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Total AR</p>
                        <p className="text-lg font-semibold text-navy">{formatCurrency(perf.totalAR)}</p>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-xs text-gray-500">Collection MTD</p>
                        <p className="text-sm font-semibold text-navy">{formatCurrency(perf.collectionMTD)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Progress value={Math.min(perf.achievement, 100)} className="flex-1 h-2" />
                        <span className="text-xs font-medium text-gray-700 min-w-[50px]">
                          {formatPercent(perf.achievement)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">Achievement</p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-gray-200">
                      <div>
                        <p className="text-xs text-gray-500">Contact Rate</p>
                        <p className="text-sm font-semibold text-navy">{formatPercent(perf.contactRate)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">PTP Rate</p>
                        <p className="text-sm font-semibold text-navy">{formatPercent(perf.ptpRate)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">PTP Kept</p>
                        <p className="text-sm font-semibold text-navy">{formatPercent(perf.ptpKeptRate)}</p>
                      </div>
                    </div>

                    <div className="flex gap-2 pt-2 border-t border-gray-200">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => navigate(`/worklist?assistant=${perf.assistant.user_id}`)}
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        View Accounts
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => navigate(`/account-assignments?assistant=${perf.assistant.user_id}`)}
                      >
                        <Users className="h-4 w-4 mr-1" />
                        Assign More
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Section 4 - Self Performance Card */}
        {selfAssignments.length > 0 && (
          <div>
            <h2 className="text-xl font-semibold text-navy mb-4">My Direct Accounts</h2>
            <Card className="border-2 border-cyan/20">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-navy">My Direct Accounts</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Accounts Assigned</p>
                    <p className="text-lg font-semibold text-navy">{selfPerformance.accountsAssigned}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Total AR</p>
                    <p className="text-lg font-semibold text-navy">{formatCurrency(selfPerformance.totalAR)}</p>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs text-gray-500">Collection MTD</p>
                    <p className="text-sm font-semibold text-navy">{formatCurrency(selfPerformance.collectionMTD)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Progress value={Math.min(selfPerformance.achievement, 100)} className="flex-1 h-2" />
                    <span className="text-xs font-medium text-gray-700 min-w-[50px]">
                      {formatPercent(selfPerformance.achievement)}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Achievement</p>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-gray-200">
                  <div>
                    <p className="text-xs text-gray-500">Contact Rate</p>
                    <p className="text-sm font-semibold text-navy">{formatPercent(selfPerformance.contactRate)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">PTP Rate</p>
                    <p className="text-sm font-semibold text-navy">{formatPercent(selfPerformance.ptpRate)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">PTP Kept</p>
                    <p className="text-sm font-semibold text-navy">{formatPercent(selfPerformance.ptpKeptRate)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Section 5 - Performance Comparison Table */}
        {comparisonData.length > 0 && (
          <div>
            <h2 className="text-xl font-semibold text-navy mb-4">Performance Comparison</h2>
            <Card>
              <CardContent className="pt-6">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Rank</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Name</th>
                        <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Accounts</th>
                        <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Total AR</th>
                        <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Collection MTD</th>
                        <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Achievement %</th>
                        <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Contact Rate</th>
                        <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">PTP Rate</th>
                        <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">PTP Kept Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {comparisonData.map((item) => (
                        <tr key={item.name} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              {item.rank === 1 && <Medal className="h-5 w-5 text-yellow" />}
                              {item.rank === 2 && <Medal className="h-5 w-5 text-gray-400" />}
                              {item.rank === 3 && <Medal className="h-5 w-5 text-amber" />}
                              <span className="text-sm font-medium text-gray-700">{item.rank}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span className="text-sm font-medium text-navy">{item.name}</span>
                          </td>
                          <td className="py-3 px-4 text-right text-sm text-gray-700">{item.accountsAssigned}</td>
                          <td className="py-3 px-4 text-right text-sm text-gray-700">{formatCurrency(item.totalAR)}</td>
                          <td className="py-3 px-4 text-right text-sm text-gray-700">{formatCurrency(item.collectionMTD)}</td>
                          <td className="py-3 px-4 text-right">
                            <span className="text-sm font-semibold text-navy">{formatPercent(item.achievement)}</span>
                          </td>
                          <td className="py-3 px-4 text-right text-sm text-gray-700">{formatPercent(item.contactRate)}</td>
                          <td className="py-3 px-4 text-right text-sm text-gray-700">{formatPercent(item.ptpRate)}</td>
                          <td className="py-3 px-4 text-right text-sm text-gray-700">{formatPercent(item.ptpKeptRate)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Section 6 - Collection Trend Chart */}
        {collectionTrendData.data.length > 0 && (
          <div>
            <h2 className="text-xl font-semibold text-navy mb-4">Collection Trend</h2>
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold text-gray-700 flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-cyan" />
                  Daily Collection by Assignee - {formatMonth(selectedMonth)}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={collectionTrendData.data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis 
                      dataKey="day" 
                      label={{ value: 'Day of Month', position: 'insideBottom', offset: -5 }}
                      stroke="#6b7280"
                    />
                    <YAxis 
                      label={{ value: 'Collection Amount (₱)', angle: -90, position: 'insideLeft' }}
                      stroke="#6b7280"
                      tickFormatter={(value) => formatCurrency(value)}
                    />
                    <Tooltip
                      formatter={(value: number) => formatCurrency(value)}
                      labelFormatter={(label) => `Day ${label}`}
                    />
                    <Legend />
                    {collectionTrendData.assignees.map((assignee, index) => {
                      const colors = ['#4ABFED', '#10B981', '#F59E0B', '#EF4444', '#1E3A5F', '#FFD100']
                      const color = colors[index % colors.length]
                      return (
                        <Bar key={assignee} dataKey={assignee} fill={color} name={assignee} />
                      )
                    })}
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Empty State */}
        {assistantPerformance.length === 0 && selfAssignments.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center">
              <Users className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p className="text-lg font-medium text-gray-600 mb-2">No assistants assigned</p>
              <p className="text-sm text-gray-500 mb-4">
                You don't have any assistants assigned for {formatMonth(selectedMonth)}.
              </p>
              <Button onClick={() => navigate('/account-assignments')}>
                Go to Account Assignments
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
