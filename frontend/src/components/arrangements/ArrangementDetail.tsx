import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { mockApi } from '@/api/mockApi'
import { formatCurrency, formatPercent } from '@/lib/formatters'
import { useToast } from '@/hooks/useToast'
import { useAuthStore } from '@/store/authStore'
import type { PaymentArrangement, ArrangementStatus, AccountStatistics } from '@/types'
import { 
  ArrowLeft, 
  CheckCircle2, 
  XCircle, 
  Calendar, 
  User,
  FileText,
  Printer,
  DollarSign,
  CreditCard,
  Receipt,
  TrendingUp,
  BarChart3
} from 'lucide-react'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { RecordPaymentModal } from './RecordPaymentModal'

interface ArrangementDetailProps {
  arrangementId: string
  onBack?: () => void
}

/**
 * Get status badge styling
 */
function getStatusBadgeStyle(status: ArrangementStatus): string {
  const styles: Record<ArrangementStatus, string> = {
    DRAFT: 'bg-gray-200 text-gray-700',
    PENDING_ENDORSEMENT: 'bg-amber text-white',
    PENDING_APPROVAL: 'bg-yellow text-white',
    ACTIVE: 'bg-green text-white',
    COMPLETED: 'bg-cyan text-white',
    DEFAULTED: 'bg-red text-white',
    CANCELLED: 'bg-gray-200 text-gray-700 line-through',
  }
  return styles[status] || 'bg-gray-200 text-gray-700'
}

/**
 * Get arrangement type badge styling
 */
function getTypeBadgeStyle(type: string): string {
  const styles: Record<string, string> = {
    DISCOUNT: 'bg-green/10 text-green border-green/20',
    INSTALLMENT: 'bg-cyan/10 text-cyan border-cyan/20',
    RESTRUCTURE: 'bg-navy/10 text-navy border-navy/20',
    SETTLEMENT: 'bg-amber/10 text-amber border-amber/20',
  }
  return styles[type] || 'bg-gray-100 text-gray-700'
}

/**
 * Get payment status badge styling
 */
function getPaymentStatusBadgeStyle(status: string): string {
  const styles: Record<string, string> = {
    PENDING: 'bg-yellow/10 text-amber border-yellow/20',
    PAID: 'bg-green/10 text-green border-green/20',
    OVERDUE: 'bg-red/10 text-red border-red/20',
  }
  return styles[status] || 'bg-gray-100 text-gray-700'
}

/**
 * Format date for display
 */
function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

/**
 * Format date for display (short format)
 */
