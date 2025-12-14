import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { X, UserPlus, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar } from '@/components/ui/avatar'
import { mockApi } from '@/api/mockApi'
import type { TeamManagement, UserManagement } from '@/types'

interface TeamMembersModalProps {
  isOpen: boolean
  onClose: () => void
  team: TeamManagement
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

export function TeamMembersModal({ isOpen, onClose, team }: TeamMembersModalProps) {
  const queryClient = useQueryClient()
  const [selectedAnalystId, setSelectedAnalystId] = useState<string>('')
  const [isChangeLeadOpen, setIsChangeLeadOpen] = useState(false)

  // Fetch team members
  const { data: members, isLoading: isLoadingMembers } = useQuery({
    queryKey: ['teams', team.team_id, 'members'],
    queryFn: () => mockApi.teams.getMembers(team.team_id),
    enabled: isOpen,
  })

  // Fetch unassigned analysts
  const { data: allAnalysts } = useQuery({
    queryKey: ['users', 'analysts'],
    queryFn: () => mockApi.users.getByRole('ANALYST'),
    enabled: isOpen,
  })

  // Filter unassigned analysts (those without teamId)
  const unassignedAnalysts = allAnalysts?.filter((analyst) => !analyst.team_id) || []

  // Fetch available leads for changing team lead
  const { data: availableLeads } = useQuery({
    queryKey: ['teams', 'available-leads'],
    queryFn: () => mockApi.teams.getAvailableLeads(),
    enabled: isOpen && isChangeLeadOpen,
  })

  // Get current lead info
  const currentLead = members?.find((member) => member.role === 'LEAD')
  const teamMembers = members?.filter((member) => member.role === 'ANALYST') || []

  // Add member mutation
  const addMemberMutation = useMutation({
    mutationFn: (userId: string) => mockApi.teams.addMember(team.team_id, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams', team.team_id, 'members'] })
      queryClient.invalidateQueries({ queryKey: ['teams'] })
      queryClient.invalidateQueries({ queryKey: ['users'] })
      setSelectedAnalystId('')
      alert('Member added successfully!')
    },
    onError: (error: Error) => {
      alert(error.message || 'Failed to add member. Please try again.')
    },
  })

  // Remove member mutation
  const removeMemberMutation = useMutation({
    mutationFn: (userId: string) => mockApi.teams.removeMember(team.team_id, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams', team.team_id, 'members'] })
      queryClient.invalidateQueries({ queryKey: ['teams'] })
      queryClient.invalidateQueries({ queryKey: ['users'] })
      alert('Member removed successfully!')
    },
    onError: (error: Error) => {
      alert(error.message || 'Failed to remove member. Please try again.')
    },
  })

  // Update team lead mutation
  const updateLeadMutation = useMutation({
    mutationFn: (leadId: string) =>
      mockApi.teams.update(team.team_id, { team_lead_id: leadId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams', team.team_id, 'members'] })
      queryClient.invalidateQueries({ queryKey: ['teams'] })
      queryClient.invalidateQueries({ queryKey: ['users'] })
      setIsChangeLeadOpen(false)
      alert('Team lead updated successfully!')
    },
    onError: (error: Error) => {
      alert(error.message || 'Failed to update team lead. Please try again.')
    },
  })

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setSelectedAnalystId('')
      setIsChangeLeadOpen(false)
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleAddMember = () => {
    if (!selectedAnalystId) {
      alert('Please select an analyst to add')
      return
    }
    addMemberMutation.mutate(selectedAnalystId)
  }

  const handleRemoveMember = (userId: string, userName: string) => {
    if (window.confirm(`Are you sure you want to remove ${userName} from this team?`)) {
      removeMemberMutation.mutate(userId)
    }
  }


  const memberCount = teamMembers.length + (currentLead ? 1 : 0)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-lg w-full max-w-3xl mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-2xl font-semibold text-navy">{team.team_name}</h2>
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
          {/* Team Lead Section */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold text-navy">Team Lead</CardTitle>
                <div className="relative">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsChangeLeadOpen(!isChangeLeadOpen)}
                    className="flex items-center gap-2"
                  >
                    Change Lead
                    <ChevronDown className={`h-4 w-4 transition-transform ${isChangeLeadOpen ? 'rotate-180' : ''}`} />
                  </Button>

                  {/* Change Lead Dropdown */}
                  {isChangeLeadOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setIsChangeLeadOpen(false)}
                      />
                      <div className="absolute right-0 top-full mt-2 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-60 overflow-y-auto">
                        {availableLeads && availableLeads.length > 0 ? (
                          <>
                            {availableLeads.map((lead) => (
                              <button
                                key={lead.user_id}
                                className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 first:rounded-t-lg last:rounded-b-lg flex items-center gap-3"
                                onClick={() => {
                                  setIsChangeLeadOpen(false)
                                  if (window.confirm(`Are you sure you want to change the team lead to ${lead.full_name}?`)) {
                                    updateLeadMutation.mutate(lead.user_id)
                                  }
                                }}
                              >
                                <Avatar name={lead.full_name} className="h-8 w-8" />
                                <div>
                                  <div className="font-medium text-gray-900">{lead.full_name}</div>
                                  <div className="text-xs text-gray-500">{lead.email}</div>
                                </div>
                              </button>
                            ))}
                          </>
                        ) : (
                          <div className="px-4 py-3 text-sm text-gray-500 text-center">
                            No available leads
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {isLoadingMembers ? (
                <div className="text-center py-4 text-gray-600">Loading...</div>
              ) : currentLead ? (
                <div className="flex items-center gap-3">
                  <Avatar name={currentLead.full_name} />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-navy">{currentLead.full_name}</span>
                      <Badge className="bg-navy text-white">LEAD</Badge>
                    </div>
                    <p className="text-sm text-gray-600">{currentLead.email}</p>
                  </div>
                </div>
              ) : (
                <div className="text-sm text-gray-500">No team lead assigned</div>
              )}
            </CardContent>
          </Card>

          {/* Members List */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-navy">Team Members</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingMembers ? (
                <div className="text-center py-4 text-gray-600">Loading members...</div>
              ) : teamMembers.length > 0 ? (
                <div className="space-y-3">
                  {teamMembers.map((member) => (
                    <div
                      key={member.user_id}
                      className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50"
                    >
                      <div className="flex items-center gap-3 flex-1">
                        <Avatar name={member.full_name} />
                        <div className="flex-1">
                          <div className="font-medium text-navy">{member.full_name}</div>
                          <div className="text-sm text-gray-600">{member.email}</div>
                          <div className="text-xs text-gray-500 mt-1">
                            Joined: {formatDate(member.created_at)}
                          </div>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemoveMember(member.user_id, member.full_name)}
                        className="h-8 w-8 text-red hover:text-red hover:bg-red/10"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4 text-gray-500">
                  No members in this team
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
                    value={selectedAnalystId}
                    onChange={(e) => setSelectedAnalystId(e.target.value)}
                    className="w-full h-10 px-3 rounded-md border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan focus:border-transparent"
                    disabled={unassignedAnalysts.length === 0}
                  >
                    <option value="">
                      {unassignedAnalysts.length === 0
                        ? 'No available analysts'
                        : 'Select an analyst'}
                    </option>
                    {unassignedAnalysts.map((analyst) => (
                      <option key={analyst.user_id} value={analyst.user_id}>
                        {analyst.full_name} ({analyst.email})
                      </option>
                    ))}
                  </select>
                </div>
                <Button
                  onClick={handleAddMember}
                  disabled={!selectedAnalystId || addMemberMutation.isPending}
                  className="bg-yellow text-navy hover:bg-yellow/90"
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Add
                </Button>
              </div>
              {unassignedAnalysts.length === 0 && (
                <p className="text-sm text-gray-500 mt-2">
                  No available analysts to add. All analysts are already assigned to teams.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

