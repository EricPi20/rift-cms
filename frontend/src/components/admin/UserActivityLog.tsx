import { useState, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  LogIn,
  LogOut,
  FileText,
  Activity,
  TrendingUp,
  UserCheck,
  UserX,
  Shield,
  Calendar,
  Clock,
  Filter,
  X,
} from 'lucide-react'
import { users } from '@/api/mock/users'
import { accounts } from '@/api/mock/accounts'
import { activities } from '@/api/mock/activities'
import type { User, UserRole } from '@/types'

interface UserActivityLogProps {
  userId: string
}

type ActivityType =
  | 'LOGIN'
  | 'LOGOUT'
  | 'CREATED_PTP'
  | 'LOGGED_ACTIVITY'
  | 'UPDATED_SCORE'
  | 'ROLE_CHANGED'
  | 'STATUS_CHANGED'
  | 'CREATED_ARRANGEMENT'
  | 'APPROVED_ARRANGEMENT'
  | 'REJECTED_ARRANGEMENT'
  | 'CREATED_REQUEST'
  | 'RESOLVED_REQUEST'
  | 'UPDATED_ACCOUNT'
  | 'ASSIGNED_ACCOUNT'
  | 'UNASSIGNED_ACCOUNT'

interface UserActivity {
  id: string
  type: ActivityType
  description: string
  timestamp: string
  ipAddress: string
  metadata?: {
    accountId?: number
    accountFaid?: string
    accountName?: string
    oldValue?: string
    newValue?: string
  }
}

/**
 * Generate mock IP address
 */
function generateMockIP(): string {
  return `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`
}

/**
 * Generate mock activities for a user based on their role and assigned accounts
 */
