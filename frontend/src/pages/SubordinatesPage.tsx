import { useState, useMemo, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar } from '@/components/ui/avatar'
import { mockApi } from '@/api/mockApi'
import { useAuthStore } from '@/store/authStore'
import { Users, Mail, Building2, UserCheck } from 'lucide-react'
import type { UserManagement } from '@/types'

type TabValue = 'leads' | 'analysts' | 'industry_heads' | 'account_managers'

interface Tab {
  value: TabValue
  label: string
}

/**
 * Format role for display
 */
function formatRole(role: string): string {
  const roleLabels: Record<string, string> = {
    LEAD: 'Collection Lead',
    ANALYST: 'Collection Analyst',
    INDUSTRY_HEAD: 'Industry Head',
    ACCOUNT_MANAGER: 'Account Manager',
  }
  return roleLabels[role] || role
}

/**
 * Format date for display
 */
function formatDate(dateString?: string): string {
  if (!dateString) return 'Never'
  try {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return 'Invalid date'
  }
}

export default function SubordinatesPage() {
  const currentUser = useAuthStore((state) => state.currentUser)
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<TabValue>('leads')

  // Determine which tabs to show based on user role
  const tabs: Tab[] = useMemo(() => {
    if (currentUser?.role === 'COLLECTION_CLUSTER_HEAD') {
      return [
        { value: 'leads', label: 'Collection Leads' },
        { value: 'analysts', label: 'Collection Analysts' },
      ]
    } else if (currentUser?.role === 'SALES_CLUSTER_HEAD') {
      return [
        { value: 'industry_heads', label: 'Industry Heads' },
        { value: 'account_managers', label: 'Account Managers' },
      ]
    } else if (currentUser?.role === 'MANAGEMENT') {
      // Management can see all
      return [
        { value: 'leads', label: 'Collection Leads' },
        { value: 'analysts', label: 'Collection Analysts' },
        { value: 'industry_heads', label: 'Industry Heads' },
        { value: 'account_managers', label: 'Account Managers' },
      ]
    }
    return []
  }, [currentUser?.role])

  // Set default tab based on role
  useEffect(() => {
    if (tabs.length > 0 && !tabs.find(t => t.value === activeTab)) {
      setActiveTab(tabs[0].value)
    }
  }, [tabs, activeTab])

  // Get cluster ID from current user
  const clusterId = currentUser?.clusterId ? String(currentUser.clusterId) : null

  // For MANAGEMENT, get all users; for others, get users by cluster
  const { data: clusterUsers, isLoading } = useQuery({
    queryKey: ['subordinates', currentUser?.role, clusterId],
    queryFn: async () => {
      // MANAGEMENT can see all users
      if (currentUser?.role === 'MANAGEMENT') {
        const result = await mockApi.users.getAll({})
        return result.items || []
      }
      // Others get users by cluster
      if (!clusterId) return []
      return mockApi.users.getByCluster(clusterId)
    },
    enabled: !!currentUser && (currentUser.role === 'MANAGEMENT' || !!clusterId),
  })

  // Filter users based on active tab
  const displayedUsers = useMemo(() => {
    if (!clusterUsers) return []

    switch (activeTab) {
      case 'leads':
        return clusterUsers.filter((u) => u.role === 'LEAD')
      case 'analysts':
        return clusterUsers.filter((u) => u.role === 'ANALYST')
      case 'industry_heads':
        return clusterUsers.filter((u) => u.role === 'INDUSTRY_HEAD')
      case 'account_managers':
        return clusterUsers.filter((u) => u.role === 'ACCOUNT_MANAGER')
      default:
        return []
    }
  }, [clusterUsers, activeTab])

  // Debug logging
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('SubordinatesPage Debug:', {
        currentUser: currentUser?.role,
        clusterId,
        clusterUsersCount: clusterUsers?.length,
        activeTab,
        displayedUsersCount: displayedUsers.length,
        allClusterUsers: clusterUsers,
        filteredUsers: displayedUsers,
      })
    }
  }, [currentUser, clusterId, clusterUsers, activeTab, displayedUsers])

  if (!currentUser) {
    return (
      <div className="bg-gray-50 p-6 min-h-full">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <p className="text-gray-600">Please log in to view subordinates</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-gray-50 p-6 min-h-full">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-navy mb-2">Subordinates</h1>
          <p className="text-gray-600">Manage and view your subordinates</p>
        </div>

        {/* Tabs */}
        <Card>
          <div className="border-b-2 border-gray-200 bg-gray-50">
            <div className="flex items-center gap-1 px-6 overflow-x-auto min-h-[60px]">
              {tabs.map((tab) => {
                const isActive = activeTab === tab.value
                return (
                  <button
                    key={tab.value}
                    onClick={() => setActiveTab(tab.value)}
                    className={`
                      flex items-center gap-2 px-5 py-4 border-b-2 transition-all whitespace-nowrap text-sm font-medium
                      ${isActive
                        ? 'border-cyan text-cyan font-bold bg-white shadow-sm'
                        : 'border-transparent text-gray-700 hover:text-cyan hover:border-gray-300 hover:bg-white'
                      }
                    `}
                  >
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
          <CardContent className="pt-6">
            {isLoading ? (
              <div className="text-center py-12 text-gray-500">
                <p>Loading subordinates...</p>
              </div>
            ) : displayedUsers.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Users className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                <p className="text-lg font-medium mb-2">No {tabs.find(t => t.value === activeTab)?.label.toLowerCase()} found</p>
                <p className="text-sm text-gray-400">
                  {currentUser?.role === 'MANAGEMENT'
                    ? `No ${tabs.find(t => t.value === activeTab)?.label.toLowerCase()} in the system`
                    : clusterId
                    ? `No ${tabs.find(t => t.value === activeTab)?.label.toLowerCase()} in your cluster`
                    : 'Unable to load cluster information'}
                </p>
                {/* Debug info */}
                {process.env.NODE_ENV === 'development' && (
                  <div className="mt-4 text-xs text-gray-400 bg-gray-100 p-4 rounded text-left max-w-md mx-auto">
                    <p><strong>Debug Info:</strong></p>
                    <p>Role: {currentUser?.role}</p>
                    <p>Cluster ID: {clusterId || 'None'}</p>
                    <p>Total cluster users: {clusterUsers?.length || 0}</p>
                    <p>Active tab: {activeTab}</p>
                    <p>Filtered users: {displayedUsers.length}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {displayedUsers.map((user) => (
                  <Card 
                    key={user.user_id} 
                    className="hover:shadow-md transition-shadow cursor-pointer"
                    onClick={() => {
                      // Navigate to worklist filtered by analyst if it's an analyst
                      if (user.role === 'ANALYST') {
                        // Convert user_id (string) to number for the filter
                        const analystId = parseInt(user.user_id, 10)
                        if (!isNaN(analystId)) {
                          navigate(`/worklist?analyst=${analystId}`)
                        } else {
                          navigate('/worklist')
                        }
                      } 
                      // Navigate to worklist filtered by team if it's a lead
                      else if (user.role === 'LEAD') {
                        // Use the team_id from the user object if available
                        // Convert team_id (string) to number for the filter
                        if (user.team_id) {
                          const teamId = parseInt(user.team_id, 10)
                          if (!isNaN(teamId)) {
                            navigate(`/worklist?team=${teamId}`)
                          } else {
                            navigate('/worklist')
                          }
                        } else {
                          // If no team_id, just navigate to worklist (will show based on visibility)
                          navigate('/worklist')
                        }
                      }
                    }}
                  >
                    <CardContent className="pt-6">
                      <div className="flex items-start gap-4">
                        <Avatar name={user.full_name} className="h-12 w-12" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-semibold text-navy text-lg truncate">
                              {user.full_name}
                            </h3>
                            {user.is_active ? (
                              <Badge className="bg-green text-white text-xs">
                                <UserCheck className="h-3 w-3 mr-1" />
                                Active
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-xs">
                                Inactive
                              </Badge>
                            )}
                          </div>
                          <div className="space-y-2 text-sm">
                            <div className="flex items-center gap-2 text-gray-600">
                              <Badge className="bg-navy text-white text-xs">
                                {formatRole(user.role)}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-2 text-gray-600">
                              <Mail className="h-4 w-4 text-gray-400" />
                              <span className="truncate">{user.email}</span>
                            </div>
                            {user.team_id && (
                              <div className="flex items-center gap-2 text-gray-600">
                                <Building2 className="h-4 w-4 text-gray-400" />
                                <span>Team {user.team_id}</span>
                              </div>
                            )}
                            <div className="text-xs text-gray-500 pt-2 border-t border-gray-200">
                              Last login: {formatDate(user.last_login_at)}
                            </div>
                            {(user.role === 'ANALYST' || user.role === 'LEAD') && (
                              <div className="text-xs text-cyan pt-2">
                                Click to view accounts
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
