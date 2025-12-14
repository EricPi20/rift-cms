import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { X, Clock, Loader2, CheckCircle2, XCircle, User, Building2, FileText, Image as ImageIcon, Download, Eye } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { mockApi } from '@/api/mockApi'
import { useAuthStore } from '@/store/authStore'
import { useToast } from '@/hooks/useToast'
import { AttachmentViewer } from '@/components/common/AttachmentViewer'
import { formatCurrency, formatDate } from '@/lib/formatters'
import type { BillingRequest, RequestAttachment } from '@/types'

interface RequestorRequestDetailModalProps {
  isOpen: boolean
  onClose: () => void
  requestId: string
}

const requestTypeLabels: Record<string, string> = {
  RESEND_INVOICE: 'Resend Invoice',
  UPDATE_BILLING_EMAIL: 'Update Billing Email',
  UPDATE_BILLING_SPOC: 'Update Billing Contact',
  INCLUDE_FAID_TO_BILLING: 'Include FAID to Billing',
  POST_PAYMENT: 'Post Payment',
  ADJUST_PAYMENT: 'Adjust Payment',
}

const requestTypeIcons: Record<string, typeof FileText> = {
  RESEND_INVOICE: FileText,
  UPDATE_BILLING_EMAIL: FileText,
  UPDATE_BILLING_SPOC: User,
  INCLUDE_FAID_TO_BILLING: FileText,
  POST_PAYMENT: FileText,
  ADJUST_PAYMENT: FileText,
}

