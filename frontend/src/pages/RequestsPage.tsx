import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { mockApi } from '@/api/mockApi'
import { useAuthStore } from '@/store/authStore'
import type { Request, RequestStatus } from '@/types'
import { CheckCircle2, Clock, XCircle, AlertCircle, Info, Star, MessageSquare, X } from 'lucide-react'

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)
  
  if (diffInSeconds < 60) return 'just now'
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`
  if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 604800)} weeks ago`
  if (diffInSeconds < 31536000) return `${Math.floor(diffInSeconds / 2592000)} months ago`
  return `${Math.floor(diffInSeconds / 31536000)} years ago`
}

type Tab = 'incoming' | 'outgoing'

function getRequestTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    CORRECT_EMAIL: 'Correct Email',
    RESEND_BILL: 'Resend Bill',
    POST_PAYMENT: 'Post Payment',
    REQUEST_INFO: 'Request Info',
    UPDATE_ACCOUNT: 'Update Account',
    PRIORITIZE_ACCOUNT: 'Prioritize Account',
  }
  return labels[type] || type
}

function getRequestTypeIcon(type: string) {
  if (type === 'PRIORITIZE_ACCOUNT') {
    return <Star className="h-4 w-4" />
  }
  return <Info className="h-4 w-4" />
}

function getStatusBadge(status: RequestStatus) {
  switch (status) {
    case 'PENDING':
      return (
        <Badge variant="outline" className="bg-yellow-50 border-yellow-300 text-yellow-800">
          <Clock className="h-3 w-3 mr-1" />
          Pending
        </Badge>
      )
    case 'IN_PROGRESS':
      return (
        <Badge variant="outline" className="bg-cyan-50 border-cyan-300 text-cyan-800">
          <AlertCircle className="h-3 w-3 mr-1" />
          In Progress
        </Badge>
      )
    case 'RESOLVED':
      return (
        <Badge variant="outline" className="bg-green-50 border-green-300 text-green-800">
          <CheckCircle2 className="h-3 w-3 mr-1" />
          Resolved
        </Badge>
      )
    case 'REJECTED':
      return (
        <Badge variant="outline" className="bg-red-50 border-red-300 text-red-800">
          <XCircle className="h-3 w-3 mr-1" />
          Rejected
        </Badge>
      )
    default:
      return <Badge variant="outline">{status}</Badge>
  }
}

function getPriorityBadge(priority: string) {
  const colors: Record<string, string> = {
    LOW: 'bg-gray-100 text-gray-800 border-gray-300',
    MEDIUM: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    HIGH: 'bg-orange-100 text-orange-800 border-orange-300',
    URGENT: 'bg-red-100 text-red-800 border-red-300',
  }
  return (
    <Badge variant="outline" className={colors[priority] || colors.MEDIUM}>
      {priority}
    </Badge>
  )
}