function generateUserActivities(userId: string): UserActivity[] {
  const user = users.find((u) => String(u.id) === userId)
  if (!user) return []

  const userActivities: UserActivity[] = []
  const now = new Date()
  const userIdNum = Number(userId)

  // Get user's assigned accounts
  const assignedAccounts = accounts.filter(
    (acc) =>
      acc.assignedAnalystId === userIdNum || acc.assignedAccountManagerId === userIdNum
  )

  // Get activities performed by this user
  const userCollectionActivities = activities.filter((act) => act.performedById === userIdNum)

  // 1. Login events (most recent activity)
  if (user.lastLoginAt) {
    const loginDate = new Date(user.lastLoginAt)
    userActivities.push({
      id: `login-${userId}-${loginDate.getTime()}`,
      type: 'LOGIN',
      description: `Logged in to the system`,
      timestamp: loginDate.toISOString(),
      ipAddress: generateMockIP(),
    })
  }

  // Add more login events (past 30 days)
  for (let i = 1; i <= 5; i++) {
    const daysAgo = Math.floor(Math.random() * 30) + 1
    const loginTime = new Date(now)
    loginTime.setDate(loginTime.getDate() - daysAgo)
    loginTime.setHours(8 + Math.floor(Math.random() * 10), Math.floor(Math.random() * 60))

    userActivities.push({
      id: `login-${userId}-${i}-${loginTime.getTime()}`,
      type: 'LOGIN',
      description: `Logged in to the system`,
      timestamp: loginTime.toISOString(),
      ipAddress: generateMockIP(),
    })
  }

  // 2. Logout events (after each login)
  userActivities.forEach((activity, index) => {
    if (activity.type === 'LOGIN' && index < userActivities.length - 1) {
      const logoutTime = new Date(activity.timestamp)
      logoutTime.setHours(logoutTime.getHours() + Math.floor(Math.random() * 8) + 1)

      userActivities.splice(index + 1, 0, {
        id: `logout-${userId}-${index}-${logoutTime.getTime()}`,
        type: 'LOGOUT',
        description: `Logged out of the system`,
        timestamp: logoutTime.toISOString(),
        ipAddress: activity.ipAddress,
      })
    }
  })

  // 3. Collection activities (logged by this user)
  userCollectionActivities.slice(0, 10).forEach((activity) => {
    const account = accounts.find((acc) => acc.id === activity.accountId)
    userActivities.push({
      id: `activity-${activity.id}`,
      type: 'LOGGED_ACTIVITY',
      description: `Logged ${activity.activityType.toLowerCase()} activity for account ${account?.faid || 'N/A'}`,
      timestamp: activity.performedDate,
      ipAddress: generateMockIP(),
      metadata: {
        accountId: activity.accountId,
        accountFaid: account?.faid,
        accountName: account?.accountName,
      },
    })
  })

  // 4. Created PTPs (for analysts)
  if (user.role === 'ANALYST' && assignedAccounts.length > 0) {
    for (let i = 0; i < Math.min(3, assignedAccounts.length); i++) {
      const account = assignedAccounts[Math.floor(Math.random() * assignedAccounts.length)]
      const ptpDate = new Date(now)
      ptpDate.setDate(ptpDate.getDate() - Math.floor(Math.random() * 60))

      userActivities.push({
        id: `ptp-${userId}-${i}-${ptpDate.getTime()}`,
        type: 'CREATED_PTP',
        description: `Created Promise to Pay for account ${account.faid}`,
        timestamp: ptpDate.toISOString(),
        ipAddress: generateMockIP(),
        metadata: {
          accountId: account.id,
          accountFaid: account.faid,
          accountName: account.accountName,
        },
      })
    }
  }

  // 5. Updated scores (for analysts and account managers)
  if (['ANALYST', 'ACCOUNT_MANAGER'].includes(user.role) && assignedAccounts.length > 0) {
    for (let i = 0; i < Math.min(2, assignedAccounts.length); i++) {
      const account = assignedAccounts[Math.floor(Math.random() * assignedAccounts.length)]
      const scoreDate = new Date(now)
      scoreDate.setDate(scoreDate.getDate() - Math.floor(Math.random() * 90))
      const oldScore = account.priorityScore
      const newScore = Math.min(100, oldScore + Math.floor(Math.random() * 10) - 5)

      userActivities.push({
        id: `score-${userId}-${i}-${scoreDate.getTime()}`,
        type: 'UPDATED_SCORE',
        description: `Updated priority score for account ${account.faid}`,
        timestamp: scoreDate.toISOString(),
        ipAddress: generateMockIP(),
        metadata: {
          accountId: account.id,
          accountFaid: account.faid,
          accountName: account.accountName,
          oldValue: String(oldScore),
          newValue: String(newScore),
        },
      })
    }
  }

  // 6. Created arrangements (for analysts)
  if (user.role === 'ANALYST' && assignedAccounts.length > 0) {
    for (let i = 0; i < Math.min(2, assignedAccounts.length); i++) {
      const account = assignedAccounts[Math.floor(Math.random() * assignedAccounts.length)]
      const arrDate = new Date(now)
      arrDate.setDate(arrDate.getDate() - Math.floor(Math.random() * 120))

      userActivities.push({
        id: `arrangement-${userId}-${i}-${arrDate.getTime()}`,
        type: 'CREATED_ARRANGEMENT',
        description: `Created payment arrangement for account ${account.faid}`,
        timestamp: arrDate.toISOString(),
        ipAddress: generateMockIP(),
        metadata: {
          accountId: account.id,
          accountFaid: account.faid,
          accountName: account.accountName,
        },
      })
    }
  }

  // 7. Approved arrangements (for leads and industry heads)
  if (['LEAD', 'INDUSTRY_HEAD', 'SALES_CLUSTER_HEAD'].includes(user.role)) {
    for (let i = 0; i < 3; i++) {
      const account = accounts[Math.floor(Math.random() * Math.min(5, accounts.length))]
      const approveDate = new Date(now)
      approveDate.setDate(approveDate.getDate() - Math.floor(Math.random() * 90))

      userActivities.push({
        id: `approve-${userId}-${i}-${approveDate.getTime()}`,
        type: 'APPROVED_ARRANGEMENT',
        description: `Approved payment arrangement for account ${account.faid}`,
        timestamp: approveDate.toISOString(),
        ipAddress: generateMockIP(),
        metadata: {
          accountId: account.id,
          accountFaid: account.faid,
          accountName: account.accountName,
        },
      })
    }
  }

  // 8. Created requests (for analysts)
  if (user.role === 'ANALYST' && assignedAccounts.length > 0) {
    for (let i = 0; i < Math.min(2, assignedAccounts.length); i++) {
      const account = assignedAccounts[Math.floor(Math.random() * assignedAccounts.length)]
      const reqDate = new Date(now)
      reqDate.setDate(reqDate.getDate() - Math.floor(Math.random() * 60))

      userActivities.push({
        id: `request-${userId}-${i}-${reqDate.getTime()}`,
        type: 'CREATED_REQUEST',
        description: `Created billing request for account ${account.faid}`,
        timestamp: reqDate.toISOString(),
        ipAddress: generateMockIP(),
        metadata: {
          accountId: account.id,
          accountFaid: account.faid,
          accountName: account.accountName,
        },
      })
    }
  }

  // 9. Resolved requests (for billing analysts)
  if (user.role === 'BILLING_ANALYST') {
    for (let i = 0; i < 5; i++) {
      const account = accounts[Math.floor(Math.random() * Math.min(5, accounts.length))]
      const resolveDate = new Date(now)
      resolveDate.setDate(resolveDate.getDate() - Math.floor(Math.random() * 30))

      userActivities.push({
        id: `resolve-${userId}-${i}-${resolveDate.getTime()}`,
        type: 'RESOLVED_REQUEST',
        description: `Resolved billing request for account ${account.faid}`,
        timestamp: resolveDate.toISOString(),
        ipAddress: generateMockIP(),
        metadata: {
          accountId: account.id,
          accountFaid: account.faid,
          accountName: account.accountName,
        },
      })
    }
  }

  // 10. Role changes (for admins or if user had role changes)
  if (user.role === 'ADMIN') {
    const roleChangeDate = new Date(user.createdAt)
    roleChangeDate.setDate(roleChangeDate.getDate() + 1)

    userActivities.push({
      id: `role-${userId}-${roleChangeDate.getTime()}`,
      type: 'ROLE_CHANGED',
      description: `User role set to ${user.role}`,
      timestamp: roleChangeDate.toISOString(),
      ipAddress: generateMockIP(),
      metadata: {
        oldValue: 'N/A',
        newValue: user.role,
      },
    })
  }

  // 11. Status changes
  if (!user.isActive) {
    const statusDate = new Date(now)
    statusDate.setDate(statusDate.getDate() - Math.floor(Math.random() * 30))

    userActivities.push({
      id: `status-${userId}-${statusDate.getTime()}`,
      type: 'STATUS_CHANGED',
      description: `User account deactivated`,
      timestamp: statusDate.toISOString(),
      ipAddress: generateMockIP(),
      metadata: {
        oldValue: 'ACTIVE',
        newValue: 'INACTIVE',
      },
    })
  }

  // Sort by timestamp (most recent first)
  return userActivities.sort((a, b) => {
    return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  })
}