export function RequestorRequestDetailModal({
  isOpen,
  onClose,
  requestId,
}: RequestorRequestDetailModalProps) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const currentUser = useAuthStore((state) => state.currentUser)
  const { showToast } = useToast()

  const [viewingAttachment, setViewingAttachment] = useState<RequestAttachment | null>(null)

  const { data: request, isLoading } = useQuery({
    queryKey: ['billingRequest', requestId],
    queryFn: () => mockApi.billingRequests.getById(requestId),
    enabled: isOpen && !!requestId,
  })

  // Fetch resolved by user if available
  const { data: resolvedByUser } = useQuery({
    queryKey: ['user', request?.resolved_by],
    queryFn: () => {
      if (!request?.resolved_by) return null
      return mockApi.users.getById(request.resolved_by)
    },
    enabled: !!request?.resolved_by && (request.status === 'COMPLETED' || request.status === 'REJECTED'),
  })

  const cancelMutation = useMutation({
    mutationFn: () => mockApi.billingRequests.cancel(requestId, String(currentUser!.id)),
    onSuccess: () => {
      showToast('Request cancelled', 'success')
      queryClient.invalidateQueries({ queryKey: ['billingRequest', requestId] })
      queryClient.invalidateQueries({ queryKey: ['billingRequests'] })
      onClose()
    },
    onError: (error) => {
      showToast(error instanceof Error ? error.message : 'Failed to cancel request', 'error')
    },
  })

  if (!isOpen) return null

  if (isLoading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        <div className="fixed inset-0 bg-black/50" onClick={onClose} />
        <div className="relative bg-white rounded-lg p-8">
          <Loader2 className="h-8 w-8 animate-spin text-cyan" />
        </div>
      </div>
    )
  }

  if (!request) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        <div className="fixed inset-0 bg-black/50" onClick={onClose} />
        <div className="relative bg-white rounded-lg p-8">
          <p>Request not found</p>
          <Button onClick={onClose}>Close</Button>
        </div>
      </div>
    )
  }

  const getStatusBadge = () => {
    const statusConfig = {
      PENDING: { label: 'Pending', icon: Clock, className: 'bg-gray-100 text-gray-700' },
      IN_PROGRESS: { label: 'In Progress', icon: Loader2, className: 'bg-blue-100 text-blue-700' },
      COMPLETED: { label: 'Completed', icon: CheckCircle2, className: 'bg-green-100 text-green-700' },
      REJECTED: { label: 'Rejected', icon: XCircle, className: 'bg-red-100 text-red-700' },
      CANCELLED: { label: 'Cancelled', icon: XCircle, className: 'bg-gray-100 text-gray-500 line-through' },
    }
    const config = statusConfig[request.status]
    const Icon = config.icon
    return (
      <Badge className={config.className}>
        <Icon className="h-3 w-3 mr-1" />
        {config.label}
      </Badge>
    )
  }

  const getPriorityBadge = () => {
    const priorityConfig = {
      LOW: 'bg-gray-100 text-gray-700',
      MEDIUM: 'bg-blue-100 text-blue-700',
      HIGH: 'bg-orange-100 text-orange-700',
      URGENT: 'bg-red-100 text-red-700 animate-pulse',
    }
    return (
      <Badge className={priorityConfig[request.priority]}>
        {request.priority}
      </Badge>
    )
  }

  const renderRequestData = () => {
    switch (request.request_type) {
      case 'RESEND_INVOICE': {
        const data = request.request_data as any
        return (
          <div className="space-y-2">
            {data.billing_period && (
              <div>
                <span className="text-gray-600">Billing Period:</span>{' '}
                <span className="font-medium">
                  {new Date(data.billing_period + '-01').toLocaleDateString('en-US', {
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
              </div>
            )}
            <div>
              <span className="text-gray-600">Delivery Method:</span>{' '}
              <span className="font-medium">{data.delivery_method}</span>
            </div>
            {data.recipient_email && (
              <div>
                <span className="text-gray-600">Recipient:</span>{' '}
                <span className="font-medium">{data.recipient_email}</span>
              </div>
            )}
            {data.reason && (
              <div>
                <span className="text-gray-600">Reason:</span>
                <p className="mt-1 text-sm bg-gray-50 p-2 rounded">{data.reason}</p>
              </div>
            )}
          </div>
        )
      }
      case 'UPDATE_BILLING_EMAIL': {
        const data = request.request_data as any
        return (
          <div className="space-y-2">
            <div>
              <span className="text-gray-600">Current Email:</span>{' '}
              <span className="font-medium">{data.current_email}</span>
            </div>
            <div>
              <span className="text-gray-600">New Email:</span>{' '}
              <span className="font-medium">{data.new_email}</span>
            </div>
            {data.reason && (
              <div>
                <span className="text-gray-600">Reason:</span>
                <p className="mt-1 text-sm bg-gray-50 p-2 rounded">{data.reason}</p>
              </div>
            )}
          </div>
        )
      }
      case 'UPDATE_BILLING_SPOC': {
        const data = request.request_data as any
        return (
          <div className="space-y-4">
            <div className="p-3 bg-gray-50 rounded-lg">
              <h5 className="font-medium text-navy mb-2">Current Contact</h5>
              <div className="space-y-1 text-sm">
                <div>
                  <span className="text-gray-600">Name:</span> {data.current_spoc_name}
                </div>
                <div>
                  <span className="text-gray-600">Email:</span> {data.current_spoc_email}
                </div>
                <div>
                  <span className="text-gray-600">Phone:</span> {data.current_spoc_phone}
                </div>
              </div>
            </div>
            <div className="p-3 bg-cyan/5 rounded-lg">
              <h5 className="font-medium text-navy mb-2">New Contact</h5>
              <div className="space-y-1 text-sm">
                <div>
                  <span className="text-gray-600">Name:</span> {data.new_spoc_name}
                </div>
                <div>
                  <span className="text-gray-600">Email:</span> {data.new_spoc_email}
                </div>
                <div>
                  <span className="text-gray-600">Phone:</span> {data.new_spoc_phone}
                </div>
              </div>
            </div>
            {data.reason && (
              <div>
                <span className="text-gray-600">Reason:</span>
                <p className="mt-1 text-sm bg-gray-50 p-2 rounded">{data.reason}</p>
              </div>
            )}
          </div>
        )
      }
      case 'POST_PAYMENT': {
        const data = request.request_data as any
        return (
          <div className="space-y-2">
            <div>
              <span className="text-gray-600">Amount:</span>{' '}
              <span className="font-medium">{formatCurrency(data.payment_amount)}</span>
            </div>
            <div>
              <span className="text-gray-600">Payment Date:</span>{' '}
              <span className="font-medium">{formatDate(data.payment_date)}</span>
            </div>
            <div>
              <span className="text-gray-600">Reference:</span>{' '}
              <span className="font-medium">{data.payment_reference}</span>
            </div>
            <div>
              <span className="text-gray-600">Method:</span>{' '}
              <span className="font-medium">{data.payment_method?.replace('_', ' ')}</span>
            </div>
            {data.bank_name && (
              <div>
                <span className="text-gray-600">Bank:</span>{' '}
                <span className="font-medium">{data.bank_name}</span>
              </div>
            )}
            {data.invoice_numbers && data.invoice_numbers.length > 0 && (
              <div>
                <span className="text-gray-600">Invoices:</span>{' '}
                <span className="font-medium">{data.invoice_numbers.join(', ')}</span>
              </div>
            )}
            {data.reason && (
              <div>
                <span className="text-gray-600">Notes:</span>
                <p className="mt-1 text-sm bg-gray-50 p-2 rounded">{data.reason}</p>
              </div>
            )}
          </div>
        )
      }
      case 'ADJUST_PAYMENT': {
        const data = request.request_data as any
        return (
          <div className="space-y-2">
            <div>
              <span className="text-gray-600">Original Reference:</span>{' '}
              <span className="font-medium">{data.original_payment_reference}</span>
            </div>
            <div>
              <span className="text-gray-600">Original Amount:</span>{' '}
              <span className="font-medium">{formatCurrency(data.original_amount)}</span>
            </div>
            <div>
              <span className="text-gray-600">Adjusted Amount:</span>{' '}
              <span className="font-medium">{formatCurrency(data.adjusted_amount)}</span>
            </div>
            <div>
              <span className="text-gray-600">Adjustment Type:</span>{' '}
              <span className="font-medium">{data.adjustment_type}</span>
            </div>
            {data.affected_invoices && data.affected_invoices.length > 0 && (
              <div>
                <span className="text-gray-600">Affected Invoices:</span>{' '}
                <span className="font-medium">{data.affected_invoices.join(', ')}</span>
              </div>
            )}
            {data.reason && (
              <div>
                <span className="text-gray-600">Reason:</span>
                <p className="mt-1 text-sm bg-gray-50 p-2 rounded">{data.reason}</p>
              </div>
            )}
          </div>
        )
      }
      case 'INCLUDE_FAID_TO_BILLING': {
        const data = request.request_data as any
        return (
          <div className="space-y-2">
            <div>
              <span className="text-gray-600">Parent Billing Account:</span>{' '}
              <span className="font-medium">{data.parent_billing_account}</span>
            </div>
            <div>
              <span className="text-gray-600">FAIDs to Include:</span>{' '}
              <span className="font-medium">{data.faids_to_include?.join(', ')}</span>
            </div>
            <div>
              <span className="text-gray-600">Billing Arrangement:</span>{' '}
              <span className="font-medium">{data.billing_arrangement}</span>
            </div>
            {data.reason && (
              <div>
                <span className="text-gray-600">Reason:</span>
                <p className="mt-1 text-sm bg-gray-50 p-2 rounded">{data.reason}</p>
              </div>
            )}
          </div>
        )
      }
      default:
        return <pre className="text-xs bg-gray-50 p-2 rounded">{JSON.stringify(request.request_data, null, 2)}</pre>
    }
  }

  const TypeIcon = requestTypeIcons[request.request_type] || FileText

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        <div className="fixed inset-0 bg-black/50" onClick={onClose} />
        <div className="relative bg-white rounded-lg shadow-xl w-full max-w-4xl mx-4 max-h-[95vh] flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0">
            <div className="flex items-center gap-4">
              <div>
                <h2 className="text-2xl font-semibold text-navy">Request Details</h2>
                <p className="text-sm text-gray-500 mt-1">Request ID: {request.request_id}</p>
              </div>
              {getStatusBadge()}
              {getPriorityBadge()}
            </div>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Section 1 - Request Info */}
            <Card>
              <CardContent className="pt-6">
                <h3 className="font-semibold text-navy mb-4">Request Information</h3>
                <div className="space-y-4">
                  <div>
                    <span className="text-gray-600">Request Type:</span>{' '}
                    <div className="flex items-center gap-2 mt-1">
                      <TypeIcon className="h-4 w-4 text-cyan" />
                      <span className="font-medium">{requestTypeLabels[request.request_type]}</span>
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-600">Account:</span>{' '}
                    <button
                      onClick={() => {
                        onClose()
                        navigate(`/accounts/${request.faid}`)
                      }}
                      className="font-medium text-cyan hover:underline"
                    >
                      {request.faid} - {request.account_name}
                    </button>
                  </div>
                  <div>
                    <span className="text-gray-600">Submitted:</span>{' '}
                    <span className="font-medium">{formatDate(request.created_at)}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Status:</span>{' '}
                    {getStatusBadge()}
                  </div>
                  <div>
                    <span className="text-gray-600">Assigned To:</span>{' '}
                    <span className="font-medium">
                      {request.assigned_to_name || 'Pending Assignment'}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Section 2 - Request Details */}
            <Card>
              <CardContent className="pt-6">
                <h3 className="font-semibold text-navy mb-4">Request Details</h3>
                {renderRequestData()}
              </CardContent>
            </Card>

            {/* Section 3 - My Attachments */}
            {request.attachments && request.attachments.length > 0 && (
              <Card>
                <CardContent className="pt-6">
                  <h3 className="font-semibold text-navy mb-4">My Attachments</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {request.attachments.map((attachment) => (
                      <div
                        key={attachment.attachment_id}
                        className="p-3 border border-gray-200 rounded-lg hover:border-cyan transition-colors"
                      >
                        <div className="flex items-center gap-2 mb-2">
                          {attachment.file_type === 'IMAGE' ? (
                            <ImageIcon className="h-5 w-5 text-cyan" />
                          ) : (
                            <FileText className="h-5 w-5 text-cyan" />
                          )}
                          <span className="text-sm font-medium truncate flex-1">
                            {attachment.file_name}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mb-2">
                          {(attachment.file_size / 1024).toFixed(1)} KB
                        </p>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setViewingAttachment(attachment)}
                          >
                            <Eye className="h-3 w-3 mr-1" />
                            View
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const link = document.createElement('a')
                              link.href = attachment.file_url
                              link.download = attachment.file_name
                              link.click()
                            }}
                          >
                            <Download className="h-3 w-3 mr-1" />
                            Download
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Section 4 - Resolution (for Completed or Rejected) */}
            {(request.status === 'COMPLETED' || request.status === 'REJECTED') && (
              <Card>
                <CardContent className="pt-6">
                  {request.status === 'COMPLETED' ? (
                    <>
                      <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                        <h3 className="font-semibold text-green-900 mb-2">Request Completed</h3>
                        <div className="space-y-2 text-sm">
                          <div>
                            <span className="text-gray-600">Completed By:</span>{' '}
                            <span className="font-medium">
                              {resolvedByUser?.full_name || 'Unknown'}
                            </span>
                          </div>
                          {request.resolved_at && (
                            <div>
                              <span className="text-gray-600">Completed On:</span>{' '}
                              <span className="font-medium">{formatDate(request.resolved_at)}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      {request.resolution_notes && (
                        <div>
                          <span className="text-gray-600 font-medium">Resolution Notes:</span>
                          <p className="mt-1 text-sm bg-gray-50 p-2 rounded">{request.resolution_notes}</p>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                        <h3 className="font-semibold text-red-900 mb-2">Request Rejected</h3>
                        <div className="space-y-2 text-sm">
                          <div>
                            <span className="text-gray-600">Rejected By:</span>{' '}
                            <span className="font-medium">
                              {resolvedByUser?.full_name || 'Unknown'}
                            </span>
                          </div>
                          {request.resolved_at && (
                            <div>
                              <span className="text-gray-600">Rejected On:</span>{' '}
                              <span className="font-medium">{formatDate(request.resolved_at)}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      {request.resolution_notes && (
                        <div>
                          <span className="text-gray-600 font-medium">Rejection Reason:</span>
                          <p className="mt-1 text-sm bg-gray-50 p-2 rounded">{request.resolution_notes}</p>
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Section 5 - Actions */}
          <div className="flex items-center justify-end gap-2 p-6 border-t border-gray-200 flex-shrink-0">
            {request.status === 'PENDING' && (
              <Button
                variant="outline"
                onClick={() => {
                  if (confirm('Are you sure you want to cancel this request?')) {
                    cancelMutation.mutate()
                  }
                }}
                disabled={cancelMutation.isPending}
              >
                Cancel Request
              </Button>
            )}
            <Button onClick={onClose}>Close</Button>
          </div>
        </div>
      </div>

      {/* Attachment Viewer */}
      {viewingAttachment && (
        <AttachmentViewer
          attachment={viewingAttachment}
          onClose={() => setViewingAttachment(null)}
        />
      )}
    </>
  )
}
