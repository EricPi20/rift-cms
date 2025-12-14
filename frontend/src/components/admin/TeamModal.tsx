import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { mockApi } from '@/api/mockApi'
import type { TeamManagement, TeamCreateInput, TeamUpdateInput, Segment, UserManagement } from '@/types'

interface TeamModalProps {
  isOpen: boolean
  onClose: () => void
  team?: TeamManagement
  onSuccess: () => void
}

// Segment descriptions
const segmentDescriptions: Record<Segment, string> = {
  KEY_ACCOUNTS: 'Focus on large enterprise accounts with significant revenue',
  EMERGING_VERTICALS: 'Focus on growing industries and new market segments',
  GOVERNMENT: 'Focus on government and public sector accounts',
  OMNI: 'Focus on omnichannel and multi-product accounts',
}

// Format segment for display
function formatSegment(segment: Segment): string {
  return segment
    .split('_')
    .map(word => word.charAt(0) + word.slice(1).toLowerCase())
    .join(' ')
}

export function TeamModal({ isOpen, onClose, team, onSuccess }: TeamModalProps) {
  const queryClient = useQueryClient()
  const isEditMode = !!team

  const [formData, setFormData] = useState({
    team_name: '',
    team_lead_id: '',
    segment_focus: '' as Segment | '',
    is_active: true,
  })

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fetch available leads (not assigned to another team)
  const { data: availableLeads } = useQuery({
    queryKey: ['teams', 'available-leads'],
    queryFn: () => mockApi.teams.getAvailableLeads(),
    enabled: isOpen && !isEditMode,
  })

  // Fetch all LEAD users in edit mode (to include current lead)
  const { data: allLeadUsers } = useQuery({
    queryKey: ['users', 'role', 'LEAD'],
    queryFn: () => mockApi.users.getByRole('LEAD'),
    enabled: isOpen && isEditMode,
  })

  // Fetch all teams for uniqueness validation
  const { data: allTeams } = useQuery({
    queryKey: ['teams'],
    queryFn: () => mockApi.teams.getAll(),
    enabled: isOpen,
  })

  // Fetch current team data in edit mode
  const { data: currentTeam } = useQuery({
    queryKey: ['teams', team?.team_id],
    queryFn: () => mockApi.teams.getById(team!.team_id),
    enabled: isOpen && isEditMode && !!team,
  })

  // Initialize form data
  useEffect(() => {
    if (isOpen) {
      if (isEditMode && currentTeam) {
        setFormData({
          team_name: currentTeam.team_name,
          team_lead_id: currentTeam.team_lead_id,
          segment_focus: currentTeam.segment_focus,
          is_active: currentTeam.is_active,
        })
      } else {
        setFormData({
          team_name: '',
          team_lead_id: '',
          segment_focus: '' as Segment | '',
          is_active: true,
        })
      }
      setErrors({})
    }
  }, [isOpen, isEditMode, currentTeam])

  // Get available leads including current lead in edit mode
  const leadsForDropdown = (() => {
    if (isEditMode) {
      // In edit mode, show all LEAD users but mark available ones
      if (!allLeadUsers) return []
      
      // Filter to show available leads (not assigned) plus current lead
      const available = allLeadUsers.filter(l => !l.team_id || l.team_id === currentTeam?.team_id)
      return available
    } else {
      // In create mode, only show available leads
      return availableLeads || []
    }
  })()

  // Create team mutation
  const createMutation = useMutation({
    mutationFn: (input: TeamCreateInput) => mockApi.teams.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams'] })
      onSuccess()
      onClose()
      alert('Team created successfully!')
    },
    onError: (error: Error) => {
      alert(error.message || 'Failed to create team. Please try again.')
    },
  })

  // Update team mutation
  const updateMutation = useMutation({
    mutationFn: ({ teamId, input }: { teamId: string; input: TeamUpdateInput }) =>
      mockApi.teams.update(teamId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams'] })
      onSuccess()
      onClose()
      alert('Team updated successfully!')
    },
    onError: (error: Error) => {
      alert(error.message || 'Failed to update team. Please try again.')
    },
  })

  // Validate form
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    // Team name validation
    if (!formData.team_name.trim()) {
      newErrors.team_name = 'Team name is required'
    } else {
      // Check uniqueness (exclude current team in edit mode)
      const existingTeam = allTeams?.find(
        (t) =>
          t.team_name.toLowerCase() === formData.team_name.toLowerCase().trim() &&
          (!isEditMode || t.team_id !== team?.team_id)
      )
      if (existingTeam) {
        newErrors.team_name = 'Team name already exists'
      }
    }

    // Team lead validation
    if (!formData.team_lead_id) {
      newErrors.team_lead_id = 'Team lead is required'
    }

    // Segment focus validation
    if (!formData.segment_focus) {
      newErrors.segment_focus = 'Segment focus is required'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    // Check for deactivation warning in edit mode
    if (isEditMode && !formData.is_active && currentTeam && currentTeam.member_count > 0) {
      const confirmDeactivate = window.confirm(
        `Warning: This team has ${currentTeam.member_count} member(s). Deactivating will affect all team members. Are you sure you want to deactivate this team?`
      )
      if (!confirmDeactivate) {
        return
      }
    }

    setIsSubmitting(true)

    try {
      if (isEditMode && team) {
        await updateMutation.mutateAsync({
          teamId: team.team_id,
          input: {
            team_name: formData.team_name.trim(),
            team_lead_id: formData.team_lead_id,
            segment_focus: formData.segment_focus as Segment,
            is_active: formData.is_active,
          },
        })
      } else {
        await createMutation.mutateAsync({
          team_name: formData.team_name.trim(),
          team_lead_id: formData.team_lead_id,
          segment_focus: formData.segment_focus as Segment,
        })
      }
    } catch (error) {
      // Error handling is done in mutation onError
      console.error('Error saving team:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
    // Clear error for this field
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev }
        delete newErrors[name]
        return newErrors
      })
    }
  }

  const handleToggleActive = (checked: boolean) => {
    setFormData((prev) => ({
      ...prev,
      is_active: checked,
    }))
  }

  if (!isOpen) return null

  const selectedSegment = formData.segment_focus
    ? segmentDescriptions[formData.segment_focus as Segment]
    : null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-lg w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 sticky top-0 bg-white z-10">
          <h2 className="text-2xl font-semibold text-navy">
            {isEditMode ? 'Edit Team' : 'Create New Team'}
          </h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Team Name */}
          <div>
            <label
              htmlFor="team_name"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Team Name <span className="text-red-500">*</span>
            </label>
            <Input
              id="team_name"
              name="team_name"
              value={formData.team_name}
              onChange={handleChange}
              placeholder="Enter team name"
              className={errors.team_name ? 'border-red-500' : ''}
            />
            {errors.team_name && (
              <p className="text-sm text-red-500 mt-1">{errors.team_name}</p>
            )}
          </div>

          {/* Team Lead */}
          <div>
            <label
              htmlFor="team_lead_id"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Team Lead <span className="text-red-500">*</span>
            </label>
            <select
              id="team_lead_id"
              name="team_lead_id"
              value={formData.team_lead_id}
              onChange={handleChange}
              className={`flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan focus-visible:ring-offset-2 ${
                errors.team_lead_id ? 'border-red-500' : ''
              }`}
            >
              <option value="">
                {leadsForDropdown.length === 0
                  ? 'No available leads'
                  : 'Select a team lead'}
              </option>
              {leadsForDropdown.map((lead) => (
                <option key={lead.user_id} value={lead.user_id}>
                  {lead.full_name} ({lead.email})
                </option>
              ))}
            </select>
            {errors.team_lead_id && (
              <p className="text-sm text-red-500 mt-1">{errors.team_lead_id}</p>
            )}
            {leadsForDropdown.length === 0 && (
              <p className="text-sm text-amber-600 mt-1">
                No available leads. All LEAD users are already assigned to teams.
              </p>
            )}
          </div>

          {/* Segment Focus */}
          <div>
            <label
              htmlFor="segment_focus"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Segment Focus <span className="text-red-500">*</span>
            </label>
            <select
              id="segment_focus"
              name="segment_focus"
              value={formData.segment_focus}
              onChange={handleChange}
              className={`flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan focus-visible:ring-offset-2 ${
                errors.segment_focus ? 'border-red-500' : ''
              }`}
            >
              <option value="">Select segment focus</option>
              {(['KEY_ACCOUNTS', 'EMERGING_VERTICALS', 'GOVERNMENT', 'OMNI'] as Segment[]).map(
                (segment) => (
                  <option key={segment} value={segment}>
                    {formatSegment(segment)}
                  </option>
                )
              )}
            </select>
            {errors.segment_focus && (
              <p className="text-sm text-red-500 mt-1">{errors.segment_focus}</p>
            )}
            {selectedSegment && (
              <div className="bg-cyan/10 border border-cyan/20 rounded-md p-3 mt-2">
                <p className="text-sm text-gray-700">{selectedSegment}</p>
              </div>
            )}
          </div>

          {/* Status Toggle (Edit Mode Only) */}
          {isEditMode && (
            <div>
              <label className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">Status</span>
                <div className="flex items-center gap-2">
                  <span className={`text-sm ${formData.is_active ? 'text-green-600' : 'text-gray-500'}`}>
                    {formData.is_active ? 'Active' : 'Inactive'}
                  </span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.is_active}
                      onChange={(e) => handleToggleActive(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-cyan rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
                  </label>
                </div>
              </label>
              {!formData.is_active && currentTeam && currentTeam.member_count > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-md p-3 mt-2">
                  <p className="text-sm text-amber-800">
                    <strong>Warning:</strong> This team has {currentTeam.member_count} member(s).
                    Deactivating will affect all team members.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-yellow text-navy hover:bg-yellow/90"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? isEditMode
                  ? 'Updating...'
                  : 'Creating...'
                : isEditMode
                ? 'Update Team'
                : 'Create Team'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

