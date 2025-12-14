import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { X, Clock, Loader2, CheckCircle2, XCircle, User, Building2, Calendar, FileText, Image as ImageIcon, Download, Eye, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { mockApi } from '@/api/mockApi'
import { useAuthStore } from '@/store/authStore'
import { useToast } from '@/hooks/useToast'
import { AttachmentViewer } from '@/components/common/AttachmentViewer'
import { AttachmentUpload } from '@/components/common/AttachmentUpload'
import { StatusDropdown } from './StatusDropdown'
import { formatCurrency, formatDate } from '@/lib/formatters'
import type { BillingRequest, RequestAttachment, BillingRequestStatus } from '@/types'

interface BillingRequestDetailModalProps {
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

export function BillingRequestDetailModal({
  isOpen,
  onClose,
  requestId,
}: BillingRequestDetailModalProps) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const currentUser = useAuthStore((state) => state.currentUser)
  const { showToast } = useToast()

  const [viewingAttachment, setViewingAttachment] = useState<RequestAttachment | null>(null)
  const [resolutionNotes, setResolutionNotes] = useState('')
  const [rejectionReason, setRejectionReason] = useState('')
  const [proofAttachments, setProofAttachments] = useState<File[]>([])

  const { data: request, isLoading } = useQuery({
    queryKey: ['billingRequest', requestId],
    queryFn: () => mockApi.billingRequests.getById(requestId),
    enabled: isOpen && !!requestId,
  })

  const [selectedStatus, setSelectedStatus] = useState<BillingRequestStatus>('PENDING')

  const assignMutation = useMutation({
    mutationFn: () => mockApi.billingRequests.assign(requestId, String(currentUser!.id)),
    onSuccess: () => {
      showToast('Request assigned to you', 'success')
      queryClient.invalidateQueries({ queryKey: ['billingRequest', requestId] })
      queryClient.invalidateQueries({ queryKey: ['billingRequests'] })
    },
    onError: (error) => {
      showToast(error instanceof Error ? error.message : 'Failed to assign request', 'error')
    },
  })

  const statusChangeMutation = useMutation({
    mutationFn: async (newStatus: BillingRequestStatus) => {
      if (newStatus === 'IN_PROGRESS') {
        // Assign to current user if not assigned
        if (!request?.assigned_to) {
          await mockApi.billingRequests.assign(requestId, String(currentUser!.id))
        }
        return mockApi.billingRequests.updateStatus(requestId, 'IN_PROGRESS')
      } else if (newStatus === 'COMPLETED') {
        // Upload proof attachments if any
        for (const file of proofAttachments) {
          const attachment = {
            attachment_id: `ATT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            file_name: file.name,
            file_type: file.type.startsWith('image/') ? ('IMAGE' as const) : ('PDF' as const),
            file_size: file.size,
            file_url: URL.createObjectURL(file),
            uploaded_by: String(currentUser!.id),
            uploaded_at: new Date().toISOString(),
          }
          await mockApi.billingRequests.addAttachment(requestId, attachment)
        }
        return mockApi.billingRequests.resolve(
          requestId,
          String(currentUser!.id),
          resolutionNotes
        )
      } else if (newStatus === 'REJECTED') {
        return mockApi.billingRequests.reject(
          requestId,
          String(currentUser!.id),
          rejectionReason
        )
      }
      return mockApi.billingRequests.updateStatus(requestId, newStatus)
    },
    onSuccess: (updatedRequest) => {
      // Create notification if completed or rejected
      if (updatedRequest.status === 'COMPLETED' || updatedRequest.status === 'REJECTED') {
        // Create notification (will be added to mockApi)
        mockApi.billingRequests.createNotification({
          user_id: updatedRequest.requested_by,
          request_id: updatedRequest.request_id,
          request_type: updatedRequest.request_type,
          account_name: updatedRequest.account_name,
          faid: updatedRequest.faid,
          status: updatedRequest.status,
          resolved_by_name: currentUser!.name,
          resolution_notes: updatedRequest.resolution_notes || '',
        }).catch(err => {
          console.error('Failed to create notification:', err)
        })
      }
      
      showToast(`Request status updated to ${selectedStatus}`, 'success')
      queryClient.invalidateQueries({ queryKey: ['billingRequest', requestId] })
      queryClient.invalidateQueries({ queryKey: ['billingRequests', 'active'] })
      queryClient.invalidateQueries({ queryKey: ['billingRequests', 'archived'] })
      queryClient.invalidateQueries({ queryKey: ['billingRequests'] })
      
      // Reset form
      setResolutionNotes('')
      setRejectionReason('')
      setProofAttachments([])
      setSelectedStatus(updatedRequest.status)
    },
    onError: (error) => {
      showToast(error instanceof Error ? error.message : 'Failed to update status', 'error')
    },
  })

  // Update selectedStatus when request changes
  useEffect(() => {
    if (request) {
      setSelectedStatus(request.status)
    }
  }, [request])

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
                <p className="mt-1 text-sm">{data.reason}</p>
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
                <p className="mt-1 text-sm">{data.reason}</p>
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
                <p className="mt-1 text-sm">{data.reason}</p>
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
                <p className="mt-1 text-sm">{data.reason}</p>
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
                <p className="mt-1 text-sm">{data.reason}</p>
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
                <p className="mt-1 text-sm">{data.reason}</p>
              </div>
            )}
          </div>
        )
      }
      default:
        return <pre className="text-xs">{JSON.stringify(request.request_data, null, 2)}</pre>
    }
  }

  const canTakeAction = currentUser?.role === 'BILLING_ANALYST' &&
    (request.status === 'PENDING' || request.status === 'IN_PROGRESS')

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
          <div className={`flex-1 overflow-y-auto p-6 space-y-6 ${canTakeAction && (request.status === 'PENDING' || request.status === 'IN_PROGRESS') && selectedStatus === 'COMPLETED' ? 'pb-24' : ''}`}>
            {/* Request Info */}
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div>
                    <span className="text-gray-600">Request Type:</span>{' '}
                    <span className="font-medium">{requestTypeLabels[request.request_type]}</span>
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
                    <span className="text-gray-600">Corporation:</span>{' '}
                    <span className="font-medium">{request.corp_name}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Requested By:</span>{' '}
                    <span className="font-medium">{request.requested_by_name}</span>{' '}
                    <Badge variant="outline">{request.requested_by_role.replace(/_/g, ' ')}</Badge>
                  </div>
                  <div>
                    <span className="text-gray-600">Created:</span>{' '}
                    <span className="font-medium">{formatDate(request.created_at)}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Assigned To:</span>{' '}
                    <span className="font-medium">
                      {request.assigned_to_name || 'Unassigned'}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Request Details */}
            <Card>
              <CardContent className="pt-6">
                <h3 className="font-semibold text-navy mb-4">Request Details</h3>
                {renderRequestData()}
              </CardContent>
            </Card>

            {/* Attachments */}
            {request.attachments && request.attachments.length > 0 && (
              <Card>
                <CardContent className="pt-6">
                  <h3 className="font-semibold text-navy mb-4">Attachments</h3>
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

            {/* Resolution */}
            {(request.status === 'COMPLETED' || request.status === 'REJECTED') && (
              <Card>
                <CardContent className="pt-6">
                  <h3 className="font-semibold text-navy mb-4">Resolution</h3>
                  <div className="space-y-2">
                    <div>
                      <span className="text-gray-600">Resolved By:</span>{' '}
                      <span className="font-medium">{request.resolved_by || 'N/A'}</span>
                    </div>
                    {request.resolved_at && (
                      <div>
                        <span className="text-gray-600">Resolved At:</span>{' '}
                        <span className="font-medium">{formatDate(request.resolved_at)}</span>
                      </div>
                    )}
                    {request.resolution_notes && (
                      <div>
                        <span className="text-gray-600">Notes:</span>
                        <p className="mt-1 text-sm">{request.resolution_notes}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Status Actions Section */}
          {canTakeAction && (request.status === 'PENDING' || request.status === 'IN_PROGRESS') && (
            <div className="p-6 border-t border-gray-200 flex-shrink-0 space-y-4">
              <h3 className="font-semibold text-navy">Status Actions</h3>
              
              {/* Assign to Me button for PENDING unassigned */}
              {request.status === 'PENDING' && !request.assigned_to && (
                <div>
                  <Button
                    onClick={() => assignMutation.mutate()}
                    disabled={assignMutation.isPending}
                    variant="outline"
                  >
                    Assign to Me
                  </Button>
                </div>
              )}

              {/* Status Dropdown */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Change Status:
                </label>
                <StatusDropdown
                  currentStatus={selectedStatus}
                  onStatusChange={setSelectedStatus}
                  disabled={statusChangeMutation.isPending}
                />
              </div>

              {/* Resolution Notes (for Completed) */}
              {selectedStatus === 'COMPLETED' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Resolution Notes <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                      rows={4}
                      value={resolutionNotes}
                      onChange={(e) => setResolutionNotes(e.target.value)}
                      placeholder="Describe the actions taken to complete this request..."
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Upload Proof (Optional)
                    </label>
                    <AttachmentUpload
                      attachments={proofAttachments}
                      onChange={setProofAttachments}
                      maxFiles={3}
                      maxSizeMB={10}
                    />
                  </div>
                </>
              )}

              {/* Rejection Reason (for Rejected) */}
              {selectedStatus === 'REJECTED' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Rejection Reason <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                    rows={4}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Explain why this request cannot be processed..."
                    required
                  />
                </div>
              )}

              {/* Action Buttons - Only for REJECTED (COMPLETED has fixed footer) */}
              {selectedStatus === 'REJECTED' && (
                <div className="flex items-center justify-end gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSelectedStatus(request.status)
                      setRejectionReason('')
                    }}
                    disabled={statusChangeMutation.isPending}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={() => {
                      if (!rejectionReason.trim()) {
                        showToast('Rejection reason is required', 'error')
                        return
                      }
                      statusChangeMutation.mutate(selectedStatus)
                    }}
                    disabled={
                      statusChangeMutation.isPending ||
                      !rejectionReason.trim()
                    }
                    className="bg-red-600 hover:bg-red-700"
                  >
                    {statusChangeMutation.isPending ? 'Processing...' : 'Confirm'}
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Fixed Action Button Bar for Completed Status */}
          {canTakeAction && 
           (request.status === 'PENDING' || request.status === 'IN_PROGRESS') && 
           selectedStatus === 'COMPLETED' && (
            <div className="bg-white border-t border-gray-200 p-4 flex items-center justify-between flex-shrink-0">
              <Button
                variant="outline"
                onClick={() => {
                  setSelectedStatus(request.status)
                  setResolutionNotes('')
                  setProofAttachments([])
                }}
                disabled={statusChangeMutation.isPending}
                className="bg-white border-gray-300 hover:bg-gray-50"
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (!resolutionNotes.trim()) {
                    showToast('Resolution notes are required', 'error')
                    return
                  }
                  statusChangeMutation.mutate(selectedStatus)
                }}
                disabled={
                  statusChangeMutation.isPending ||
                  !resolutionNotes.trim()
                }
                className="bg-yellow hover:bg-yellow/90 text-navy font-semibold"
              >
                {statusChangeMutation.isPending ? 'Processing...' : 'Confirm'}
              </Button>
            </div>
          )}

          {/* Read-only status for COMPLETED/REJECTED */}
          {canTakeAction && (request.status === 'COMPLETED' || request.status === 'REJECTED') && (
            <div className="p-6 border-t border-gray-200 flex-shrink-0">
              <div className="space-y-2">
                <div>
                  <span className="text-gray-600">Status:</span>{' '}
                  {getStatusBadge()}
                </div>
                {request.resolution_notes && (
                  <div>
                    <span className="text-gray-600">
                      {request.status === 'COMPLETED' ? 'Resolution Notes:' : 'Rejection Reason:'}
                    </span>
                    <p className="mt-1 text-sm">{request.resolution_notes}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {viewingAttachment && (
        <AttachmentViewer
          attachment={viewingAttachment}
          onClose={() => setViewingAttachment(null)}
        />
      )}
    </>
  )
}
