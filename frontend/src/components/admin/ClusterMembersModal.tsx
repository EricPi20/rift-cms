import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { X, UserPlus, ChevronDown, ChevronRight, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar } from '@/components/ui/avatar'
import { mockApi } from '@/api/mockApi'
import type { ClusterManagement, ClusterMember, UserManagement, UserRole } from '@/types'

/**
 * Format role for display
 */
function formatRole(role: UserRole): string {
  const roleLabels: Record<UserRole, string> = {
    ADMIN: 'Admin',
    MANAGEMENT: 'Management',
    SALES_CLUSTER_HEAD: 'Sales Cluster Head',
    COLLECTION_CLUSTER_HEAD: 'Collection Cluster Head',
    COLLECTION_STRATEGY: 'Collection Strategy',
    COLLECTION_STRATEGIST: 'Collection Strategist',
    INDUSTRY_HEAD: 'Industry Head',
    LEAD: 'Collection Lead',
    ACCOUNT_MANAGER: 'Account Manager',
    ANALYST: 'Collection Analyst',
    BILLING_ANALYST: 'Billing Analyst',
  }
  return roleLabels[role] || role
}

interface ClusterMembersModalProps {
  isOpen: boolean
  onClose: () => void
  cluster: ClusterManagement
}

/**
 * Format date for display
 */
