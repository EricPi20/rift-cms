import { useState, useEffect, useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { mockApi } from '@/api/mockApi'
import { formatCurrency, formatDate } from '@/lib/formatters'
import type { AccountAssignment, UserManagement } from '@/types'
import { X, User, Loader2 } from 'lucide-react'

interface ReassignModalProps {
  isOpen: boolean
  onClose: () => void
  accountAssignment: AccountAssignment
  analystId: string
  month: string
}

export function ReassignModal({
  isOpen,
  onClose,
  accountAssignment,
  analystId,
  month,
}: ReassignModalProps) {
  const queryClient = useQueryClient()
  const [selectedAssistantId, setSelectedAssistantId] = useState<string>('')
  const [reason, setReason] = useState('')

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setSelectedAssistantId('')
      setReason('')
    }
  }, [isOpen, accountAssignment])

  // Fetch assistants assigned to this analyst
  const { data: assistantAssignments } = useQuery({
    queryKey: ['collectionAssistants', analystId, month],
    queryFn: () => mockApi.collectionAssistants.getByAnalyst(analystId, month),
    enabled: isOpen,
  })

  // Fetch all assistants
  const { data: allAssistants } = useQuery({
    queryKey: ['collectionAssistants', 'all'],
    queryFn: () => mockApi.collectionAssistants.getAll(),
    enabled: isOpen,
  })

  // Get assistants (exclude current assignee)
  const availableAssistants = useMemo(() => {
    if (!allAssistants) return []

    return allAssistants
      .filter(a => {
        // Only show assistants assigned to this analyst
        const isAssigned = assistantAssignments?.some(
          aa => aa.assistant_id === a.user_id && aa.status === 'ACTIVE'
        )
        // Exclude current assignee
        const isCurrentAssignee = accountAssignment.assigned_to === a.user_id
        return isAssigned && !isCurrentAssignee
      })
  }, [allAssistants, assistantAssignments, accountAssignment])

  // Reassign mutation
  const reassignMutation = useMutation({
    mutationFn: async () => {
      if (!selectedAssistantId) throw new Error('Please select an assistant')
      return mockApi.accountAssignments.reassign(
        accountAssignment.account_assignment_id,
        selectedAssistantId
      )
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accountAssignments'] })
      onClose()
    },
    onError: (error) => {
      alert(`Failed to reassign account: ${error instanceof Error ? error.message : 'Unknown error'}`)
    },
  })

  // Assign to self mutation
  const assignToSelfMutation = useMutation({
    mutationFn: async () => {
      return mockApi.accountAssignments.assignToSelf(
        accountAssignment.faid,
        analystId,
        month
      )
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accountAssignments'] })
      onClose()
    },
    onError: (error) => {
      alert(`Failed to assign to self: ${error instanceof Error ? error.message : 'Unknown error'}`)
    },
  })

  // Handle submit
  const handleSubmit = () => {
    if (selectedAssistantId === 'SELF') {
      assignToSelfMutation.mutate()
    } else if (selectedAssistantId) {
      reassignMutation.mutate()
    } else {
      alert('Please select an assistant or choose "Assign to Self"')
    }
  }

  if (!isOpen) return null

  const isLoading = reassignMutation.isPending || assignToSelfMutation.isPending

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-lg w-full max-w-2xl mx-4 max-h-[95vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0">
          <h2 className="text-2xl font-semibold text-navy">Reassign Account</h2>
          <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Content - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Account Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Account Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <div className="text-sm text-gray-600">FAID</div>
                <div className="font-mono font-semibold">{accountAssignment.faid}</div>
              </div>
              <div>
                <div className="text-sm text-gray-600">Account Name</div>
                <div className="font-semibold">{accountAssignment.account_name}</div>
              </div>
              <div>
                <div className="text-sm text-gray-600">Current AR</div>
                <div className="font-semibold text-cyan">{formatCurrency(accountAssignment.total_overdue)}</div>
              </div>
              <div>
                <div className="text-sm text-gray-600">Currently Assigned To</div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{accountAssignment.assigned_to_name}</span>
                  <Badge
                    variant={accountAssignment.assigned_to_role === 'ANALYST' ? 'default' : 'secondary'}
                    className="text-xs"
                  >
                    {accountAssignment.assigned_to_role === 'ANALYST' ? 'Analyst' : 'Assistant'}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Reassign To */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Reassign To</CardTitle>
            </CardHeader>
            <CardContent>
              <select
                value={selectedAssistantId}
                onChange={(e) => setSelectedAssistantId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan"
              >
                <option value="">Select Assistant...</option>
                <option value="SELF">Assign to Self (Analyst)</option>
                {availableAssistants.map((assistant) => (
                  <option key={assistant.user_id} value={assistant.user_id}>
                    {assistant.full_name} ({assistant.email})
                  </option>
                ))}
              </select>
              {selectedAssistantId === 'SELF' && (
                <div className="mt-3 flex items-center gap-2 text-sm text-gray-600">
                  <User className="h-4 w-4" />
                  <span>This account will be assigned to you (the analyst)</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Reason for Reassignment */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Reason for Reassignment (Optional)</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Enter reason for reassignment..."
                rows={3}
              />
            </CardContent>
          </Card>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 flex-shrink-0">
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isLoading || !selectedAssistantId}
            className="bg-yellow text-navy hover:bg-yellow/90"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              'Confirm Reassignment'
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