function formatDateShort(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

/**
 * Format currency for chart display (abbreviated)
 */
function formatChartCurrency(value: number): string {
  if (value >= 1000000) {
    return `₱${(value / 1000000).toFixed(1)}M`
  }
  if (value >= 1000) {
    return `₱${(value / 1000).toFixed(1)}K`
  }
  return `₱${value.toFixed(0)}`
}

export function ArrangementDetail({ arrangementId, onBack }: ArrangementDetailProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { showToast } = useToast()
  const currentUser = useAuthStore((state) => state.currentUser)
  const [isRecordPaymentModalOpen, setIsRecordPaymentModalOpen] = useState(false)
  
  // Check if user is a collection lead (LEAD role)
  const isLead = currentUser?.role === 'LEAD'

  // Fetch arrangement
  const { data: arrangement, isLoading: isLoadingArrangement } = useQuery({
    queryKey: ['arrangement', arrangementId],
    queryFn: () => mockApi.arrangements.getById(arrangementId),
    enabled: !!arrangementId,
  })

  // Fetch account
  const { data: account } = useQuery({
    queryKey: ['account', arrangement?.faid, currentUser?.id],
    queryFn: () => {
      if (!arrangement?.faid) return null
      if (!currentUser) return null
      return mockApi.accounts.getById(arrangement.faid, currentUser)
    },
    enabled: !!arrangement?.faid && !!currentUser,
  })

  // Get list of FAIDs (use faids array if available, otherwise fallback to single faid)
  const faidsList = arrangement?.faids && arrangement.faids.length > 0 
    ? arrangement.faids 
    : (arrangement?.faid ? [arrangement.faid] : [])

  // Fetch all accounts for the FAIDs list
  const { data: accountsMap } = useQuery({
    queryKey: ['accounts', faidsList, currentUser?.id],
    queryFn: async () => {
      if (!currentUser) return {}
      const map: Record<string, { accountName: string; faid: string }> = {}
      await Promise.all(
        faidsList.map(async (faid) => {
          const acc = await mockApi.accounts.getById(faid, currentUser)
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
    enabled: faidsList.length > 0 && !!currentUser,
  })

  // Fetch created by user
  const extractUserId = (userId: string | undefined): string | null => {
    if (!userId) return null
    if (/^\d+$/.test(userId)) return userId
    const match = userId.match(/\d+/)
    return match ? match[0] : null
  }

  const createdByUserId = extractUserId(arrangement?.created_by)
  const { data: createdByUser } = useQuery({
    queryKey: ['user', createdByUserId],
    queryFn: () => {
      if (!createdByUserId) return null
      return mockApi.users.getById(createdByUserId)
    },
    enabled: !!createdByUserId,
  })

  // Fetch approved by user
  const approvedByUserId = extractUserId(arrangement?.approved_by)
  const { data: approvedByUser } = useQuery({
    queryKey: ['user', approvedByUserId],
    queryFn: () => {
      if (!approvedByUserId) return null
      return mockApi.users.getById(approvedByUserId)
    },
    enabled: !!approvedByUserId,
  })

  // Fetch received by user
  const receivedByUserId = extractUserId(arrangement?.received_by)
  const { data: receivedByUser } = useQuery({
    queryKey: ['user', receivedByUserId],
    queryFn: () => {
      if (!receivedByUserId) return null
      return mockApi.users.getById(receivedByUserId)
    },
    enabled: !!receivedByUserId,
  })

  // Fetch account statistics (only for LEAD role)
  const { data: accountStats, isLoading: isLoadingStats } = useQuery({
    queryKey: ['accountStatistics', arrangement?.faid],
    queryFn: () => {
      if (!arrangement?.faid) return null
      return mockApi.accounts.getStatistics(arrangement.faid)
    },
    enabled: !!arrangement?.faid && isLead,
  })

  // Cancel arrangement mutation
  const cancelMutation = useMutation({
    mutationFn: (id: string) => mockApi.arrangements.cancel(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['arrangement', arrangementId] })
      queryClient.invalidateQueries({ queryKey: ['arrangements'] })
      showToast('Arrangement cancelled successfully', 'success')
    },
    onError: (error) => {
      showToast(
        error instanceof Error ? error.message : 'Failed to cancel arrangement',
        'error'
      )
    },
  })

  if (isLoadingArrangement) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12 text-gray-500">Loading arrangement details...</div>
        </div>
      </div>
    )
  }

  if (!arrangement) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <p className="text-lg font-medium text-gray-700 mb-2">Arrangement not found</p>
            <Button onClick={() => navigate('/arrangements')} variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Arrangements
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // Calculate values for discount arrangements
  const originalAmount = arrangement.original_amount || (arrangement.total_amount + (arrangement.discount_amount || 0))
  const discountAmount = arrangement.discount_amount || 0
  const finalAmount = arrangement.total_amount
  const discountPercentage = arrangement.discount_percentage || (originalAmount > 0 ? (discountAmount / originalAmount) * 100 : 0)
  const paymentDueDate = arrangement.payment_due_date || arrangement.end_date
  const paymentStatus = arrangement.payment_status || (arrangement.status === 'COMPLETED' ? 'PAID' : arrangement.status === 'ACTIVE' ? 'PENDING' : 'PENDING')

  // Check if arrangement can be cancelled
  const canCancel = arrangement.status === 'DRAFT' || arrangement.status === 'PENDING_ENDORSEMENT' || arrangement.status === 'PENDING_APPROVAL'
  
  // Check if payment can be recorded
  const canRecordPayment = (arrangement.status === 'ACTIVE' || arrangement.status === 'APPROVED') && paymentStatus !== 'PAID'

  const handleRecordPayment = () => {
    setIsRecordPaymentModalOpen(true)
  }

  const handlePaymentRecorded = () => {
    queryClient.invalidateQueries({ queryKey: ['arrangement', arrangementId] })
    setIsRecordPaymentModalOpen(false)
  }

  const handleCancel = () => {
    if (window.confirm(`Are you sure you want to cancel arrangement ${arrangement.arrangement_id}?`)) {
      cancelMutation.mutate(arrangement.arrangement_id)
    }
  }

  const handlePrintDiscountLetter = () => {
    // TODO: Implement print discount letter functionality
    showToast('Print discount letter functionality coming soon', 'info')
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Section */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-start justify-between mb-6">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-4">
                  {onBack ? (
                    <Button variant="ghost" size="icon" onClick={onBack}>
                      <ArrowLeft className="h-5 w-5" />
                    </Button>
                  ) : (
                    <Button variant="ghost" size="icon" onClick={() => navigate('/arrangements')}>
                      <ArrowLeft className="h-5 w-5" />
                    </Button>
                  )}
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <h1 className="text-2xl font-bold text-navy">
                        Arrangement #{arrangement.arrangement_id}
                      </h1>
                      <Badge className={getStatusBadgeStyle(arrangement.status)}>
                        {arrangement.status.replace('_', ' ')}
                      </Badge>
                      <Badge variant="outline" className={getTypeBadgeStyle(arrangement.arrangement_type)}>
                        {arrangement.arrangement_type}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600">
                      <Link
                        to={`/accounts/${arrangement.faid}`}
                        className="text-cyan hover:text-cyan/80 font-medium flex items-center gap-1"
                      >
                        {account?.accountName || arrangement.faid}
                      </Link>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-gray-400" />
                    <span>
                      Created by{' '}
                      <span className="font-medium text-gray-900">
                        {createdByUser?.full_name || arrangement.created_by}
                      </span>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    <span>Created on {formatDate(arrangement.created_at)}</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* FAIDs List Section - Show when multiple FAIDs are included */}
        {faidsList.length > 1 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg text-navy">Accounts Included in This Arrangement</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <p className="text-sm text-gray-600 mb-4">
                  This payment arrangement includes the following {faidsList.length} account{faidsList.length > 1 ? 's' : ''}:
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {faidsList.map((faid) => {
                    const accountInfo = accountsMap?.[faid]
                    return (
                      <div
                        key={faid}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200 hover:border-cyan transition-colors"
                      >
                        <div className="flex-1">
                          <Link
                            to={`/accounts/${faid}`}
                            className="text-cyan hover:text-cyan/80 font-medium block"
                          >
                            {accountInfo?.accountName || faid}
                          </Link>
                          <span className="text-sm text-gray-500 font-mono">{faid}</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Terms Summary Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg text-navy">Terms Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div>
                <div className="text-sm text-gray-600 mb-1">Original Amount</div>
                <div className="text-2xl font-bold text-navy">
                  {formatCurrency(originalAmount)}
                </div>
                <div className="text-xs text-gray-500 mt-1">Total overdue before discount</div>
              </div>
              <div>
                <div className="text-sm text-gray-600 mb-1">Discount Percentage</div>
                <div className="text-2xl font-bold text-green">
                  {formatPercent(discountPercentage)}
                </div>
                <div className="text-xs text-gray-500 mt-1">Applied discount</div>
              </div>
              <div>
                <div className="text-sm text-gray-600 mb-1">Discount Amount</div>
                <div className="text-2xl font-bold text-green">
                  {formatCurrency(discountAmount)}
                </div>
                <div className="text-xs text-gray-500 mt-1">Peso value of discount</div>
              </div>
              <div>
                <div className="text-sm text-gray-600 mb-1">Final Amount to Pay</div>
                <div className="text-2xl font-bold text-navy">
                  {formatCurrency(finalAmount)}
                </div>
                <div className="text-xs text-gray-500 mt-1">After discount</div>
              </div>
              <div>
                <div className="text-sm text-gray-600 mb-1">Payment Due Date</div>
                <div className="text-2xl font-bold text-navy">
                  {formatDateShort(paymentDueDate)}
                </div>
                <div className="text-xs text-gray-500 mt-1">Payment deadline</div>
              </div>
              <div>
                <div className="text-sm text-gray-600 mb-1">Payment Status</div>
                <div className="mt-2">
                  <Badge variant="outline" className={getPaymentStatusBadgeStyle(paymentStatus)}>
                    {paymentStatus}
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Discount Details Section */}
        {arrangement.arrangement_type === 'DISCOUNT' && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg text-navy">Discount Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <div className="text-sm font-medium text-gray-700 mb-1">Discount Tier Applied</div>
                    <div className="text-lg font-semibold text-green">
                      {arrangement.discount_tier || formatPercent(discountPercentage)}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm font-medium text-gray-700 mb-1">Validity Period</div>
                    <div className="text-lg font-semibold text-navy">
                      {arrangement.validity_period ? formatDateShort(arrangement.validity_period) : formatDateShort(paymentDueDate)}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">Offer valid until</div>
                  </div>
                </div>
                {arrangement.eligibility_criteria && (
                  <div>
                    <div className="text-sm font-medium text-gray-700 mb-2">Eligibility Criteria Met</div>
                    <div className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3">
                      {arrangement.eligibility_criteria}
                    </div>
                  </div>
                )}
                {arrangement.conditions && (
                  <div>
                    <div className="text-sm font-medium text-gray-700 mb-2">Conditions</div>
                    <div className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3">
                      {arrangement.conditions}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Payment Record Section */}
        {arrangement.payment_date && arrangement.payment_status === 'PAID' && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg text-navy">Payment Record</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <div className="text-sm text-gray-600 mb-1">Payment Date</div>
                  <div className="text-lg font-semibold text-navy">
                    {formatDate(arrangement.payment_date)}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-gray-600 mb-1">Payment Amount</div>
                  <div className="text-lg font-semibold text-green">
                    {formatCurrency(arrangement.payment_amount || finalAmount)}
                  </div>
                </div>
                {arrangement.payment_reference_number && (
                  <div>
                    <div className="text-sm text-gray-600 mb-1">Payment Reference Number</div>
                    <div className="text-lg font-semibold text-navy">
                      {arrangement.payment_reference_number}
                    </div>
                  </div>
                )}
                {arrangement.payment_method && (
                  <div>
                    <div className="text-sm text-gray-600 mb-1">Payment Method</div>
                    <div className="text-lg font-semibold text-navy">
                      {arrangement.payment_method}
                    </div>
                  </div>
                )}
                {arrangement.received_by && (
                  <div>
                    <div className="text-sm text-gray-600 mb-1">Received By</div>
                    <div className="text-lg font-semibold text-navy">
                      {receivedByUser?.full_name || arrangement.received_by}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Approval Section */}
        {arrangement.approved_by && arrangement.approved_at && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg text-navy">Approval Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  {arrangement.status === 'ACTIVE' || arrangement.status === 'COMPLETED' ? (
                    <CheckCircle2 className="h-5 w-5 text-green" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red" />
                  )}
                  <div>
                    <div className="font-medium text-gray-900">
                      {arrangement.status === 'ACTIVE' || arrangement.status === 'COMPLETED'
                        ? 'Approved'
                        : 'Rejected'}{' '}
                      by{' '}
                      <span className="text-navy">
                        {approvedByUser?.full_name || arrangement.approved_by}
                      </span>
                    </div>
                    <div className="text-sm text-gray-600 mt-1">
                      {formatDate(arrangement.approved_at)}
                    </div>
                  </div>
                </div>
                {arrangement.approval_notes && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="flex items-start gap-2">
                      <FileText className="h-4 w-4 text-gray-400 mt-0.5" />
                      <div>
                        <div className="text-sm font-medium text-gray-700 mb-1">Notes</div>
                        <div className="text-sm text-gray-600">{arrangement.approval_notes}</div>
                      </div>
                    </div>
                  </div>
                )}
                {arrangement.discount_justification && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="flex items-start gap-2">
                      <FileText className="h-4 w-4 text-gray-400 mt-0.5" />
                      <div>
                        <div className="text-sm font-medium text-gray-700 mb-1">Discount Justification</div>
                        <div className="text-sm text-gray-600">{arrangement.discount_justification}</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Account Statistics Section - Only visible to LEAD role */}
        {isLead && (
          <>
            {isLoadingStats ? (
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center py-8 text-gray-500">Loading account statistics...</div>
                </CardContent>
              </Card>
            ) : accountStats ? (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg text-navy">Account Statistics for Approval Decision</CardTitle>
                  </CardHeader>
                </Card>

                {/* Historical Charts */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Historical AR Chart */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base font-semibold text-navy flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-cyan" />
                        Historical AR (Last 12 Months)
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={250}>
                        <LineChart data={accountStats.historicalAR}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis 
                            dataKey="month" 
                            tickFormatter={(value) => {
                              const date = new Date(value + '-01')
                              return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
                            }}
                          />
                          <YAxis tickFormatter={(value) => formatChartCurrency(value)} />
                          <Tooltip 
                            formatter={(value: number) => formatCurrency(value)}
                            labelFormatter={(label) => {
                              const date = new Date(label + '-01')
                              return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
                            }}
                          />
                          <Legend />
                          <Line 
                            type="monotone" 
                            dataKey="value" 
                            stroke="#4ABFED" 
                            strokeWidth={2}
                            name="AR"
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>

                  {/* Historical Billed Amount Chart */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base font-semibold text-navy flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-cyan" />
                        Historical Billed Amount (Last 12 Months)
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={accountStats.historicalBilled}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis 
                            dataKey="month" 
                            tickFormatter={(value) => {
                              const date = new Date(value + '-01')
                              return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
                            }}
                          />
                          <YAxis tickFormatter={(value) => formatChartCurrency(value)} />
                          <Tooltip 
                            formatter={(value: number) => formatCurrency(value)}
                            labelFormatter={(label) => {
                              const date = new Date(label + '-01')
                              return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
                            }}
                          />
                          <Legend />
                          <Bar dataKey="value" fill="#4ABFED" name="Billed Amount" />
                        </BarChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                </div>

                {/* Historical Payments Chart */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base font-semibold text-navy flex items-center gap-2">
                      <CreditCard className="h-4 w-4 text-cyan" />
                      Historical Payments (Last 12 Months)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={accountStats.historicalPayments}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey="month" 
                          tickFormatter={(value) => {
                            const date = new Date(value + '-01')
                            return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
                          }}
                        />
                        <YAxis tickFormatter={(value) => formatChartCurrency(value)} />
                        <Tooltip 
                          formatter={(value: number) => formatCurrency(value)}
                          labelFormatter={(label) => {
                            const date = new Date(label + '-01')
                            return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
                          }}
                        />
                        <Legend />
                        <Bar dataKey="value" fill="#10B981" name="Payments" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                {/* Account Summary Metrics */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-sm text-gray-600 mb-1">Active Accounts</div>
                      <div className="text-2xl font-bold text-navy mb-1">{accountStats.activeAccountsCount}</div>
                      <div className="text-sm text-gray-500">Total: {formatCurrency(accountStats.totalActiveAccountsAmount)}</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-sm text-gray-600 mb-1">Historic Accounts</div>
                      <div className="text-2xl font-bold text-gray-700 mb-1">{accountStats.historicAccountsCount}</div>
                      <div className="text-sm text-gray-500">Total: {formatCurrency(accountStats.totalHistoricAccountsAmount)}</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-sm text-gray-600 mb-1">Total DQ Account</div>
                      <div className="text-2xl font-bold text-red">{formatCurrency(accountStats.totalDQAccount)}</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-sm text-gray-600 mb-1">Total Accounts</div>
                      <div className="text-2xl font-bold text-navy">
                        {accountStats.activeAccountsCount + accountStats.historicAccountsCount}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Aging of AR */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base font-semibold text-navy flex items-center gap-2">
                      <BarChart3 className="h-4 w-4 text-cyan" />
                      Aging of AR
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <div className="text-sm text-gray-600 mb-2">Current to 89 DPD</div>
                        <div className="text-xl font-bold text-navy">{formatCurrency(accountStats.aging.currentTo89DPD)}</div>
                      </div>
                      <div className="p-4 bg-amber/10 rounded-lg border border-amber/20">
                        <div className="text-sm text-gray-600 mb-2">90 to 180 DPD</div>
                        <div className="text-xl font-bold text-amber">{formatCurrency(accountStats.aging.dpd90To180)}</div>
                      </div>
                      <div className="p-4 bg-amber/20 rounded-lg border border-amber/30">
                        <div className="text-sm text-gray-600 mb-2">180 to 360 DPD</div>
                        <div className="text-xl font-bold text-amber">{formatCurrency(accountStats.aging.dpd180To360)}</div>
                      </div>
                      <div className="p-4 bg-amber/30 rounded-lg border border-amber/40">
                        <div className="text-sm text-gray-600 mb-2">LOAR 1-Year</div>
                        <div className="text-xl font-bold text-amber">{formatCurrency(accountStats.aging.loar1Year)}</div>
                      </div>
                      <div className="p-4 bg-red/20 rounded-lg border border-red/30">
                        <div className="text-sm text-gray-600 mb-2">LOAR 2-Year</div>
                        <div className="text-xl font-bold text-red">{formatCurrency(accountStats.aging.loar2Year)}</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : null}
          </>
        )}

        {/* Action Buttons */}
        <div className="flex items-center gap-4">
          {canRecordPayment && (
            <Button
              variant="default"
              className="bg-cyan hover:bg-cyan/90 text-white"
              onClick={handleRecordPayment}
            >
              <DollarSign className="h-4 w-4 mr-2" />
              Record Payment
            </Button>
          )}
          <Button
            variant="outline"
            className="border-navy text-navy hover:bg-navy/10"
            onClick={handlePrintDiscountLetter}
          >
            <Printer className="h-4 w-4 mr-2" />
            Print Discount Letter
          </Button>
          {canCancel && (
            <Button
              variant="outline"
              className="border-red text-red hover:bg-red/10"
              onClick={handleCancel}
              disabled={cancelMutation.isPending}
            >
              <XCircle className="h-4 w-4 mr-2" />
              Cancel Arrangement
            </Button>
          )}
        </div>
      </div>

      {/* Record Payment Modal */}
      {arrangement && (
        <RecordPaymentModal
          isOpen={isRecordPaymentModalOpen}
          onClose={() => setIsRecordPaymentModalOpen(false)}
          arrangement={arrangement}
          onSuccess={handlePaymentRecorded}
        />
      )}
    </div>
  )
}