/**
 * Get icon for activity type
 */
function getActivityIcon(type: ActivityType, isActive?: boolean) {
  switch (type) {
    case 'LOGIN':
      return <LogIn className="h-5 w-5 text-green-600" />
    case 'LOGOUT':
      return <LogOut className="h-5 w-5 text-gray-600" />
    case 'CREATED_PTP':
    case 'LOGGED_ACTIVITY':
      return <Activity className="h-5 w-5 text-cyan" />
    case 'UPDATED_SCORE':
      return <TrendingUp className="h-5 w-5 text-amber" />
    case 'ROLE_CHANGED':
      return <Shield className="h-5 w-5 text-navy" />
    case 'STATUS_CHANGED':
      return isActive ? (
        <UserCheck className="h-5 w-5 text-green-600" />
      ) : (
        <UserX className="h-5 w-5 text-red" />
      )
    case 'CREATED_ARRANGEMENT':
    case 'APPROVED_ARRANGEMENT':
    case 'REJECTED_ARRANGEMENT':
      return <FileText className="h-5 w-5 text-yellow" />
    case 'CREATED_REQUEST':
    case 'RESOLVED_REQUEST':
      return <FileText className="h-5 w-5 text-cyan" />
    case 'UPDATED_ACCOUNT':
    case 'ASSIGNED_ACCOUNT':
    case 'UNASSIGNED_ACCOUNT':
      return <Activity className="h-5 w-5 text-navy" />
    default:
      return <Activity className="h-5 w-5 text-gray-600" />
  }
}

/**
 * Format activity type for display
 */
function formatActivityType(type: ActivityType): string {
  return type
    .split('_')
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(' ')
}

/**
 * Format timestamp for display
 */
