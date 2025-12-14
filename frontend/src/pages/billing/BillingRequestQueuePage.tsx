import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { mockApi } from '@/api/mockApi'
import { useAuthStore } from '@/store/authStore'
import { BillingRequestDetailModal } from '@/components/billing/BillingRequestDetailModal'
import { formatDate } from '@/lib/formatters'
import type { BillingRequest, BillingRequestStatus, BillingRequestType, BillingRequestPriority } from '@/types'
import {
  Clock,
  Loader2,
  CheckCircle2,
  XCircle,
  Search,
  Eye,
  Building2,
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

const requestTypeIcons: Record<BillingRequestType, typeof FileText> = {
  RESEND_INVOICE: FileText,
  UPDATE_BILLING_EMAIL: Mail,
  UPDATE_BILLING_SPOC: User,
  INCLUDE_FAID_TO_BILLING: Link,
  POST_PAYMENT: CreditCard,
  ADJUST_PAYMENT: RefreshCw,
}

const requestTypeLabels: Record<BillingRequestType, string> = {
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

function getPriorityBadge(priority: BillingRequestPriority) {
  const colors: Record<BillingRequestPriority, string> = {
    LOW: 'bg-gray-100 text-gray-800 border-gray-300',
    MEDIUM: 'bg-blue-100 text-blue-800 border-blue-300',
    HIGH: 'bg-orange-100 text-orange-800 border-orange-300',
    URGENT: 'bg-red-100 text-red-800 border-red-300 animate-pulse',
  }
  return (
    <Badge variant="outline" className={colors[priority]}>
      {priority}
    </Badge>
  )
}

export default function BillingRequestQueuePage() {
  const currentUser = useAuthStore((state) => state.currentUser)
  const [activeTab, setActiveTab] = useState<'active' | 'archived'>('active')
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<BillingRequestStatus | ''>('')
  const [typeFilter, setTypeFilter] = useState<BillingRequestType | ''>('')
  const [priorityFilter, setPriorityFilter] = useState<BillingRequestPriority | ''>('')
  const [dateFrom, setDateFrom] = useState<string>(
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  )
  const [dateTo, setDateTo] = useState<string>(new Date().toISOString().split('T')[0])

  // Fetch stats
  const { data: stats } = useQuery({
    queryKey: ['billingRequestStats'],
    queryFn: () => mockApi.billingRequests.getStats(),
  })

  // Fetch active requests (PENDING and IN_PROGRESS)
  const { data: activeRequestsResponse } = useQuery({
    queryKey: ['billingRequests', 'active', currentUser?.id, statusFilter, typeFilter, priorityFilter],
    queryFn: async () => {
      if (!currentUser?.id) return { items: [], total: 0, page: 1, pageSize: 50, totalPages: 0 }
      const filters: any = {
        assigned_to: String(currentUser.id),
      }
      // Filter by status if specified, otherwise get both PENDING and IN_PROGRESS
      if (statusFilter) {
        filters.status = statusFilter
      }
      if (typeFilter) {
        filters.request_type = typeFilter
      }
      if (priorityFilter) {
        filters.priority = priorityFilter
      }
      const all = await mockApi.billingRequests.getActive(String(currentUser.id), filters)
      return all
    },
    enabled: !!currentUser && activeTab === 'active',
  })

  // Fetch archived requests (COMPLETED and REJECTED)
  const { data: archivedRequestsResponse } = useQuery({
    queryKey: ['billingRequests', 'archived', currentUser?.id, dateFrom, dateTo, statusFilter, typeFilter],
    queryFn: async () => {
      if (!currentUser?.id) return { items: [], total: 0, page: 1, pageSize: 50, totalPages: 0 }
      const filters: any = {
        assigned_to: String(currentUser.id),
        date_from: dateFrom,
        date_to: dateTo,
      }
      if (statusFilter) {
        filters.status = statusFilter
      }
      if (typeFilter) {
        filters.request_type = typeFilter
      }
      const all = await mockApi.billingRequests.getArchived(String(currentUser.id), filters)
      return all
    },
    enabled: !!currentUser && activeTab === 'archived',
  })

  const activeRequests = activeRequestsResponse?.items || []
  const archivedRequests = archivedRequestsResponse?.items || []

  // Calculate active count (pending + in progress)
  const activeCount = stats ? (stats.pending || 0) + (stats.in_progress || 0) : 0

  const requestsToShow = activeTab === 'active' ? activeRequests : archivedRequests

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-navy">Billing Requests</h1>
        <p className="text-gray-600 mt-1">View and manage inter-role requests and tasks</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-navy">{stats?.pending || 0}</div>
            <p className="text-sm text-gray-600">Pending</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-blue-600">{stats?.in_progress || 0}</div>
            <p className="text-sm text-gray-600">In Progress</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-red-600">{stats?.urgent || 0}</div>
            <p className="text-sm text-gray-600">Urgent</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-green-600">{stats?.completed_today || 0}</div>
            <p className="text-sm text-gray-600">Completed Today</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
        <TabsList>
          <TabsTrigger value="active">
            Active Requests
            {activeCount > 0 && (
              <Badge className="ml-2 bg-red-500 text-white">{activeCount}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="archived">Archived</TabsTrigger>
        </TabsList>

        {/* Filters */}
        <Card className="mt-4">
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by FAID or Account..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <select
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan bg-white text-gray-900"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as any)}
              >
                <option value="">All Types</option>
                {(Object.keys(requestTypeLabels) as BillingRequestType[]).map((type) => (
                  <option key={type} value={type}>
                    {requestTypeLabels[type]}
                  </option>
                ))}
              </select>
              <select
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan bg-white text-gray-900"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
              >
                <option value="">All Statuses</option>
                {activeTab === 'active' ? (
                  <>
                    <option value="PENDING">Pending</option>
                    <option value="IN_PROGRESS">In Progress</option>
                  </>
                ) : (
                  <>
                    <option value="COMPLETED">Completed</option>
                    <option value="REJECTED">Rejected</option>
                  </>
                )}
              </select>
              {activeTab === 'active' ? (
                <select
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan bg-white text-gray-900"
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value as any)}
                >
                  <option value="">All Priorities</option>
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="text-sm"
                  />
                  <Input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="text-sm"
                  />
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Request List */}
        <TabsContent value={activeTab} className="mt-4">
          <div className="space-y-4">
            {requestsToShow.length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-center text-gray-500 py-12">
                  No {activeTab === 'active' ? 'active' : 'archived'} requests found
                </CardContent>
              </Card>
            ) : (
              requestsToShow
                .filter((req) => {
                  if (!searchQuery) return true
                  const query = searchQuery.toLowerCase()
                  return (
                    req.faid.toLowerCase().includes(query) ||
                    req.account_name.toLowerCase().includes(query) ||
                    req.request_id.toLowerCase().includes(query)
                  )
                })
                .sort((a, b) => {
                  // For active: sort by priority (URGENT first) then by created date
                  if (activeTab === 'active') {
                    const priorityOrder: Record<BillingRequestPriority, number> = {
                      URGENT: 0,
                      HIGH: 1,
                      MEDIUM: 2,
                      LOW: 3,
                    }
                    const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority]
                    if (priorityDiff !== 0) return priorityDiff
                    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
                  }
                  // For archived: sort by resolved date descending
                  if (a.resolved_at && b.resolved_at) {
                    return new Date(b.resolved_at).getTime() - new Date(a.resolved_at).getTime()
                  }
                  return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
                })
                .map((request) => {
                const TypeIcon = requestTypeIcons[request.request_type]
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
                                  {requestTypeLabels[request.request_type]} for {request.faid}
                                </h3>
                              </div>
                              <p className="text-sm text-gray-600 mb-2">
                                {request.request_type} • {request.faid} • {request.corp_name}
                              </p>
                              <div className="flex items-center gap-2 flex-wrap">
                                {getStatusBadge(request.status)}
                                {getPriorityBadge(request.priority)}
                                <span className="text-xs text-gray-500">
                                  {formatTimeAgo(request.created_at)}
                                </span>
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
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  // Navigate to account detail
                                  window.location.href = `/accounts/${request.faid}`
                                }}
                              >
                                <Building2 className="h-4 w-4 mr-1" />
                                View Account
                              </Button>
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

      {/* Detail Modal */}
      {selectedRequestId && (
        <BillingRequestDetailModal
          isOpen={!!selectedRequestId}
          onClose={() => setSelectedRequestId(null)}
          requestId={selectedRequestId}
        />
      )}
    </div>
  )
}
