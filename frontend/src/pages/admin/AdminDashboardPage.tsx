import { useQuery } from '@tanstack/react-query'
import { useNavigate, Link } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { mockApi } from '@/api/mockApi'
import type { UserRole } from '@/types'
import {
  Users,
  UsersRound,
  Building2,
  Activity,
  UserPlus,
  Plus,
  Settings,
  LayoutDashboard,
  FileSearch,
  AlertTriangle,
  ArrowRight,
  Clock,
} from 'lucide-react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts'
import { useMemo } from 'react'

// Role colors for pie chart - improved color palette with better differentiation
const roleColors: Record<UserRole, string> = {
  ADMIN: '#1E3A5F', // navy
  MANAGEMENT: '#4ABFED', // cyan
  SALES_CLUSTER_HEAD: '#10B981', // green
  COLLECTION_CLUSTER_HEAD: '#059669', // emerald green (darker)
  COLLECTION_STRATEGY: '#FFD100', // yellow
  COLLECTION_STRATEGIST: '#F59E0B', // amber
  INDUSTRY_HEAD: '#3B82F6', // blue
  LEAD: '#F97316', // orange
  ACCOUNT_MANAGER: '#06B6D4', // cyan (lighter)
  ANALYST: '#22C55E', // green (lighter)
  BILLING_ANALYST: '#EF4444', // red
}

// Format role name for display
function formatRoleName(role: string): string {
  return role
    .split('_')
    .map(word => word.charAt(0) + word.slice(1).toLowerCase())
    .join(' ')
}

// Format timestamp for display
function formatTimestamp(timestamp: string): string {
  const date = new Date(timestamp)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  })
}

// Action type labels
const actionLabels: Record<string, string> = {
  USER_LOGIN: 'User Login',
  USER_LOGOUT: 'User Logout',
  USER_CREATED: 'User Created',
  USER_UPDATED: 'User Updated',
  USER_DEACTIVATED: 'User Deactivated',
  TEAM_CREATED: 'Team Created',
  TEAM_UPDATED: 'Team Updated',
  CLUSTER_CREATED: 'Cluster Created',
  CLUSTER_UPDATED: 'Cluster Updated',
  PTP_CREATED: 'PTP Created',
  PTP_STATUS_CHANGED: 'PTP Status Changed',
  ARRANGEMENT_CREATED: 'Arrangement Created',
  ARRANGEMENT_APPROVED: 'Arrangement Approved',
  ARRANGEMENT_REJECTED: 'Arrangement Rejected',
  SCORE_UPDATED: 'Score Updated',
  TARGET_UPLOADED: 'Target Uploaded',
  REQUEST_CREATED: 'Request Created',
  REQUEST_COMPLETED: 'Request Completed',
}