function formatTimestamp(timestamp: string): string {
  const date = new Date(timestamp)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`

  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function UserActivityLog({ userId }: UserActivityLogProps) {
  const [selectedType, setSelectedType] = useState<ActivityType | 'ALL'>('ALL')
  const [dateFrom, setDateFrom] = useState<string>('')
  const [dateTo, setDateTo] = useState<string>('')

  const user = users.find((u) => String(u.id) === userId)

  // Generate all activities
  const allActivities = useMemo(() => {
    if (!user) return []
    return generateUserActivities(userId)
  }, [userId, user])

  // Filter activities
  const filteredActivities = useMemo(() => {
    let filtered = allActivities

    // Filter by type
    if (selectedType !== 'ALL') {
      filtered = filtered.filter((act) => act.type === selectedType)
    }

    // Filter by date range
    if (dateFrom) {
      const fromDate = new Date(dateFrom)
      fromDate.setHours(0, 0, 0, 0)
      filtered = filtered.filter((act) => new Date(act.timestamp) >= fromDate)
    }

    if (dateTo) {
      const toDate = new Date(dateTo)
      toDate.setHours(23, 59, 59, 999)
      filtered = filtered.filter((act) => new Date(act.timestamp) <= toDate)
    }

    return filtered
  }, [allActivities, selectedType, dateFrom, dateTo])

  // Get unique activity types for filter
  const activityTypes = useMemo(() => {
    const types = new Set<ActivityType>()
    allActivities.forEach((act) => types.add(act.type))
    return Array.from(types).sort()
  }, [allActivities])

  // Set default date range (last 30 days)
  const setDefaultDateRange = () => {
    const toDate = new Date()
    const fromDate = new Date()
    fromDate.setDate(fromDate.getDate() - 30)

    setDateTo(toDate.toISOString().split('T')[0])
    setDateFrom(fromDate.toISOString().split('T')[0])
  }

  if (!user) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-gray-600">User not found</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg text-navy">Activity Log</CardTitle>
      </CardHeader>
      <CardContent>
        {/* Filters */}
        <div className="mb-6 space-y-4">
          <div className="flex flex-wrap gap-4 items-end">
            {/* Activity Type Filter */}
            <div className="flex-1 min-w-[200px]">
              <label htmlFor="activityType" className="block text-sm font-medium text-gray-700 mb-1">
                Activity Type
              </label>
              <select
                id="activityType"
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value as ActivityType | 'ALL')}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <option value="ALL">All Activities</option>
                {activityTypes.map((type) => (
                  <option key={type} value={type}>
                    {formatActivityType(type)}
                  </option>
                ))}
              </select>
            </div>

            {/* Date From */}
            <div className="flex-1 min-w-[150px]">
              <label htmlFor="dateFrom" className="block text-sm font-medium text-gray-700 mb-1">
                From Date
              </label>
              <Input
                id="dateFrom"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
            </div>

            {/* Date To */}
            <div className="flex-1 min-w-[150px]">
              <label htmlFor="dateTo" className="block text-sm font-medium text-gray-700 mb-1">
                To Date
              </label>
              <Input
                id="dateTo"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={setDefaultDateRange}
                className="h-10"
              >
                <Calendar className="h-4 w-4 mr-2" />
                Last 30 Days
              </Button>
              {(selectedType !== 'ALL' || dateFrom || dateTo) && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSelectedType('ALL')
                    setDateFrom('')
                    setDateTo('')
                  }}
                  className="h-10"
                >
                  <X className="h-4 w-4 mr-2" />
                  Clear
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Activity Timeline */}
        {filteredActivities.length === 0 ? (
          <div className="text-center py-12">
            <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 font-medium">No activity recorded for this user</p>
            {(selectedType !== 'ALL' || dateFrom || dateTo) && (
              <p className="text-sm text-gray-500 mt-2">
                Try adjusting your filters to see more results
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredActivities.map((activity) => (
              <div
                key={activity.id}
                className="flex gap-4 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                {/* Icon */}
                <div className="flex-shrink-0 mt-1">
                  {getActivityIcon(
                    activity.type,
                    activity.metadata?.newValue !== 'INACTIVE'
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">{activity.description}</p>
                      {activity.metadata?.accountFaid && (
                        <p className="text-xs text-gray-500 mt-1">
                          Account: {activity.metadata.accountFaid} -{' '}
                          {activity.metadata.accountName}
                        </p>
                      )}
                      {activity.metadata?.oldValue && activity.metadata?.newValue && (
                        <p className="text-xs text-gray-500 mt-1">
                          Changed from {activity.metadata.oldValue} to {activity.metadata.newValue}
                        </p>
                      )}
                    </div>
                    <div className="flex-shrink-0 text-right">
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <Clock className="h-3 w-3" />
                        <span>{formatTimestamp(activity.timestamp)}</span>
                      </div>
                      <div className="text-xs text-gray-400 mt-1">IP: {activity.ipAddress}</div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

