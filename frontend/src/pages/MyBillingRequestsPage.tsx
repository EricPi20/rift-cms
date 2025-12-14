import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { mockApi } from '@/api/mockApi'
import { useAuthStore } from '@/store/authStore'
import { useToast } from '@/hooks/useToast'
import { CreateBillingRequestModal } from '@/components/billing/CreateBillingRequestModal'
import { RequestorRequestDetailModal } from '@/components/billing/RequestorRequestDetailModal'
import { formatDate } from '@/lib/formatters'
import type { BillingRequest, BillingRequestStatus } from '@/types'
import {
  Clock,
  Loader2,
  CheckCircle2,
  XCircle,
  Search,
  Eye,
  Building2,
  Plus,
  FileText,
  Mail,
  User,
  Link,
  CreditCard,
  RefreshCw,
} from 'lucide-react'

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

  if (diffInSeconds < 60) return 'just now'
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`
  return formatDate(dateString)
}

const requestTypeIcons: Record<string, typeof FileText> = {
  RESEND_INVOICE: FileText,
  UPDATE_BILLING_EMAIL: Mail,
  UPDATE_BILLING_SPOC: User,
  INCLUDE_FAID_TO_BILLING: Link,
  POST_PAYMENT: CreditCard,
  ADJUST_PAYMENT: RefreshCw,
}

const requestTypeLabels: Record<string, string> = {
  RESEND_INVOICE: 'Resend Invoice',
  UPDATE_BILLING_EMAIL: 'Update Billing Email',
  UPDATE_BILLING_SPOC: 'Update Billing Contact',
  INCLUDE_FAID_TO_BILLING: 'Include FAID to Billing',
  POST_PAYMENT: 'Post Payment',
  ADJUST_PAYMENT: 'Adjust Payment',
}

function getStatusBadge(status: BillingRequestStatus) {
  const configs = {
    PENDING: { label: 'Pending', icon: Clock, className: 'bg-gray-100 text-gray-700 border-gray-300' },
    IN_PROGRESS: { label: 'In Progress', icon: Loader2, className: 'bg-blue-100 text-blue-700 border-blue-300' },
    COMPLETED: { label: 'Completed', icon: CheckCircle2, className: 'bg-green-100 text-green-700 border-green-300' },
    REJECTED: { label: 'Rejected', icon: XCircle, className: 'bg-red-100 text-red-700 border-red-300' },
    CANCELLED: { label: 'Cancelled', icon: XCircle, className: 'bg-gray-100 text-gray-500 border-gray-300 line-through' },
  }
  const config = configs[status]
  const Icon = config.icon
  return (
    <Badge variant="outline" className={config.className}>
      <Icon className="h-3 w-3 mr-1" />
      {config.label}
    </Badge>
  )
}

function getPriorityBadge(priority: string) {
  const colors: Record<string, string> = {
    LOW: 'bg-gray-100 text-gray-800 border-gray-300',
    MEDIUM: 'bg-blue-100 text-blue-800 border-blue-300',
    HIGH: 'bg-orange-100 text-orange-800 border-orange-300',
    URGENT: 'bg-red-100 text-red-800 border-red-300 animate-pulse',
  }
  return (
    <Badge variant="outline" className={colors[priority] || colors.MEDIUM}>
      {priority}
    </Badge>
  )
}

export default function MyBillingRequestsPage() {
  const currentUser = useAuthStore((state) => state.currentUser)
  const { showToast } = useToast()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<'active' | 'archived'>('active')
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  // Fetch active requests (PENDING and IN_PROGRESS)
  const { data: activeRequests = [] } = useQuery({
    queryKey: ['billingRequests', 'my', 'active', currentUser?.id],
    queryFn: async () => {
      if (!currentUser?.id) return []
      const all = await mockApi.billingRequests.getByRequester(String(currentUser.id))
      return all.filter((r) => r.status === 'PENDING' || r.status === 'IN_PROGRESS')
    },
    enabled: !!currentUser && activeTab === 'active',
  })

  // Fetch archived requests (COMPLETED and REJECTED)
  const { data: archivedRequests = [] } = useQuery({
    queryKey: ['billingRequests', 'my', 'archived', currentUser?.id],
    queryFn: async () => {
      if (!currentUser?.id) return []
      const all = await mockApi.billingRequests.getByRequester(String(currentUser.id))
      return all.filter((r) => r.status === 'COMPLETED' || r.status === 'REJECTED')
    },
    enabled: !!currentUser && activeTab === 'archived',
  })

  // Filter requests by search query
  const filteredRequests = (activeTab === 'active' ? activeRequests : archivedRequests).filter((req) => {
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return (
      req.faid.toLowerCase().includes(query) ||
      req.account_name.toLowerCase().includes(query) ||
      req.request_id.toLowerCase().includes(query)
    )
  })

  // Calculate stats
  const stats = {
    total: activeRequests.length + archivedRequests.length,
    pending: activeRequests.filter((r) => r.status === 'PENDING').length,
    inProgress: activeRequests.filter((r) => r.status === 'IN_PROGRESS').length,
    completed: archivedRequests.filter((r) => r.status === 'COMPLETED').length,
    rejected: archivedRequests.filter((r) => r.status === 'REJECTED').length,
    averageResolutionTime: 0, // Would calculate from completed requests
  }

  // Cancel request mutation
  const cancelMutation = useMutation({
    mutationFn: (requestId: string) =>
      mockApi.billingRequests.cancel(requestId, String(currentUser!.id)),
    onSuccess: () => {
      showToast('Request cancelled', 'success')
      queryClient.invalidateQueries({ queryKey: ['billingRequests'] })
    },
    onError: (error) => {
      showToast(error instanceof Error ? error.message : 'Failed to cancel request', 'error')
    },
  })

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-navy">My Billing Requests</h1>
          <p className="text-gray-600 mt-1">View and manage your billing requests</p>
        </div>
        <Button onClick={() => setShowCreateModal(true)} className="bg-yellow hover:bg-yellow/90">
          <Plus className="h-4 w-4 mr-2" />
          New Request
        </Button>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-navy">{stats.total}</div>
            <p className="text-sm text-gray-600">Total Requests</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
            <p className="text-sm text-gray-600">Pending</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-green-600">{stats.completed}</div>
            <p className="text-sm text-gray-600">Completed</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-cyan">{stats.averageResolutionTime.toFixed(1)}</div>
            <p className="text-sm text-gray-600">Avg Resolution (days)</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
        <TabsList>
          <TabsTrigger value="active">Active</TabsTrigger>
          <TabsTrigger value="archived">Archived</TabsTrigger>
        </TabsList>

        {/* Search */}
        <div className="mt-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search by FAID, Account Name, or Request ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {/* Request List */}
        <TabsContent value={activeTab} className="mt-4">
          <div className="space-y-4">
            {filteredRequests.length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-center text-gray-500 py-12">
                  No requests found
                </CardContent>
              </Card>
            ) : (
              filteredRequests.map((request) => {
                const TypeIcon = requestTypeIcons[request.request_type] || FileText
                return (
                  <Card key={request.request_id} className="hover:shadow-md transition-shadow">
                    <CardContent className="pt-6">
                      <div className="flex items-start gap-4">
                        {/* Status Icon */}
                        <div className="flex-shrink-0 mt-1">
                          {request.status === 'PENDING' ? (
                            <Clock className="h-5 w-5 text-gray-400" />
                          ) : request.status === 'IN_PROGRESS' ? (
                            <Loader2 className="h-5 w-5 text-blue-500 animate-spin" />
                          ) : request.status === 'COMPLETED' ? (
                            <CheckCircle2 className="h-5 w-5 text-green-500" />
                          ) : (
                            <XCircle className="h-5 w-5 text-red-500" />
                          )}
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <TypeIcon className="h-4 w-4 text-cyan" />
                                <h3 className="font-semibold text-navy">
                                  {requestTypeLabels[request.request_type] || request.request_type} - {request.faid}
                                </h3>
                              </div>
                              <p className="text-sm text-gray-600 mb-2">
                                {request.account_name} • {request.corp_name}
                              </p>
                              <div className="flex items-center gap-2 flex-wrap">
                                {getStatusBadge(request.status)}
                                {getPriorityBadge(request.priority)}
                                <span className="text-xs text-gray-500">
                                  {formatTimeAgo(request.created_at)}
                                </span>
                                {activeTab === 'active' && request.assigned_to_name && (
                                  <span className="text-xs text-gray-500">
                                    Assigned to: {request.assigned_to_name}
                                  </span>
                                )}
                                {activeTab === 'archived' && request.resolved_at && (
                                  <span className="text-xs text-gray-500">
                                    Resolved: {formatDate(request.resolved_at)}
                                  </span>
                                )}
                                {request.attachments && request.attachments.length > 0 && (
                                  <span className="text-xs text-gray-500">
                                    📎 {request.attachments.length} file(s)
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedRequestId(request.request_id)}
                              >
                                <Eye className="h-4 w-4 mr-1" />
                                View Details
                              </Button>
                              {activeTab === 'active' && request.status === 'PENDING' && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    if (confirm('Are you sure you want to cancel this request?')) {
                                      cancelMutation.mutate(request.request_id)
                                    }
                                  }}
                                  disabled={cancelMutation.isPending}
                                >
                                  Cancel
                                </Button>
                              )}
                              {activeTab === 'archived' && request.resolution_notes && (
                                <div className="text-xs text-gray-600 max-w-md truncate">
                                  {request.resolution_notes}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Modals */}
      {showCreateModal && (
        <CreateBillingRequestModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
        />
      )}
      {selectedRequestId && (
        <RequestorRequestDetailModal
          isOpen={!!selectedRequestId}
          onClose={() => setSelectedRequestId(null)}
          requestId={selectedRequestId}
        />
      )}
    </div>
  )
}
