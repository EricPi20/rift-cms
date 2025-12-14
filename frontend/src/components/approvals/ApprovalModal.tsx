import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { mockApi } from '@/api/mockApi'
import { formatCurrency, formatPercent } from '@/lib/formatters'
import type { PaymentArrangement } from '@/types'
import { X, Check, XCircle, MessageSquare, Calendar, DollarSign, User, FileText } from 'lucide-react'

interface ApprovalModalProps {
  isOpen: boolean
  onClose: () => void
  arrangement: PaymentArrangement
  onApprove: (notes?: string) => void
  onReject: (notes?: string) => void
  isLoading?: boolean
  isLead?: boolean // If true, shows "Endorse" instead of "Approve"
}

export function ApprovalModal({
  isOpen,
  onClose,
  arrangement,
  onApprove,
  onReject,
  isLoading = false,
  isLead = false,
}: ApprovalModalProps) {
  const [approvalNotes, setApprovalNotes] = useState('')
  const [actionType, setActionType] = useState<'approve' | 'reject' | null>(null)

  // Fetch account details
  const { data: account } = useQuery({
    queryKey: ['account', arrangement.faid],
    queryFn: () => mockApi.accounts.getById(arrangement.faid),
    enabled: isOpen,
  })

  // Get list of FAIDs (use faids array if available, otherwise fallback to single faid)
  const faidsList = arrangement.faids && arrangement.faids.length > 0 
    ? arrangement.faids 
    : (arrangement.faid ? [arrangement.faid] : [])

  // Fetch all accounts for the FAIDs list
  const { data: accountsMap } = useQuery({
    queryKey: ['accounts', faidsList],
    queryFn: async () => {
      const map: Record<string, { accountName: string; faid: string }> = {}
      await Promise.all(
        faidsList.map(async (faid) => {
          const acc = await mockApi.accounts.getById(faid)
          if (acc) {
            map[faid] = {
              accountName: acc.accountName,
              faid: acc.faid,
            }
          }
        })
      )
      return map
    },
    enabled: isOpen && faidsList.length > 0,
  })

  // Fetch requestor details
  const { data: usersResponse } = useQuery({
    queryKey: ['users'],
    queryFn: () => mockApi.users.getAll(),
    enabled: isOpen,
  })

  // Extract users array from ListResponse
  const usersList = usersResponse?.items || []
  
  const requestor = usersList.find((u: any) => {
    const createdBy = String(arrangement.created_by || '')
    const userId = String(u.user_id || u.id || '')
    return createdBy === userId || createdBy === `user-${userId}` || `user-${createdBy}` === `user-${userId}`
  })
  
  const requestorName = requestor?.full_name || arrangement.created_by

  // Reset notes when modal opens/closes
  useEffect(() => {
    if (!isOpen) {
      setApprovalNotes('')
      setActionType(null)
    }
  }, [isOpen])

  if (!isOpen) return null

  // Safety check for arrangement data
  if (!arrangement || !arrangement.arrangement_id) {
    console.error('ApprovalModal: Invalid arrangement data', arrangement)
    return null
  }

  const originalAmount = arrangement.original_amount || arrangement.total_amount
  const discountPercentage = arrangement.discount_percentage || 0
  const discountAmount = arrangement.discount_amount || (originalAmount * discountPercentage / 100)
  const finalAmount = originalAmount - discountAmount
  const paymentDueDate = arrangement.payment_due_date || arrangement.end_date

  const handleApproveClick = () => {
    setActionType('approve')
  }

  const handleRejectClick = () => {
    setActionType('reject')
  }

  const handleConfirm = () => {
    if (actionType === 'approve') {
      onApprove(approvalNotes || undefined)
    } else if (actionType === 'reject') {
      onReject(approvalNotes || undefined)
    }
  }

  const handleRequestMoreInfo = () => {
    // TODO: Implement request more info functionality
    // This would send a message back to the requestor
    alert('Request More Info functionality coming soon')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-xl w-full max-w-4xl mx-4 max-h-[90vh] overflow-hidden z-50 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 shrink-0">
          <h2 className="text-2xl font-semibold text-navy">
            {isLead ? 'Review for Endorsement' : 'Review Arrangement'}
          </h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8"
            disabled={isLoading}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Content - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Arrangement Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Arrangement Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Account Info - Show single account if only one, or list if multiple */}
              {faidsList.length === 1 ? (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-600">Account Name</label>
                    <p className="text-base font-semibold text-navy mt-1">
                      {account?.accountName || arrangement.faid}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">FAID</label>
                    <p className="text-base font-mono text-navy mt-1">{arrangement.faid}</p>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="text-sm font-medium text-gray-600 mb-3 block">
                    Accounts Included ({faidsList.length})
                  </label>
                  <div className="space-y-2">
                    {faidsList.map((faid) => {
                      const accountInfo = accountsMap?.[faid]
                      return (
                        <div
                          key={faid}
                          className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200"
                        >
                          <div>
                            <p className="text-sm font-semibold text-navy">
                              {accountInfo?.accountName || faid}
                            </p>
                            <p className="text-xs text-gray-500 font-mono mt-1">{faid}</p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Amount Details */}
              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-200">
                <div>
                  <label className="text-sm font-medium text-gray-600 flex items-center gap-2">
                    <DollarSign className="h-4 w-4" />
                    Original Overdue Amount
                  </label>
                  <p className="text-xl font-bold text-navy mt-1">
                    {formatCurrency(originalAmount)}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Discount Percentage</label>
                  <p className="text-xl font-bold text-cyan mt-1">
                    {formatPercent(discountPercentage)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-200">
                <div>
                  <label className="text-sm font-medium text-gray-600">Discount Amount</label>
                  <p className="text-lg font-semibold text-navy mt-1">
                    {formatCurrency(discountAmount)}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Final Amount to Pay</label>
                  <p className="text-xl font-bold text-green mt-1">
                    {formatCurrency(finalAmount)}
                  </p>
                </div>
              </div>

              {/* Payment Due Date */}
              <div className="pt-4 border-t border-gray-200">
                <label className="text-sm font-medium text-gray-600 flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Payment Due Date
                </label>
                <p className="text-base font-semibold text-navy mt-1">
                  {paymentDueDate
                    ? new Date(paymentDueDate).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })
                    : 'N/A'}
                </p>
              </div>

              {/* Requestor Info */}
              <div className="pt-4 border-t border-gray-200">
                <label className="text-sm font-medium text-gray-600 flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Requested By
                </label>
                <p className="text-base font-semibold text-navy mt-1">
                  {requestorName}
                </p>
              </div>

              {/* Justification */}
              {arrangement.discount_justification && (
                <div className="pt-4 border-t border-gray-200">
                  <label className="text-sm font-medium text-gray-600 flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Justification
                  </label>
                  <p className="text-sm text-gray-700 mt-1 bg-gray-50 p-3 rounded-md">
                    {arrangement.discount_justification}
                  </p>
                </div>
              )}

              {/* Discount Tier & Eligibility */}
              {(arrangement.discount_tier || arrangement.eligibility_criteria) && (
                <div className="pt-4 border-t border-gray-200 space-y-2">
                  {arrangement.discount_tier && (
                    <div>
                      <label className="text-sm font-medium text-gray-600">Discount Tier</label>
                      <Badge variant="outline" className="mt-1">
                        {arrangement.discount_tier}
                      </Badge>
                    </div>
                  )}
                  {arrangement.eligibility_criteria && (
                    <div>
                      <label className="text-sm font-medium text-gray-600">Eligibility Criteria</label>
                      <p className="text-sm text-gray-700 mt-1">{arrangement.eligibility_criteria}</p>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Approval Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              {isLead ? 'Endorsement Notes' : 'Approval Notes'}
            </label>
            <Textarea
              value={approvalNotes}
              onChange={(e) => setApprovalNotes(e.target.value)}
              placeholder="Add notes about your decision (optional)..."
              rows={4}
              className="w-full"
              disabled={isLoading}
            />
          </div>

          {/* Action Confirmation */}
          {actionType && (
            <Card className={actionType === 'approve' ? 'bg-green/10 border-green/20' : 'bg-red/10 border-red/20'}>
              <CardContent className="pt-6">
                <p className="text-sm font-medium text-gray-700">
                  {actionType === 'approve'
                    ? isLead
                      ? 'Are you sure you want to endorse this arrangement? It will be sent to the Cluster Head for final approval.'
                      : 'Are you sure you want to approve this arrangement?'
                    : 'Are you sure you want to reject this arrangement?'}
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between p-6 border-t border-gray-200 shrink-0 bg-gray-50">
          <Button
            variant="outline"
            onClick={handleRequestMoreInfo}
            disabled={isLoading}
          >
            <MessageSquare className="h-4 w-4 mr-2" />
            Request More Info
          </Button>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
            >
              Cancel
            </Button>
            {!actionType ? (
              <>
                <Button
                  variant="destructive"
                  onClick={handleRejectClick}
                  disabled={isLoading}
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Reject
                </Button>
                <Button
                  variant="default"
                  onClick={handleApproveClick}
                  disabled={isLoading}
                  className="bg-green hover:bg-green/90 text-white"
                >
                  <Check className="h-4 w-4 mr-2" />
                  {isLead ? 'Endorse' : 'Approve'}
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="outline"
                  onClick={() => setActionType(null)}
                  disabled={isLoading}
                >
                  Back
                </Button>
                <Button
                  variant={actionType === 'approve' ? 'default' : 'destructive'}
                  onClick={handleConfirm}
                  disabled={isLoading}
                  className={actionType === 'approve' ? 'bg-green hover:bg-green/90 text-white' : ''}
                >
                  {isLoading ? (
                    'Processing...'
                  ) : (
                    <>
                      {actionType === 'approve' ? (
                        <>
                          <Check className="h-4 w-4 mr-2" />
                          {isLead ? 'Confirm Endorse' : 'Confirm Approve'}
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4 mr-2" />
                          Confirm Reject
                        </>
                      )}
                    </>
                  )}
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