function formatDate(dateString?: string): string {
  if (!dateString) return 'N/A'
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function ClusterMembersModal({ isOpen, onClose, cluster }: ClusterMembersModalProps) {
  const queryClient = useQueryClient()
  const [selectedUserId, setSelectedUserId] = useState<string>('')
  const [isChangeHeadOpen, setIsChangeHeadOpen] = useState(false)
  const [expandedMemberId, setExpandedMemberId] = useState<string | null>(null)

  // Fetch cluster members
  const { data: members, isLoading: isLoadingMembers } = useQuery({
    queryKey: ['clusters', cluster.cluster_id, 'members'],
    queryFn: () => mockApi.clusters.getMembers(cluster.cluster_id),
    enabled: isOpen,
  })

  // Fetch cluster head info
  const { data: clusterHead } = useQuery({
    queryKey: ['users', cluster.cluster_head_id],
    queryFn: () => mockApi.users.getById(cluster.cluster_head_id),
    enabled: isOpen && !!cluster.cluster_head_id,
  })

  // Fetch available members to add
  const { data: availableMembers } = useQuery({
    queryKey: ['clusters', 'available-members', cluster.cluster_type],
    queryFn: () => mockApi.clusters.getAvailableMembers(cluster.cluster_type),
    enabled: isOpen,
  })

  // Fetch available heads for changing cluster head
  const { data: availableHeads } = useQuery({
    queryKey: ['clusters', 'available-heads', cluster.cluster_type],
    queryFn: () => mockApi.clusters.getAvailableHeads(cluster.cluster_type),
    enabled: isOpen && isChangeHeadOpen,
  })

  // Fetch subordinates for expanded member
  const { data: subordinates } = useQuery({
    queryKey: ['clusters', 'subordinates', expandedMemberId],
    queryFn: async () => {
      if (!expandedMemberId) return []
      
      const member = members?.find(m => m.user_id === expandedMemberId)
      if (!member) return []

      if (member.role === 'INDUSTRY_HEAD') {
        // Get Account Managers in the same cluster
        const allUsers = await mockApi.users.getByCluster(cluster.cluster_id)
        return allUsers.filter(u => u.role === 'ACCOUNT_MANAGER')
      } else if (member.role === 'LEAD') {
        // Get team members (analysts) from the Lead's team
        // First get the Lead user to find their team_id
        const leadUser = await mockApi.users.getById(expandedMemberId)
        if (!leadUser?.team_id) return []
        
        const teamMembers = await mockApi.teams.getMembers(leadUser.team_id)
        // Filter to only analysts (exclude the lead)
        return teamMembers.filter(m => m.role === 'ANALYST')
      }
      return []
    },
    enabled: isOpen && !!expandedMemberId,
  })

  // Add member mutation
  const addMemberMutation = useMutation({
    mutationFn: (userId: string) => mockApi.clusters.addMember(cluster.cluster_id, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clusters', cluster.cluster_id, 'members'] })
      queryClient.invalidateQueries({ queryKey: ['clusters'] })
      queryClient.invalidateQueries({ queryKey: ['users'] })
      setSelectedUserId('')
      alert('Member added successfully!')
    },
    onError: (error: Error) => {
      alert(error.message || 'Failed to add member. Please try again.')
    },
  })

  // Remove member mutation
  const removeMemberMutation = useMutation({
    mutationFn: (userId: string) => mockApi.clusters.removeMember(cluster.cluster_id, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clusters', cluster.cluster_id, 'members'] })
      queryClient.invalidateQueries({ queryKey: ['clusters'] })
      queryClient.invalidateQueries({ queryKey: ['users'] })
      if (expandedMemberId) {
        setExpandedMemberId(null)
      }
      alert('Member removed successfully!')
    },
    onError: (error: Error) => {
      alert(error.message || 'Failed to remove member. Please try again.')
    },
  })

  // Update cluster head mutation
  const updateHeadMutation = useMutation({
    mutationFn: (headId: string) =>
      mockApi.clusters.update(cluster.cluster_id, { cluster_head_id: headId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clusters', cluster.cluster_id, 'members'] })
      queryClient.invalidateQueries({ queryKey: ['clusters'] })
      queryClient.invalidateQueries({ queryKey: ['users'] })
      setIsChangeHeadOpen(false)
      alert('Cluster head updated successfully!')
    },
    onError: (error: Error) => {
      alert(error.message || 'Failed to update cluster head. Please try again.')
    },
  })

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setSelectedUserId('')
      setIsChangeHeadOpen(false)
      setExpandedMemberId(null)
    }
  }, [isOpen])

  // #region agent log
  if (!isOpen) {
    fetch('http://127.0.0.1:7242/ingest/7db04c9e-6359-404b-a9b0-69440812acb3',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ClusterMembersModal.tsx:169',message:'ClusterMembersModal early return - isOpen is false',data:{isOpen,clusterId:cluster.cluster_id},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'E'})}).catch(()=>{});
    return null;
  }
  fetch('http://127.0.0.1:7242/ingest/7db04c9e-6359-404b-a9b0-69440812acb3',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ClusterMembersModal.tsx:172',message:'ClusterMembersModal rendering',data:{isOpen,clusterId:cluster.cluster_id,clusterName:cluster.cluster_name},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'E'})}).catch(()=>{});
  // #endregion

  const handleAddMember = () => {
    if (!selectedUserId) {
      alert('Please select a user to add')
      return
    }
    if (window.confirm('Are you sure you want to add this member to the cluster?')) {
      addMemberMutation.mutate(selectedUserId)
    }
  }

  const handleRemoveMember = (userId: string, userName: string) => {
    if (window.confirm(`Are you sure you want to remove ${userName} from this cluster?`)) {
      removeMemberMutation.mutate(userId)
    }
  }

  const handleChangeHead = (headId: string, headName: string) => {
    if (window.confirm(`Are you sure you want to change the cluster head to ${headName}?`)) {
      updateHeadMutation.mutate(headId)
    }
  }

  const handleToggleMemberExpansion = (memberId: string) => {
    setExpandedMemberId(expandedMemberId === memberId ? null : memberId)
  }

  const memberCount = members?.length || 0
  const membersTitle = cluster.cluster_type === 'SALES' ? 'Industry Heads' : 'Collection Leads'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-lg w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 sticky top-0 bg-white z-10">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-semibold text-navy">{cluster.cluster_name}</h2>
              <Badge className={cluster.cluster_type === 'SALES' ? 'bg-cyan text-white' : 'bg-green text-white'}>
                {cluster.cluster_type}
              </Badge>
            </div>
            <p className="text-sm text-gray-600 mt-1">{memberCount} member{memberCount !== 1 ? 's' : ''}</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Cluster Head Section */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold text-navy">Cluster Head</CardTitle>
                <div className="relative">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsChangeHeadOpen(!isChangeHeadOpen)}
                    className="flex items-center gap-2"
                  >
                    Change Head
                    <ChevronDown className={`h-4 w-4 transition-transform ${isChangeHeadOpen ? 'rotate-180' : ''}`} />
                  </Button>

                  {/* Change Head Dropdown */}
                  {isChangeHeadOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setIsChangeHeadOpen(false)}
                      />
                      <div className="absolute right-0 top-full mt-2 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-60 overflow-y-auto">
                        {availableHeads && availableHeads.length > 0 ? (
                          <>
                            {availableHeads.map((head) => (
                              <button
                                key={head.user_id}
                                className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 first:rounded-t-lg last:rounded-b-lg flex items-center gap-3"
                                onClick={() => {
                                  setIsChangeHeadOpen(false)
                                  handleChangeHead(head.user_id, head.full_name)
                                }}
                              >
                                <Avatar name={head.full_name} className="h-8 w-8" />
                                <div>
                                  <div className="font-medium text-gray-900">{head.full_name}</div>
                                  <div className="text-xs text-gray-500">{head.email}</div>
                                </div>
                              </button>
                            ))}
                          </>
                        ) : (
                          <div className="px-4 py-3 text-sm text-gray-500 text-center">
                            No available cluster heads
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {clusterHead ? (
                <div className="flex items-center gap-3">
                  <Avatar name={clusterHead.full_name} />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-navy">{clusterHead.full_name}</span>
                      <Badge className="bg-navy text-white">
                        {formatRole(clusterHead.role)}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600">{clusterHead.email}</p>
                  </div>
                </div>
              ) : (
                <div className="text-sm text-gray-500">Loading cluster head...</div>
              )}
            </CardContent>
          </Card>

          {/* Members Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-navy">{membersTitle}</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingMembers ? (
                <div className="text-center py-4 text-gray-600">Loading members...</div>
              ) : members && members.length > 0 ? (
                <div className="space-y-3">
                  {members.map((member) => {
                    const isExpanded = expandedMemberId === member.user_id
                    const memberSubordinates = isExpanded ? subordinates : []
                    
                    return (
                      <div key={member.user_id}>
                        <div
                          className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                          onClick={() => handleToggleMemberExpansion(member.user_id)}
                        >
                          <div className="flex items-center gap-3 flex-1">
                            <Avatar name={member.user_name} />
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-navy">{member.user_name}</span>
                                <Badge className="bg-navy text-white">
                                  {formatRole(member.role)}
                                </Badge>
                              </div>
                              <div className="text-xs text-gray-500 mt-1">
                                Assigned: {formatDate(member.assigned_date)}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {member.role === 'INDUSTRY_HEAD' && (
                                <span className="text-xs text-gray-500 flex items-center gap-1">
                                  <Users className="h-3 w-3" />
                                  {memberSubordinates?.length || 0} Account Managers
                                </span>
                              )}
                              {member.role === 'LEAD' && (
                                <span className="text-xs text-gray-500 flex items-center gap-1">
                                  <Users className="h-3 w-3" />
                                  {memberSubordinates?.length || 0} Analysts
                                </span>
                              )}
                              {isExpanded ? (
                                <ChevronDown className="h-4 w-4 text-gray-400" />
                              ) : (
                                <ChevronRight className="h-4 w-4 text-gray-400" />
                              )}
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleRemoveMember(member.user_id, member.user_name)
                            }}
                            className="h-8 w-8 text-red hover:text-red hover:bg-red/10"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>

                        {/* Subordinates Section */}
                        {isExpanded && memberSubordinates && memberSubordinates.length > 0 && (
                          <div className="ml-12 mt-2 space-y-2 border-l-2 border-gray-200 pl-4">
                            {member.role === 'INDUSTRY_HEAD' && (
                              <div className="text-xs font-medium text-gray-700 mb-2">Account Managers:</div>
                            )}
                            {member.role === 'LEAD' && (
                              <div className="text-xs font-medium text-gray-700 mb-2">Team Analysts:</div>
                            )}
                            {memberSubordinates.map((sub) => (
                              <div
                                key={sub.user_id}
                                className="flex items-center gap-3 p-2 bg-gray-50 rounded border border-gray-100"
                              >
                                <Avatar name={sub.full_name} className="h-8 w-8" />
                                <div className="flex-1">
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm font-medium text-gray-900">{sub.full_name}</span>
                                    <Badge className="bg-gray-600 text-white text-xs">
                                      {formatRole(sub.role)}
                                    </Badge>
                                  </div>
                                  {sub.email && (
                                    <div className="text-xs text-gray-600">{sub.email}</div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        {isExpanded && memberSubordinates && memberSubordinates.length === 0 && (
                          <div className="ml-12 mt-2 text-sm text-gray-500 pl-4">
                            {member.role === 'INDUSTRY_HEAD' && 'No Account Managers assigned'}
                            {member.role === 'LEAD' && 'No Analysts in team'}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="text-center py-4 text-gray-500">
                  No members in this cluster
                </div>
              )}
            </CardContent>
          </Card>

          {/* Add Member Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-navy">Add Member</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-3">
                <div className="flex-1">
                  <select
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    className="w-full h-10 px-3 rounded-md border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan focus:border-transparent"
                    disabled={!availableMembers || availableMembers.length === 0}
                  >
                    <option value="">
                      {!availableMembers || availableMembers.length === 0
                        ? `No available ${cluster.cluster_type === 'SALES' ? 'Industry Heads' : 'Collection Leads'}`
                        : `Select a ${cluster.cluster_type === 'SALES' ? 'Industry Head' : 'Collection Lead'}`}
                    </option>
                    {availableMembers?.map((user) => (
                      <option key={user.user_id} value={user.user_id}>
                        {user.full_name} ({user.email})
                      </option>
                    ))}
                  </select>
                </div>
                <Button
                  onClick={handleAddMember}
                  disabled={!selectedUserId || addMemberMutation.isPending}
                  className="bg-yellow text-navy hover:bg-yellow/90"
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Add
                </Button>
              </div>
              {(!availableMembers || availableMembers.length === 0) && (
                <p className="text-sm text-gray-500 mt-2">
                  No available {cluster.cluster_type === 'SALES' ? 'Industry Heads' : 'Collection Leads'} to add. All {cluster.cluster_type === 'SALES' ? 'Industry Heads' : 'Collection Leads'} are already assigned to clusters.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

