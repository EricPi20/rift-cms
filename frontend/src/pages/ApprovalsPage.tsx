import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { mockApi } from '@/api/mockApi'
import { useAuthStore } from '@/store/authStore'
import { useToast } from '@/hooks/useToast'
import { ApprovalModal } from '@/components/approvals/ApprovalModal'
import { ArrangementDetail } from '@/components/arrangements/ArrangementDetail'
import { Clock, Info, CheckCircle2 } from 'lucide-react'
import { useState, useMemo } from 'react'
import type { PaymentArrangement } from '@/types'

export default function ApprovalsPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const currentUser = useAuthStore((state) => state.currentUser)
  const { showToast } = useToast()
  const [selectedArrangement, setSelectedArrangement] = useState<PaymentArrangement | null>(null)
  const [isApprovalModalOpen, setIsApprovalModalOpen] = useState(false)
  const [viewArrangementId, setViewArrangementId] = useState<string | null>(null)

  // Early returns with visible content
  if (currentUser && currentUser.role !== 'LEAD' && currentUser.role !== 'COLLECTION_CLUSTER_HEAD') {
    setTimeout(() => navigate('/dashboard', { replace: true }), 100)
    return (
      <div className="p-8 bg-white">
        <h1 className="text-2xl font-bold text-red-600">Access Denied</h1>
        <p>Redirecting to dashboard...</p>
      </div>
    )
  }

  if (!currentUser) {
    return (
      <div className="p-8 bg-white">
        <h1 className="text-2xl font-bold">Loading...</h1>
        <p>Please wait while we load your information.</p>
      </div>
    )
  }

  const isLead = currentUser.role === 'LEAD'

  // Fetch pending approvals
  const { data: pendingApprovals, isLoading, error, refetch } = useQuery({
    queryKey: ['approvals', 'pending', currentUser.id],
    queryFn: async () => {
      try {
        console.log('Fetching pending approvals for user:', currentUser.id)
        const result = await mockApi.arrangements.getPendingApproval(String(currentUser.id))
        console.log('Fetched pending approvals:', result?.length || 0)
        return result || []
      } catch (err) {
        console.error('Error fetching approvals:', err)
        return []
      }
    },
    enabled: !!currentUser?.id,
    retry: 1,
    staleTime: 0,
  })

  // Endorse mutation (for LEAD)
  const endorseMutation = useMutation({
    mutationFn: async ({ arrangementId, notes }: { arrangementId: string; notes?: string }) => {
      if (!currentUser?.id) throw new Error('User not authenticated')
      console.log('Endorsing arrangement:', arrangementId, 'by user:', currentUser.id)
      try {
        const result = await mockApi.arrangements.endorse(
          arrangementId,
          String(currentUser.id),
          notes
        )
        console.log('Endorse successful:', result)
        return result
      } catch (error) {
        console.error('Endorse error:', error)
        throw error
      }
    },
    onSuccess: async (data) => {
      console.log('Endorse onSuccess:', data)
      try {
        // Close modal first
        setIsApprovalModalOpen(false)
        setSelectedArrangement(null)
        // Show success message
        showToast('Arrangement endorsed successfully!', 'success')
        // Invalidate and refetch
        await queryClient.invalidateQueries({ queryKey: ['approvals', 'pending', currentUser.id] })
        await queryClient.invalidateQueries({ queryKey: ['arrangements'] })
        // Refetch the approvals list
        await refetch()
      } catch (error) {
        console.error('Error in onSuccess:', error)
        // Still show success even if refetch fails
      }
    },
    onError: (error: Error) => {
      console.error('Endorse mutation error:', error)
      showToast(error.message || 'Failed to endorse arrangement', 'error')
      // Don't close modal on error so user can try again
    },
  })

  // Approve mutation (for CLUSTER_HEAD)
  const approveMutation = useMutation({
    mutationFn: async ({ arrangementId, notes }: { arrangementId: string; notes?: string }) => {
      if (!currentUser?.id) throw new Error('User not authenticated')
      return await mockApi.arrangements.approve(
        arrangementId,
        String(currentUser.id),
        notes
      )
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['approvals'] })
      queryClient.invalidateQueries({ queryKey: ['arrangements'] })
      showToast('Arrangement approved successfully!', 'success')
      setIsApprovalModalOpen(false)
      setSelectedArrangement(null)
      // Refetch the approvals list to show the approved arrangement
      await refetch()
    },
    onError: (error: Error) => {
      showToast(error.message || 'Failed to approve arrangement', 'error')
    },
  })

  // Reject mutation
  const rejectMutation = useMutation({
    mutationFn: async ({ arrangementId, notes }: { arrangementId: string; notes?: string }) => {
      if (!currentUser?.id) throw new Error('User not authenticated')
      return await mockApi.arrangements.reject(
        arrangementId,
        String(currentUser.id),
        notes
      )
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approvals'] })
      queryClient.invalidateQueries({ queryKey: ['arrangements'] })
      showToast('Arrangement rejected', 'success')
      setIsApprovalModalOpen(false)
      setSelectedArrangement(null)
    },
    onError: (error: Error) => {
      showToast(error.message || 'Failed to reject arrangement', 'error')
    },
  })

  const handleViewDetails = (arrangement: PaymentArrangement) => {
    setViewArrangementId(arrangement.arrangement_id)
  }

  const handleApprove = (arrangement: PaymentArrangement) => {
    setSelectedArrangement(arrangement)
    setIsApprovalModalOpen(true)
  }

  const handleReject = (arrangement: PaymentArrangement) => {
    setSelectedArrangement(arrangement)
    setIsApprovalModalOpen(true)
  }

  const arrangements = Array.isArray(pendingApprovals) ? pendingApprovals : []
  
  // Calculate counts for LEAD view
  const pendingCount = isLead ? arrangements.filter(arr => arr.status === 'PENDING_ENDORSEMENT').length : 0
  const endorsedCount = isLead ? arrangements.filter(arr => arr.status === 'PENDING_APPROVAL' && arr.endorsed_by).length : 0
  const approvedCountLead = isLead ? arrangements.filter(arr => arr.status === 'ACTIVE' && arr.approved_by).length : 0
  
  // Calculate counts for CLUSTER_HEAD view
  const pendingApprovalCount = !isLead ? arrangements.filter(arr => arr.status === 'PENDING_APPROVAL').length : 0
  const approvedCount = !isLead ? arrangements.filter(arr => arr.status === 'ACTIVE' && arr.approved_by).length : 0

  // Helper function to extract numeric user ID from strings like "user-12" or "12"
  const extractUserId = (userId: string | undefined): string | null => {
    if (!userId) return null
    if (/^\d+$/.test(userId)) return userId
    const match = userId.match(/\d+/)
    return match ? match[0] : null
  }

  // Get unique FAIDs and user IDs for fetching account and user details
  const uniqueFaids = useMemo(() => {
    return Array.from(new Set(arrangements.map(arr => arr.faid)))
  }, [arrangements])

  const uniqueUserIds = useMemo(() => {
    const userIds = arrangements
      .map(arr => arr.created_by)
      .filter(Boolean)
      .map(userId => extractUserId(userId))
      .filter((id): id is string => id !== null)
    return Array.from(new Set(userIds))
  }, [arrangements])

  // Create mapping from original created_by format to numeric IDs
  const createdByToNumericId = useMemo(() => {
    const map = new Map<string, string>()
    arrangements.forEach(arr => {
      if (arr.created_by) {
        const numericId = extractUserId(arr.created_by)
        if (numericId) {
          map.set(arr.created_by, numericId)
        }
      }
    })
    return map
  }, [arrangements])

  // Fetch account details for all unique FAIDs
  const { data: accountsData } = useQuery({
    queryKey: ['accounts', 'byFaids', uniqueFaids],
    queryFn: async () => {
      const accountPromises = uniqueFaids.map(faid => mockApi.accounts.getById(faid))
      const results = await Promise.all(accountPromises)
      const accountMap = new Map<string, { companyName?: string }>()
      results.forEach((account, index) => {
        if (account) {
          accountMap.set(uniqueFaids[index], {
            companyName: account.corporation?.name
          })
        }
      })
      return accountMap
    },
    enabled: uniqueFaids.length > 0,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  })

  // Fetch user details for all unique user IDs
  const { data: usersData } = useQuery({
    queryKey: ['users', 'byIds', uniqueUserIds, createdByToNumericId.size],
    queryFn: async () => {
      const userPromises = uniqueUserIds.map(userId => mockApi.users.getById(userId))
      const results = await Promise.all(userPromises)
      const userMap = new Map<string, string>()
      
      // Create a map from numeric ID to user name
      const numericIdToName = new Map<string, string>()
      results.forEach((user, index) => {
        if (user) {
          numericIdToName.set(uniqueUserIds[index], user.full_name)
        }
      })
      
      // Map original created_by values (like "user-12") to user names
      createdByToNumericId.forEach((numericId, originalCreatedBy) => {
        if (numericIdToName.has(numericId)) {
          userMap.set(originalCreatedBy, numericIdToName.get(numericId)!)
        }
      })
      
      return userMap
    },
    enabled: uniqueUserIds.length > 0,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  })

  // Safety check - ensure component always renders
  if (!currentUser) {
    return (
      <div className="p-8 bg-white">
        <h1 className="text-2xl font-bold">Loading...</h1>
        <p>Please wait while we load your information.</p>
      </div>
    )
  }

  return (
    <div className="p-8 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header - Always visible */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h1 className="text-3xl font-bold text-navy mb-2">
            {isLead ? 'Endorsement Queue' : 'Approval Queue'}
          </h1>
          <p className="text-gray-600">
            {isLead 
              ? 'Review and endorse discount arrangements from your team'
              : 'Review and approve discount arrangements in your cluster'}
          </p>
          <div className="mt-2 text-xs text-gray-400">
            User: {currentUser.name} (ID: {currentUser.id}, Role: {currentUser.role}, Team: {currentUser.teamId || 'N/A'})
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-gray-600">Loading approvals...</p>
            </CardContent>
          </Card>
        )}

        {/* Error State */}
        {error && !isLoading && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="py-12 text-center">
              <p className="text-red-600 font-semibold">Error loading approvals</p>
              <p className="text-red-500 text-sm mt-2">
                {error instanceof Error ? error.message : 'Unknown error occurred'}
              </p>
            </CardContent>
          </Card>
        )}

        {/* Info Card - Always visible when loaded */}
        {!isLoading && !error && (
          <Card className="bg-cyan/10 border-cyan/20">
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <Info className="h-5 w-5 text-cyan mt-0.5 shrink-0" />
                <p className="text-sm text-gray-700">
                  {isLead
                    ? 'As Collection Lead, you need to endorse arrangements before they can be approved by the Cluster Head.'
                    : 'As Collection Cluster Head, you have authority to approve all discount arrangements that have been endorsed by Leads in your cluster.'}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Summary Card */}
        {!isLoading && !error && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-amber" />
                {isLead ? 'Endorsement Queue' : 'Pending Approvals'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-navy mb-2">{arrangements.length}</div>
              {isLead && arrangements.length > 0 ? (
                <div className="space-y-1 text-sm text-gray-600">
                  <p>{arrangements.length} total arrangement(s)</p>
                  <div className="flex gap-4 mt-2">
                    <div>
                      <span className="font-semibold text-amber">{pendingCount}</span> pending endorsement
                    </div>
                    <div>
                      <span className="font-semibold text-cyan">{endorsedCount}</span> endorsed (awaiting approval)
                    </div>
                    <div>
                      <span className="font-semibold text-green">{approvedCountLead}</span> approved
                    </div>
                  </div>
                </div>
              ) : !isLead && arrangements.length > 0 ? (
                <div className="space-y-1 text-sm text-gray-600">
                  <p>{arrangements.length} total arrangement(s)</p>
                  <div className="flex gap-4 mt-2">
                    <div>
                      <span className="font-semibold text-amber">{pendingApprovalCount}</span> pending approval
                    </div>
                    <div>
                      <span className="font-semibold text-green">{approvedCount}</span> approved by you
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-600">
                  {arrangements.length === 0 
                    ? 'No arrangements pending ' + (isLead ? 'endorsement' : 'approval')
                    : `${arrangements.length} arrangement(s) pending ${isLead ? 'endorsement' : 'approval'}`}
                </p>
              )}
            </CardContent>
          </Card>
        )}

        {/* Arrangements List */}
        {!isLoading && !error && (
          <Card>
            <CardHeader>
              <CardTitle>{isLead ? 'Pending Endorsements' : 'Arrangements'}</CardTitle>
            </CardHeader>
            <CardContent>
              {arrangements.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Clock className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <p className="text-lg font-medium mb-2">
                    {isLead ? 'No pending endorsements found' : 'No arrangements found'}
                  </p>
                  {!isLead && (
                    <p className="text-sm text-gray-400 mt-1">
                      Pending approvals and arrangements you've approved will appear here
                    </p>
                  )}
                  <div className="mt-4 text-xs text-gray-400 space-y-1 bg-gray-50 p-4 rounded">
                    <p><strong>Debug Info:</strong></p>
                    <p>User ID: {currentUser.id}</p>
                    <p>Role: {currentUser.role}</p>
                    <p>Team ID: {currentUser.teamId || 'None'}</p>
                    <p>Cluster ID: {currentUser.clusterId || 'None'}</p>
                    <p className="mt-2 text-amber-600">
                      Check browser console (F12) for detailed logs from getPendingApproval function.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {arrangements.map((arr) => {
                    const isEndorsed = arr.status === 'PENDING_APPROVAL' && arr.endorsed_by
                    const isApproved = arr.status === 'ACTIVE' && arr.approved_by
                    const isApprovedByCurrentUser = isApproved && arr.approved_by && (
                      String(arr.approved_by) === String(currentUser.id) || 
                      String(arr.approved_by) === `user-${currentUser.id}`
                    )
                    
                    return (
                      <div key={arr.arrangement_id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h3 className="font-semibold text-navy text-lg">{arr.arrangement_id}</h3>
                              {isLead && (
                                <Badge 
                                  variant={isApproved ? "default" : isEndorsed ? "secondary" : "default"}
                                  className={isApproved ? "bg-green text-white" : isEndorsed ? "bg-cyan text-white" : "bg-amber text-white"}
                                >
                                  {isApproved ? (
                                    <>
                                      <CheckCircle2 className="h-3 w-3 mr-1" />
                                      Approved
                                    </>
                                  ) : isEndorsed ? (
                                    <>
                                      <CheckCircle2 className="h-3 w-3 mr-1" />
                                      Endorsed - Awaiting Approval
                                    </>
                                  ) : (
                                    <>
                                      <Clock className="h-3 w-3 mr-1" />
                                      Pending Endorsement
                                    </>
                                  )}
                                </Badge>
                              )}
                              {!isLead && isApproved && isApprovedByCurrentUser && (
                                <Badge 
                                  variant="default"
                                  className="bg-green text-white"
                                >
                                  <CheckCircle2 className="h-3 w-3 mr-1" />
                                  Approved by You
                                </Badge>
                              )}
                              {!isLead && isApproved && !isApprovedByCurrentUser && (
                                <Badge 
                                  variant="secondary"
                                  className="bg-green/10 text-green border-green/20"
                                >
                                  <CheckCircle2 className="h-3 w-3 mr-1" />
                                  Approved
                                </Badge>
                              )}
                              {!isLead && !isApproved && (
                                <Badge 
                                  variant="default"
                                  className="bg-amber text-white"
                                >
                                  <Clock className="h-3 w-3 mr-1" />
                                  Pending Approval
                                </Badge>
                              )}
                            </div>
                            <div className="space-y-1 text-sm text-gray-600">
                              <p><strong>Account:</strong> {arr.faid}</p>
                              {accountsData?.get(arr.faid)?.companyName && (
                                <p><strong>Company:</strong> {accountsData.get(arr.faid)?.companyName}</p>
                              )}
                              <p><strong>Type:</strong> {arr.arrangement_type}</p>
                              <p><strong>Total Amount:</strong> ₱{((arr.original_amount || arr.total_amount) || 0).toLocaleString()}</p>
                              {arr.discount_percentage && (
                                <p><strong>Discount:</strong> {arr.discount_percentage}%</p>
                              )}
                              {arr.discount_amount && (
                                <p><strong>Discount Amount:</strong> ₱{arr.discount_amount.toLocaleString()}</p>
                              )}
                              <p><strong>Created:</strong> {new Date(arr.created_at).toLocaleDateString()}</p>
                              <p><strong>Created By:</strong> {usersData?.get(arr.created_by) || arr.created_by}</p>
                              {isEndorsed && arr.endorsed_at && (
                                <p className="text-cyan font-medium">
                                  <strong>Endorsed:</strong> {new Date(arr.endorsed_at).toLocaleDateString()}
                                </p>
                              )}
                              {isEndorsed && arr.endorsement_notes && (
                                <p className="text-gray-500 italic">
                                  <strong>Endorsement Notes:</strong> {arr.endorsement_notes}
                                </p>
                              )}
                              {isApproved && arr.approved_at && (
                                <p className="text-green font-medium">
                                  <strong>Approved:</strong> {new Date(arr.approved_at).toLocaleDateString()}
                                  {isApprovedByCurrentUser && ' (by you)'}
                                </p>
                              )}
                              {isApproved && arr.approval_notes && (
                                <p className="text-gray-500 italic">
                                  <strong>Approval Notes:</strong> {arr.approval_notes}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex flex-col gap-2 shrink-0">
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="w-full"
                              onClick={() => handleViewDetails(arr)}
                            >
                              View Details
                            </Button>
                            {isApproved ? (
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="w-full bg-gray-100 text-gray-600 cursor-not-allowed"
                                disabled={true}
                              >
                                Already Approved
                              </Button>
                            ) : isLead && isEndorsed ? (
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="w-full bg-gray-100 text-gray-600 cursor-not-allowed"
                                disabled={true}
                              >
                                Already Endorsed
                              </Button>
                            ) : (
                              <Button 
                                variant="default" 
                                size="sm" 
                                className="w-full bg-green hover:bg-green/90 text-white"
                                onClick={() => handleApprove(arr)}
                                disabled={endorseMutation.isPending || approveMutation.isPending}
                              >
                                {isLead ? 'Endorse' : 'Approve'}
                              </Button>
                            )}
                            {!isEndorsed && !isApproved && (
                              <Button 
                                variant="destructive" 
                                size="sm" 
                                className="w-full"
                                onClick={() => handleReject(arr)}
                                disabled={rejectMutation.isPending}
                              >
                                Reject
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Approval Modal */}
        {selectedArrangement && isApprovalModalOpen && (
          <ApprovalModal
            isOpen={isApprovalModalOpen}
            onClose={() => {
              console.log('Closing approval modal')
              setIsApprovalModalOpen(false)
              setSelectedArrangement(null)
            }}
            arrangement={selectedArrangement}
            onApprove={(notes) => {
              console.log('onApprove called', { isLead, arrangementId: selectedArrangement.arrangement_id, notes })
              try {
                if (isLead) {
                  endorseMutation.mutate({
                    arrangementId: selectedArrangement.arrangement_id,
                    notes,
                  })
                } else {
                  approveMutation.mutate({
                    arrangementId: selectedArrangement.arrangement_id,
                    notes,
                  })
                }
              } catch (error) {
                console.error('Error in onApprove:', error)
                showToast('An error occurred. Please try again.', 'error')
              }
            }}
            onReject={(notes) => {
              console.log('onReject called', { arrangementId: selectedArrangement.arrangement_id, notes })
              try {
                rejectMutation.mutate({
                  arrangementId: selectedArrangement.arrangement_id,
                  notes,
                })
              } catch (error) {
                console.error('Error in onReject:', error)
                showToast('An error occurred. Please try again.', 'error')
              }
            }}
            isLoading={approveMutation.isPending || endorseMutation.isPending || rejectMutation.isPending}
            isLead={isLead}
          />
        )}

        {/* View Arrangement Detail */}
        {viewArrangementId && (
          <div className="fixed inset-0 z-50 bg-white overflow-auto">
            <ArrangementDetail
              arrangementId={viewArrangementId}
              onBack={() => setViewArrangementId(null)}
            />
          </div>
        )}
      </div>
    </div>
  )
}