export default function AdminDashboardPage() {
  const navigate = useNavigate()

  // Fetch users data
  const { data: usersData, isLoading: usersLoading, error: usersError } = useQuery({
    queryKey: ['users', 'all'],
    queryFn: () => mockApi.users.getAll({ page: 1, pageSize: 10000 }),
  })

  // Fetch teams data
  const { data: teamsData, isLoading: teamsLoading, error: teamsError } = useQuery({
    queryKey: ['teams', 'all'],
    queryFn: () => mockApi.teams.getAll(),
  })

  // Fetch clusters data
  const { data: clustersData, isLoading: clustersLoading, error: clustersError } = useQuery({
    queryKey: ['clusters', 'all'],
    queryFn: () => mockApi.clusters.getAll(),
  })

  // Fetch recent audit logs
  const { data: auditLogsData, isLoading: auditLogsLoading, error: auditLogsError } = useQuery({
    queryKey: ['auditLogs', 'recent'],
    queryFn: () => mockApi.auditLogs.getAll({ page: 1, pageSize: 10, sortBy: 'timestamp', sortOrder: 'desc' }),
  })

  const isLoading = usersLoading || teamsLoading || clustersLoading || auditLogsLoading
  const hasError = usersError || teamsError || clustersError || auditLogsError

  // Calculate stats
  const stats = useMemo(() => {
    if (!usersData) {
      return {
        totalUsers: 0,
        activeUsers: 0,
        totalTeams: 0,
        totalClusters: 0,
        userDistribution: [],
      }
    }

    const totalUsers = usersData.items.length
    const activeUsers = usersData.items.filter((u) => u.is_active).length

    // Calculate user distribution by role
    const roleCounts: Record<UserRole, number> = {} as Record<UserRole, number>
    usersData.items.forEach((user) => {
      roleCounts[user.role] = (roleCounts[user.role] || 0) + 1
    })

    const userDistribution = Object.entries(roleCounts)
      .map(([role, count]) => ({
        name: formatRoleName(role),
        value: count,
        color: roleColors[role as UserRole] || '#6B7280',
      }))
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value)

    return {
      totalUsers,
      activeUsers,
      totalTeams: teamsData?.length || 0,
      totalClusters: clustersData?.length || 0,
      userDistribution,
    }
  }, [usersData, teamsData, clustersData])

  // Navigation cards data
  const navigationCards = [
    {
      title: 'Users',
      description: 'Manage user accounts and permissions',
      icon: Users,
      path: '/admin/users',
      count: stats.totalUsers,
      color: 'text-cyan',
      bgColor: 'bg-cyan/10',
    },
    {
      title: 'Teams',
      description: 'Organize users into teams',
      icon: UsersRound,
      path: '/admin/teams',
      count: stats.totalTeams,
      color: 'text-green',
      bgColor: 'bg-green/10',
    },
    {
      title: 'Clusters',
      description: 'Manage cluster hierarchies',
      icon: Building2,
      path: '/admin/clusters',
      count: stats.totalClusters,
      color: 'text-amber',
      bgColor: 'bg-amber/10',
    },
    {
      title: 'Settings',
      description: 'Configure system settings',
      icon: Settings,
      path: '/admin/settings',
      count: undefined,
      color: 'text-navy',
      bgColor: 'bg-navy/10',
    },
    {
      title: 'Audit Log',
      description: 'View system activity logs',
      icon: FileSearch,
      path: '/admin/audit-log',
      count: undefined,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
    },
    {
      title: 'Dashboard',
      description: 'Return to main dashboard',
      icon: LayoutDashboard,
      path: '/dashboard',
      count: undefined,
      color: 'text-gray-600',
      bgColor: 'bg-gray-100',
    },
  ]

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-navy"></div>
          <p className="text-gray-600 mt-4">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  if (hasError) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <AlertTriangle className="h-12 w-12 text-red mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-navy mb-2">Error Loading Dashboard</h2>
          <p className="text-gray-600 mb-4">There was an error loading dashboard data. Please try refreshing the page.</p>
          <Button onClick={() => window.location.reload()}>Refresh Page</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-navy">Admin Dashboard</h1>
        <p className="text-gray-600 mt-2">Manage users, teams, clusters, and system settings</p>
      </div>

      {/* Quick Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Users */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <Users className="h-4 w-4 text-cyan" />
              Total Users
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-navy">{stats.totalUsers}</div>
            <div className="text-sm text-gray-600 mt-1">
              {stats.activeUsers} active
            </div>
          </CardContent>
        </Card>

        {/* Total Teams */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <UsersRound className="h-4 w-4 text-green" />
              Total Teams
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-navy">{stats.totalTeams}</div>
            <div className="text-sm text-gray-600 mt-1">Active teams</div>
          </CardContent>
        </Card>

        {/* Total Clusters */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <Building2 className="h-4 w-4 text-amber" />
              Total Clusters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-navy">{stats.totalClusters}</div>
            <div className="text-sm text-gray-600 mt-1">Active clusters</div>
          </CardContent>
        </Card>

        {/* System Health */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <Activity className="h-4 w-4 text-green" />
              System Health
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-green"></div>
              <div className="text-lg font-semibold text-navy">Operational</div>
            </div>
            <div className="text-sm text-gray-600 mt-1">All systems normal</div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Recent Activity */}
        <div className="lg:col-span-2 space-y-6">
          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Recent System Activity</CardTitle>
                  <CardDescription>Last 10 audit log entries</CardDescription>
                </div>
                <Link to="/admin/audit-log">
                  <Button variant="ghost" size="sm" className="gap-2">
                    View All
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {auditLogsData?.items.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Clock className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                    <p>No recent activity</p>
                  </div>
                ) : (
                  auditLogsData?.items.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-start gap-3 p-3 border border-gray-200 rounded-lg hover:border-cyan transition-colors"
                    >
                      <div className="mt-1">
                        <Activity className="h-4 w-4 text-cyan" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm text-navy">
                            {log.userName}
                          </span>
                          <Badge variant="outline" className="text-xs">
                            {actionLabels[log.action] || log.action}
                          </Badge>
                        </div>
                        <div className="text-xs text-gray-600">
                          {log.entityType} {log.entityId}
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          {formatTimestamp(log.timestamp)}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* System Alerts */}
          <Card>
            <CardHeader>
              <CardTitle>System Alerts</CardTitle>
              <CardDescription>Issues requiring attention</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 border border-amber-200 rounded-lg bg-amber-50">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="h-5 w-5 text-amber" />
                    <div>
                      <div className="font-medium text-sm text-navy">
                        3 users haven't logged in for 30+ days
                      </div>
                      <div className="text-xs text-gray-600">Inactive user accounts</div>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => navigate('/admin/users?filter=inactive')}>
                    View
                  </Button>
                </div>

                <div className="flex items-center justify-between p-3 border border-amber-200 rounded-lg bg-amber-50">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="h-5 w-5 text-amber" />
                    <div>
                      <div className="font-medium text-sm text-navy">
                        2 teams have no assigned accounts
                      </div>
                      <div className="text-xs text-gray-600">Teams without account assignments</div>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => navigate('/admin/teams')}>
                    View
                  </Button>
                </div>

                <div className="flex items-center justify-between p-3 border border-amber-200 rounded-lg bg-amber-50">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="h-5 w-5 text-amber" />
                    <div>
                      <div className="font-medium text-sm text-navy">
                        1 cluster has no members
                      </div>
                      <div className="text-xs text-gray-600">Empty cluster detected</div>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => navigate('/admin/clusters')}>
                    View
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Charts and Quick Actions */}
        <div className="space-y-6">
          {/* User Distribution Chart */}
          <Card>
            <CardHeader>
              <CardTitle>User Distribution</CardTitle>
              <CardDescription>Users by role</CardDescription>
            </CardHeader>
            <CardContent>
              {stats.userDistribution.length > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie
                        data={stats.userDistribution}
                        cx="50%"
                        cy="45%"
                        labelLine={false}
                        outerRadius={90}
                        innerRadius={30}
                        paddingAngle={2}
                        fill="#8884d8"
                        dataKey="value"
                        stroke="#fff"
                        strokeWidth={2}
                      >
                        {stats.userDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#fff',
                          border: '1px solid #e5e7eb',
                          borderRadius: '8px',
                          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                          padding: '12px',
                        }}
                        formatter={(value: number, name: string, props: any) => {
                          const total = stats.userDistribution.reduce((sum, item) => sum + item.value, 0)
                          const percent = ((value / total) * 100).toFixed(1)
                          return `${value} user${value !== 1 ? 's' : ''} (${percent}%)`
                        }}
                        labelFormatter={(label) => label}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="mt-6 space-y-2">
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                      Role Breakdown
                    </div>
                    <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto">
                      {stats.userDistribution.map((entry, index) => {
                        const total = stats.userDistribution.reduce((sum, item) => sum + item.value, 0)
                        const percent = ((entry.value / total) * 100).toFixed(1)
                        return (
                          <div
                            key={index}
                            className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 transition-colors"
                          >
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                              <div
                                className="h-4 w-4 rounded-full flex-shrink-0"
                                style={{ backgroundColor: entry.color }}
                              />
                              <span className="text-sm font-medium text-gray-700 truncate">
                                {entry.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 flex-shrink-0">
                              <span className="text-sm text-gray-500">{percent}%</span>
                              <span className="text-sm font-semibold text-navy w-8 text-right">
                                {entry.value}
                              </span>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Users className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                  <p>No user data available</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Common administrative tasks</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => navigate('/admin/users?action=create')}
                  className="flex flex-col items-center justify-center p-4 border border-gray-200 rounded-lg hover:border-cyan hover:bg-cyan/5 transition-all cursor-pointer"
                >
                  <UserPlus className="h-6 w-6 text-cyan mb-2" />
                  <span className="text-sm font-medium text-navy">Add User</span>
                </button>

                <button
                  onClick={() => navigate('/admin/teams?action=create')}
                  className="flex flex-col items-center justify-center p-4 border border-gray-200 rounded-lg hover:border-green hover:bg-green/5 transition-all cursor-pointer"
                >
                  <div className="relative">
                    <UsersRound className="h-6 w-6 text-green" />
                    <Plus className="h-3 w-3 text-green absolute -top-1 -right-1 bg-white rounded-full" />
                  </div>
                  <span className="text-sm font-medium text-navy mt-2">Add Team</span>
                </button>

                <button
                  onClick={() => navigate('/admin/clusters?action=create')}
                  className="flex flex-col items-center justify-center p-4 border border-gray-200 rounded-lg hover:border-amber hover:bg-amber/5 transition-all cursor-pointer"
                >
                  <div className="relative">
                    <Building2 className="h-6 w-6 text-amber" />
                    <Plus className="h-3 w-3 text-amber absolute -top-1 -right-1 bg-white rounded-full" />
                  </div>
                  <span className="text-sm font-medium text-navy mt-2">Add Cluster</span>
                </button>

                <button
                  onClick={() => navigate('/admin/settings')}
                  className="flex flex-col items-center justify-center p-4 border border-gray-200 rounded-lg hover:border-navy hover:bg-navy/5 transition-all cursor-pointer"
                >
                  <Settings className="h-6 w-6 text-navy mb-2" />
                  <span className="text-sm font-medium text-navy">Settings</span>
                </button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Navigation Cards */}
      <Card>
        <CardHeader>
          <CardTitle>Admin Sections</CardTitle>
          <CardDescription>Navigate to different admin sections</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {navigationCards.map((card) => {
              const Icon = card.icon
              return (
                <Link
                  key={card.path}
                  to={card.path}
                  className="group"
                >
                  <div className="flex items-start gap-4 p-4 border border-gray-200 rounded-lg hover:border-cyan hover:shadow-md transition-all cursor-pointer">
                    <div className={`p-3 rounded-lg ${card.bgColor} group-hover:scale-110 transition-transform`}>
                      <Icon className={`h-6 w-6 ${card.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-semibold text-navy group-hover:text-cyan transition-colors">
                          {card.title}
                        </h3>
                        {card.count !== undefined && (
                          <Badge variant="secondary" className="ml-2">
                            {card.count}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-600">{card.description}</p>
                    </div>
                    <ArrowRight className="h-5 w-5 text-gray-400 group-hover:text-cyan transition-colors mt-1" />
                  </div>
                </Link>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