export default function RequestsPage() {
  const currentUser = useAuthStore((state) => state.currentUser)
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<Tab>('incoming')
  const [selectedRequest, setSelectedRequest] = useState<Request | null>(null)
  const [isProvideUpdateModalOpen, setIsProvideUpdateModalOpen] = useState(false)
  const [updateComment, setUpdateComment] = useState('')
  const [isViewDetailsModalOpen, setIsViewDetailsModalOpen] = useState(false)

  // Fetch incoming requests (assigned to current user)
  const { data: incomingRequests, isLoading: isLoadingIncoming } = useQuery({
    queryKey: ['requests', 'incoming', currentUser?.id],
    queryFn: async () => {
      if (!currentUser?.id) return []
      return await mockApi.requests.getIncoming(currentUser.id)
    },
    enabled: !!currentUser,
  })

  // Fetch outgoing requests (created by current user)
  const { data: outgoingRequests, isLoading: isLoadingOutgoing } = useQuery({
    queryKey: ['requests', 'outgoing', currentUser?.id],
    queryFn: async () => {
      if (!currentUser?.id) return []
      return await mockApi.requests.getOutgoing(currentUser.id)
    },
    enabled: !!currentUser,
  })

  // Provide update mutation (add comment and mark as resolved)
  const provideUpdateMutation = useMutation({
    mutationFn: async ({ requestId, comment }: { requestId: number; comment: string }) => {
      if (!currentUser?.id) throw new Error('User not authenticated')
      
      // Add comment
      await mockApi.requests.addComment(requestId, currentUser.id, comment)
      
      // Mark as resolved
      return await mockApi.requests.updateStatus(requestId, 'RESOLVED')
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['requests'] })
      setIsProvideUpdateModalOpen(false)
      setUpdateComment('')
      setSelectedRequest(null)
      alert('Update provided successfully. Request marked as completed.')
    },
    onError: (error: Error) => {
      alert(error.message || 'Failed to provide update')
    },
  })

  const requests = activeTab === 'incoming' ? incomingRequests : outgoingRequests
  const isLoading = activeTab === 'incoming' ? isLoadingIncoming : isLoadingOutgoing
  const isAnalyst = currentUser?.role === 'ANALYST'

  const handleProvideUpdate = (request: Request) => {
    setSelectedRequest(request)
    setIsProvideUpdateModalOpen(true)
  }

  const handleViewDetails = (request: Request) => {
    setSelectedRequest(request)
    setIsViewDetailsModalOpen(true)
  }

  const confirmProvideUpdate = () => {
    if (selectedRequest && updateComment.trim()) {
      provideUpdateMutation.mutate({ 
        requestId: selectedRequest.id, 
        comment: updateComment.trim() 
      })
    }
  }

  return (
    <div className="bg-gray-50 p-6 min-h-full">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-navy mb-2">Requests</h1>
          <p className="text-gray-600">View and manage inter-role requests and tasks</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-gray-200">
          <button
            onClick={() => setActiveTab('incoming')}
            className={`px-4 py-2 font-medium text-sm transition-colors ${
              activeTab === 'incoming'
                ? 'text-navy border-b-2 border-navy'
                : 'text-gray-600 hover:text-navy'
            }`}
          >
            Incoming Requests
            {incomingRequests && incomingRequests.length > 0 && (
              <span className="ml-2 px-2 py-0.5 bg-cyan text-white rounded-full text-xs">
                {incomingRequests.filter(r => r.status !== 'RESOLVED').length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('outgoing')}
            className={`px-4 py-2 font-medium text-sm transition-colors ${
              activeTab === 'outgoing'
                ? 'text-navy border-b-2 border-navy'
                : 'text-gray-600 hover:text-navy'
            }`}
          >
            Outgoing Requests
            {outgoingRequests && outgoingRequests.length > 0 && (
              <span className="ml-2 px-2 py-0.5 bg-gray-400 text-white rounded-full text-xs">
                {outgoingRequests.length}
              </span>
            )}
          </button>
        </div>

        {/* Requests List */}
        <Card>
          <CardHeader>
            <CardTitle className="text-navy">
              {activeTab === 'incoming' ? 'Incoming Requests' : 'Outgoing Requests'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-12 text-gray-500">Loading requests...</div>
            ) : !requests || requests.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <p>No {activeTab === 'incoming' ? 'incoming' : 'outgoing'} requests found</p>
              </div>
            ) : (
              <div className="space-y-4">
                {requests.map((request) => (
                  <div
                    key={request.id}
                    className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <div className="p-2 bg-cyan/10 rounded-full">
                            {getRequestTypeIcon(request.type)}
                          </div>
                          <div>
                            <h3 className="font-semibold text-navy">{request.subject}</h3>
                            <p className="text-sm text-gray-600 mt-1">
                              {getRequestTypeLabel(request.type)}
                              {request.account && ` • ${request.account.faid}`}
                              {request.account?.corporation && ` • ${request.account.corporation.name}`}
                            </p>
                          </div>
                        </div>

                        {request.description && (
                          <p className="text-sm text-gray-700 mb-3 ml-11">{request.description}</p>
                        )}

                        <div className="flex items-center gap-3 ml-11 flex-wrap">
                          {getStatusBadge(request.status)}
                          {getPriorityBadge(request.priority)}
                          {activeTab === 'incoming' && request.requestedBy && (
                            <span className="text-sm text-gray-600">
                              From: {request.requestedBy.name}
                            </span>
                          )}
                          {activeTab === 'outgoing' && request.assignedTo && (
                            <span className="text-sm text-gray-600">
                              To: {request.assignedTo.name}
                            </span>
                          )}
                          <span className="text-sm text-gray-500">
                            {formatTimeAgo(request.createdAt)}
                          </span>
                          {request.resolvedAt && (
                            <span className="text-sm text-green-600">
                              Resolved {formatTimeAgo(request.resolvedAt)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {activeTab === 'incoming' &&
                          isAnalyst &&
                          request.status !== 'RESOLVED' &&
                          request.status !== 'REJECTED' && (
                            <Button
                              onClick={() => handleProvideUpdate(request)}
                              variant="default"
                              className="bg-cyan hover:bg-cyan/90 text-white"
                              size="sm"
                            >
                              <MessageSquare className="h-4 w-4 mr-2" />
                              Provide Update
                            </Button>
                          )}
                        <Button
                          onClick={() => handleViewDetails(request)}
                          variant="outline"
                          size="sm"
                        >
                          View Details
                        </Button>
                        {request.account && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              window.location.href = `/accounts/${request.account?.faid}`
                            }}
                          >
                            View Account
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Provide Update Modal */}
        {isProvideUpdateModalOpen && selectedRequest && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="relative bg-white rounded-lg shadow-lg w-full max-w-2xl mx-4">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold text-navy">Provide Update</h2>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setIsProvideUpdateModalOpen(false)
                      setUpdateComment('')
                      setSelectedRequest(null)
                    }}
                    className="h-8 w-8"
                    disabled={provideUpdateMutation.isPending}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                
                <div className="space-y-4">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="text-sm font-medium text-gray-900 mb-2">{selectedRequest.subject}</p>
                    {selectedRequest.description && (
                      <p className="text-sm text-gray-600">{selectedRequest.description}</p>
                    )}
                    {selectedRequest.account && (
                      <p className="text-sm text-gray-600 mt-2">
                        Account: {selectedRequest.account.faid}
                        {selectedRequest.account.corporation && ` • ${selectedRequest.account.corporation.name}`}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Update / Comment <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={updateComment}
                      onChange={(e) => setUpdateComment(e.target.value)}
                      rows={6}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan focus:border-transparent"
                      placeholder="Provide your update or comment on this request..."
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      This update will be saved and the request will be marked as completed.
                    </p>
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setIsProvideUpdateModalOpen(false)
                        setUpdateComment('')
                        setSelectedRequest(null)
                      }}
                      disabled={provideUpdateMutation.isPending}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={confirmProvideUpdate}
                      className="bg-cyan hover:bg-cyan/90 text-white"
                      disabled={provideUpdateMutation.isPending || !updateComment.trim()}
                    >
                      {provideUpdateMutation.isPending ? 'Submitting...' : 'Submit Update'}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* View Details Modal */}
        {isViewDetailsModalOpen && selectedRequest && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="relative bg-white rounded-lg shadow-lg w-full max-w-3xl mx-4 max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold text-navy">Request Details</h2>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setIsViewDetailsModalOpen(false)
                      setSelectedRequest(null)
                    }}
                    className="h-8 w-8"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                <div className="space-y-6">
                  {/* Request Info */}
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2 bg-cyan/10 rounded-full">
                        {getRequestTypeIcon(selectedRequest.type)}
                      </div>
                      <div>
                        <h3 className="font-semibold text-navy">{selectedRequest.subject}</h3>
                        <p className="text-sm text-gray-600">
                          {getRequestTypeLabel(selectedRequest.type)}
                        </p>
                      </div>
                    </div>

                    {selectedRequest.description && (
                      <p className="text-sm text-gray-700 mb-3">{selectedRequest.description}</p>
                    )}

                    <div className="flex items-center gap-3 flex-wrap">
                      {getStatusBadge(selectedRequest.status)}
                      {getPriorityBadge(selectedRequest.priority)}
                      {selectedRequest.account && (
                        <span className="text-sm text-gray-600">
                          Account: {selectedRequest.account.faid}
                          {selectedRequest.account.corporation && ` • ${selectedRequest.account.corporation.name}`}
                        </span>
                      )}
                      {selectedRequest.requestedBy && (
                        <span className="text-sm text-gray-600">
                          From: {selectedRequest.requestedBy.name}
                        </span>
                      )}
                      {selectedRequest.assignedTo && (
                        <span className="text-sm text-gray-600">
                          To: {selectedRequest.assignedTo.name}
                        </span>
                      )}
                    </div>

                    <div className="mt-3 text-sm text-gray-500">
                      Created: {formatTimeAgo(selectedRequest.createdAt)}
                      {selectedRequest.resolvedAt && (
                        <> • Resolved: {formatTimeAgo(selectedRequest.resolvedAt)}</>
                      )}
                    </div>
                  </div>

                  {/* Comments */}
                  <div>
                    <h4 className="font-semibold text-navy mb-3 flex items-center gap-2">
                      <MessageSquare className="h-4 w-4" />
                      Updates & Comments
                    </h4>
                    {selectedRequest.comments && selectedRequest.comments.length > 0 ? (
                      <div className="space-y-3">
                        {selectedRequest.comments.map((comment) => (
                          <div key={comment.id} className="border border-gray-200 rounded-lg p-3">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-sm font-medium text-gray-900">
                                {comment.user?.name || 'Unknown User'}
                              </span>
                              <span className="text-xs text-gray-500">
                                {formatTimeAgo(comment.createdAt)}
                              </span>
                            </div>
                            <p className="text-sm text-gray-700">{comment.comment}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500 italic">No updates or comments yet.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
