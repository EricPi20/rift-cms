import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/store/authStore'
import { mockApi } from '@/api/mockApi'
import type { User } from '@/types'
import { X, Search, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Avatar } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'
import { useToast } from '@/hooks/useToast'

interface AssignAccountManagersModalProps {
  isOpen: boolean
  onClose: () => void
  analystId: string
  analystName: string
  month: string
}

export function AssignAccountManagersModal({
  isOpen,
  onClose,
  analystId,
  analystName,
  month,
}: AssignAccountManagersModalProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedAMs, setSelectedAMs] = useState<Set<string>>(new Set())
  const [industryHeadFilter, setIndustryHeadFilter] = useState<string>('')
  const { currentUser } = useAuthStore()
  const queryClient = useQueryClient()
  const { showToast } = useToast()

  const userId = currentUser ? String(currentUser.id) : ''
  
  // Helper to show toast notifications
  const notify = (message: string, type: 'success' | 'error' = 'success') => {
    showToast(message, type)
  }

  // Fetch current assignments for this analyst
  const { data: currentAssignments = [] } = useQuery({
    queryKey: ['analystAssignments', analystId, month],
    queryFn: () => mockApi.analystAssignments.getAccountManagersByAnalyst(analystId, month),
    enabled: isOpen,
  })

  // Get Account Managers from mock users
  // In a real app, this would come from an API
  const { data: accountManagers = [] } = useQuery({
    queryKey: ['accountManagers'],
    queryFn: async () => {
      // Import users from mock data
      const { users } = await import('@/api/mock/users')
      return users.filter((u) => u.role === 'ACCOUNT_MANAGER' && u.isActive)
    },
    enabled: isOpen,
  })

  // Filter out already assigned AMs
  const assignedAMIds = new Set(currentAssignments.map((a) => a.account_manager_id))
  const availableAMs = accountManagers.filter(
    (am) => !assignedAMIds.has(String(am.id)) && am.role === 'ACCOUNT_MANAGER'
  )

  // Filter by search and industry head
  const filteredAMs = availableAMs.filter((am) => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      if (!am.name.toLowerCase().includes(query) && !am.email.toLowerCase().includes(query)) {
        return false
      }
    }
    // TODO: Filter by industry head if needed
    return true
  })

  // Bulk assign mutation
  const bulkAssignMutation = useMutation({
    mutationFn: (amIds: string[]) =>
      mockApi.analystAssignments.bulkAssign(analystId, amIds, month, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['analystAssignments'] })
      notify(`Assigned ${selectedAMs.size} Account Manager(s) to ${analystName}`, 'success')
      onClose()
    },
    onError: (error: Error) => {
      showToast(error.message || 'Failed to assign Account Managers', 'error')
    },
  })

  const toggleAM = (amId: string) => {
    const newSet = new Set(selectedAMs)
    if (newSet.has(amId)) {
      newSet.delete(amId)
    } else {
      newSet.add(amId)
    }
    setSelectedAMs(newSet)
  }

  const handleSubmit = () => {
    if (selectedAMs.size === 0) {
      notify('Please select at least one Account Manager', 'error')
      return
    }
    bulkAssignMutation.mutate(Array.from(selectedAMs))
  }

  const handleRemove = async (assignmentId: string) => {
    try {
      await mockApi.analystAssignments.remove(assignmentId)
      queryClient.invalidateQueries({ queryKey: ['analystAssignments', analystId, month] })
      toast({
        title: 'Removed',
        description: 'Account Manager assignment removed',
      })
    } catch (error) {
      notify('Failed to remove assignment', 'error')
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col z-50">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Assign Account Managers</h2>
            <p className="text-sm text-gray-500 mt-1">
              Analyst: <span className="font-medium">{analystName}</span>
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {/* Currently Assigned */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">
              Currently Assigned ({currentAssignments.length})
            </h3>
            {currentAssignments.length === 0 ? (
              <div className="text-sm text-gray-500 py-4">No Account Managers assigned</div>
            ) : (
              <div className="space-y-2">
                {currentAssignments.map((assignment) => (
                  <div
                    key={assignment.assignment_id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar 
                        className="h-8 w-8"
                        name={assignment.account_manager_name}
                      />
                      <div>
                        <div className="font-medium text-sm">{assignment.account_manager_name}</div>
                        <div className="text-xs text-gray-500">Account Manager</div>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemove(assignment.assignment_id)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Available Account Managers */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-900">
                Available Account Managers ({filteredAMs.length})
              </h3>
              {selectedAMs.size > 0 && (
                <Badge variant="secondary">{selectedAMs.size} selected</Badge>
              )}
            </div>

            {/* Filters */}
            <div className="mb-4 flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search Account Managers..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            {/* AM List */}
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {filteredAMs.length === 0 ? (
                <div className="text-center text-gray-500 py-8">
                  {searchQuery ? 'No Account Managers found' : 'All Account Managers are assigned'}
                </div>
              ) : (
                filteredAMs.map((am) => {
                  const isSelected = selectedAMs.has(String(am.id))
                  return (
                    <button
                      key={am.id}
                      onClick={() => toggleAM(String(am.id))}
                      className={cn(
                        'w-full px-4 py-3 flex items-center gap-3 rounded-lg transition-colors text-left',
                        isSelected
                          ? 'bg-[#1E3A5F]/10 border-2 border-[#1E3A5F]'
                          : 'hover:bg-gray-50 border border-gray-200'
                      )}
                    >
                      <div className="flex items-center justify-center w-5 h-5 border-2 rounded shrink-0">
                        {isSelected && <Check className="h-4 w-4 text-[#1E3A5F]" />}
                      </div>
                      <Avatar 
                        className="h-10 w-10"
                        name={am.name}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-gray-900 truncate">{am.name}</div>
                        <div className="text-sm text-gray-500 truncate">{am.email}</div>
                      </div>
                      <Badge variant="outline" className="text-xs shrink-0">
                        {am.role.replace(/_/g, ' ')}
                      </Badge>
                    </button>
                  )
                })
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-end gap-3">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={selectedAMs.size === 0 || bulkAssignMutation.isPending}
            className="bg-[#FFD100] hover:bg-[#FFD100]/90 text-[#1E3A5F]"
          >
            {bulkAssignMutation.isPending
              ? 'Assigning...'
              : `Add Selected (${selectedAMs.size})`}
          </Button>
        </div>
      </div>
    </div>
  )
}
