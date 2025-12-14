import { useState, useEffect, useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { mockApi } from '@/api/mockApi'
import { formatCurrency } from '@/lib/formatters'
import type { AccountAssignment, UserManagement } from '@/types'
import { X, User, UserPlus, UserMinus, Loader2 } from 'lucide-react'

interface QuickAssignModalProps {
  isOpen: boolean
  onClose: () => void
  selectedFaids: string[]
  month: string
  analystId: string
}

type AssignOption = 'assistant' | 'self' | 'remove'

export function QuickAssignModal({
  isOpen,
  onClose,
  selectedFaids,
  month,
  analystId,
}: QuickAssignModalProps) {
  const queryClient = useQueryClient()
  const [assignOption, setAssignOption] = useState<AssignOption>('assistant')
  const [selectedAssistantId, setSelectedAssistantId] = useState<string>('')
  const [notes, setNotes] = useState('')

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setAssignOption('assistant')
      setSelectedAssistantId('')
      setNotes('')
    }
  }, [isOpen])

  // Fetch accounts for selected FAIDs
  const { data: assignments } = useQuery({
    queryKey: ['accountAssignments', analystId, month],
    queryFn: () => mockApi.accountAssignments.getByAnalyst(analystId, month),
    enabled: isOpen,
  })

  // Get account details for selected FAIDs
  const selectedAccounts = useMemo(() => {
    if (!assignments) return []
    return assignments.filter(a => selectedFaids.includes(a.faid))
  }, [assignments, selectedFaids])

  // Calculate total AR
  const totalAR = useMemo(() => {
    return selectedAccounts.reduce((sum, a) => sum + a.total_overdue, 0)
  }, [selectedAccounts])

  // Fetch assistants assigned to this analyst
  const { data: assistantAssignments } = useQuery({
    queryKey: ['collectionAssistants', analystId, month],
    queryFn: () => mockApi.collectionAssistants.getByAnalyst(analystId, month),
    enabled: isOpen,
  })

  // Fetch all assistants to get their account counts
  const { data: allAssistants } = useQuery({
    queryKey: ['collectionAssistants', 'all'],
    queryFn: () => mockApi.collectionAssistants.getAll(),
    enabled: isOpen,
  })

  // Get assistants with account counts
  const assistantsWithCounts = useMemo(() => {
    if (!allAssistants || !assignments) return []

    return allAssistants
      .filter(a => {
        // Only show assistants assigned to this analyst
        return assistantAssignments?.some(
          aa => aa.assistant_id === a.user_id && aa.status === 'ACTIVE'
        )
      })
      .map(assistant => {
        const count = assignments.filter(
          a => a.assigned_to === assistant.user_id && a.assigned_to_role === 'COLLECTION_ASSISTANT'
        ).length
        return { ...assistant, accountCount: count }
      })
  }, [allAssistants, assignments, assistantAssignments])

  // Assign to assistant mutation
  const assignToAssistantMutation = useMutation({
    mutationFn: async () => {
      if (!selectedAssistantId) throw new Error('Please select an assistant')
      return mockApi.accountAssignments.bulkAssign(selectedFaids, selectedAssistantId, analystId, month)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accountAssignments'] })
      onClose()
    },
    onError: (error) => {
      alert(`Failed to assign accounts: ${error instanceof Error ? error.message : 'Unknown error'}`)
    },
  })

  // Assign to self mutation
  const assignToSelfMutation = useMutation({
    mutationFn: async () => {
      const results = await Promise.all(
        selectedFaids.map(faid =>
          mockApi.accountAssignments.assignToSelf(faid, analystId, month)
        )
      )
      return results
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accountAssignments'] })
      onClose()
    },
    onError: (error) => {
      alert(`Failed to assign accounts: ${error instanceof Error ? error.message : 'Unknown error'}`)
    },
  })

  // Remove assignment mutation
  const removeAssignmentMutation = useMutation({
    mutationFn: async () => {
      if (!assignments) throw new Error('Assignments not loaded')
      const assignmentIds = selectedAccounts
        .map(a => a.account_assignment_id)
        .filter(Boolean)
      
      await Promise.all(
        assignmentIds.map(id => mockApi.accountAssignments.removeAssignment(id))
      )
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accountAssignments'] })
      onClose()
    },
    onError: (error) => {
      alert(`Failed to remove assignments: ${error instanceof Error ? error.message : 'Unknown error'}`)
    },
  })

  // Handle submit
  const handleSubmit = () => {
    if (assignOption === 'assistant') {
      if (!selectedAssistantId) {
        alert('Please select an assistant')
        return
      }
      assignToAssistantMutation.mutate()
    } else if (assignOption === 'self') {
      assignToSelfMutation.mutate()
    } else if (assignOption === 'remove') {
      if (window.confirm(`Remove assignment for ${selectedFaids.length} account(s)?`)) {
        removeAssignmentMutation.mutate()
      }
    }
  }

  if (!isOpen) return null

  const isLoading =
    assignToAssistantMutation.isPending ||
    assignToSelfMutation.isPending ||
    removeAssignmentMutation.isPending

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-lg w-full max-w-2xl mx-4 max-h-[95vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0">
          <h2 className="text-2xl font-semibold text-navy">Quick Assign Accounts</h2>
          <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Content - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Selected Accounts Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Selected Accounts</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div>
                  <div className="text-2xl font-bold text-navy">{selectedFaids.length}</div>
                  <div className="text-xs text-gray-600">Accounts selected</div>
                </div>
                <div>
                  <div className="text-lg font-semibold text-cyan">{formatCurrency(totalAR)}</div>
                  <div className="text-xs text-gray-600">Total AR</div>
                </div>
                <div>
                  <div className="text-xs font-medium text-gray-700 mb-2">Account Names:</div>
                  <div className="space-y-1 max-h-32 overflow-y-auto">
                    {selectedAccounts.slice(0, 5).map((account) => (
                      <div key={account.faid} className="text-xs text-gray-600 truncate">
                        {account.account_name}
                      </div>
                    ))}
                    {selectedAccounts.length > 5 && (
                      <div className="text-xs text-gray-500">
                        +{selectedAccounts.length - 5} more
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Assign To Options */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Assign To</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Option 1: Assign to Collection Assistant */}
              <label className="flex items-start gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                <input
                  type="radio"
                  name="assignOption"
                  value="assistant"
                  checked={assignOption === 'assistant'}
                  onChange={(e) => setAssignOption(e.target.value as AssignOption)}
                  className="mt-1"
                />
                <div className="flex-1">
                  <div className="font-medium flex items-center gap-2">
                    <UserPlus className="h-4 w-4" />
                    Assign to Collection Assistant
                  </div>
                  {assignOption === 'assistant' && (
                    <div className="mt-3">
                      <select
                        value={selectedAssistantId}
                        onChange={(e) => setSelectedAssistantId(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan"
                      >
                        <option value="">Select Assistant...</option>
                        {assistantsWithCounts.map((assistant) => (
                          <option key={assistant.user_id} value={assistant.user_id}>
                            {assistant.full_name} ({assistant.email}) - {assistant.accountCount} accounts
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </label>

              {/* Option 2: Keep for Self */}
              <label className="flex items-start gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                <input
                  type="radio"
                  name="assignOption"
                  value="self"
                  checked={assignOption === 'self'}
                  onChange={(e) => setAssignOption(e.target.value as AssignOption)}
                  className="mt-1"
                />
                <div className="flex-1">
                  <div className="font-medium flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Keep for Self (assign to analyst)
                  </div>
                </div>
              </label>

              {/* Option 3: Remove Assignment */}
              <label className="flex items-start gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                <input
                  type="radio"
                  name="assignOption"
                  value="remove"
                  checked={assignOption === 'remove'}
                  onChange={(e) => setAssignOption(e.target.value as AssignOption)}
                  className="mt-1"
                />
                <div className="flex-1">
                  <div className="font-medium flex items-center gap-2">
                    <UserMinus className="h-4 w-4" />
                    Remove Assignment (unassign)
                  </div>
                </div>
              </label>
            </CardContent>
          </Card>

          {/* Notes */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Notes (Optional)</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add any notes about this assignment..."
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
            disabled={isLoading || (assignOption === 'assistant' && !selectedAssistantId)}
            className="bg-yellow text-navy hover:bg-yellow/90"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              'Confirm'
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
