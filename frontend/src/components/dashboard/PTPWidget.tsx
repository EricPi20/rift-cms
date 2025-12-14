import { useState, useMemo } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { mockApi } from '@/api/mockApi'
import { useToast } from '@/hooks/useToast'
import { formatCurrency, formatPercent } from '@/lib/formatters'
import { UpdatePTPStatusModal } from '@/components/ptp/UpdatePTPStatusModal'
import type { PTP } from '@/types'
import {
  Calendar,
  Clock,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  XCircle,
} from 'lucide-react'

interface PTPWidgetProps {
  userId: number
  userRole: 'ANALYST' | 'LEAD'
}

export function PTPWidget({ userId, userRole }: PTPWidgetProps) {
  const queryClient = useQueryClient()
  const { showToast } = useToast()
  const [selectedPTP, setSelectedPTP] = useState<PTP | null>(null)
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false)

  // Fetch PTPs based on user role
  const { data: ptps, isLoading } = useQuery({
    queryKey: ['ptps', 'dashboard', userId, userRole],
    queryFn: async () => {
      if (userRole === 'ANALYST') {
        return await mockApi.ptps.getByCollector(String(userId))
      } else {
        // For LEAD, get all PTPs from team analysts
        // We'll need to get team analysts first, then their PTPs
        const pending = await mockApi.ptps.getPending()
        const dueToday = await mockApi.ptps.getDueToday()
        // Combine and deduplicate
        const ptpMap = new Map<string, PTP>()
        ;[...pending, ...dueToday].forEach((ptp) => {
          ptpMap.set(ptp.ptp_id, ptp)
        })
        return Array.from(ptpMap.values())
      }
    },
  })

  // Calculate summary metrics
  const summary = useMemo(() => {
    if (!ptps) {
      return {
        dueTodayCount: 0,
        pendingCount: 0,
        pendingTotalAmount: 0,
        keptRate: 0,
        keptRateTrend: 'up' as 'up' | 'down' | 'neutral',
      }
    }

    const today = new Date().toISOString().split('T')[0]
    const dueToday = ptps.filter(
      (ptp) => ptp.promised_date === today && ptp.status === 'PENDING'
    )
    const pending = ptps.filter((ptp) => ptp.status === 'PENDING')
    const kept = ptps.filter((ptp) => ptp.status === 'KEPT')
    const broken = ptps.filter((ptp) => ptp.status === 'BROKEN')
    const totalResolved = kept.length + broken.length
    const keptRate = totalResolved > 0 ? (kept.length / totalResolved) * 100 : 0

    // Mock trend (in real app, compare with previous period)
    const keptRateTrend: 'up' | 'down' | 'neutral' = keptRate >= 70 ? 'up' : keptRate >= 50 ? 'neutral' : 'down'

    return {
      dueTodayCount: dueToday.length,
      pendingCount: pending.length,
      pendingTotalAmount: pending.reduce((sum, ptp) => sum + ptp.promised_amount, 0),
      keptRate,
      keptRateTrend,
    }
  }, [ptps])

  // Get PTPs due today
  const ptpsDueToday = useMemo(() => {
    if (!ptps) return []
    const today = new Date().toISOString().split('T')[0]
    return ptps.filter(
      (ptp) => ptp.promised_date === today && ptp.status === 'PENDING'
    )
  }, [ptps])

  // Get at-risk PTPs (break probability > 60%)
  const atRiskPtps = useMemo(() => {
    if (!ptps) return []
    return ptps.filter(
      (ptp) => ptp.status === 'PENDING' && ptp.break_probability > 60
    )
  }, [ptps])

  // Fetch account names for PTPs
  const uniqueFaids = useMemo(() => {
    if (!ptps) return []
    const allFaids = [
      ...ptpsDueToday.map((ptp) => ptp.faid),
      ...atRiskPtps.map((ptp) => ptp.faid),
    ]
    return Array.from(new Set(allFaids))
  }, [ptpsDueToday, atRiskPtps])

  const { data: accountNames } = useQuery({
    queryKey: ['accountNames', uniqueFaids],
    queryFn: async () => {
      const names: Record<string, string> = {}
      await Promise.all(
        uniqueFaids.map(async (faid) => {
          const account = await mockApi.accounts.getById(faid)
          names[faid] = account?.accountName || faid
        })
      )
      return names
    },
    enabled: uniqueFaids.length > 0,
  })

  // Quick action: Mark as Kept
  const handleMarkAsKept = async (ptp: PTP) => {
    try {
      const today = new Date().toISOString().split('T')[0]
      await mockApi.ptps.updateStatus(ptp.ptp_id, 'KEPT', ptp.promised_amount, today)
      showToast('PTP marked as kept successfully!', 'success')
      queryClient.invalidateQueries({ queryKey: ['ptps'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    } catch (error) {
      console.error('Error marking PTP as kept:', error)
      showToast('Failed to update PTP status', 'error')
    }
  }

  // Quick action: Mark as Broken
  const handleMarkAsBroken = async (ptp: PTP) => {
    try {
      await mockApi.ptps.updateStatus(ptp.ptp_id, 'BROKEN')
      showToast('PTP marked as broken', 'success')
      queryClient.invalidateQueries({ queryKey: ['ptps'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    } catch (error) {
      console.error('Error marking PTP as broken:', error)
      showToast('Failed to update PTP status', 'error')
    }
  }

  // Open update modal
  const handleOpenModal = (ptp: PTP) => {
    setSelectedPTP(ptp)
    setIsUpdateModalOpen(true)
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>PTP Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">Loading PTP data...</div>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-cyan" />
            PTP Overview
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* PTPs Due Today */}
            <div className="bg-amber/10 border border-amber/20 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-600">Due Today</span>
                <Calendar className="h-4 w-4 text-amber" />
              </div>
              <div className="text-2xl font-bold text-navy">{summary.dueTodayCount}</div>
              <div className="text-xs text-gray-500 mt-1">PTPs due today</div>
            </div>

            {/* Pending PTPs */}
            <div className="bg-yellow/10 border border-yellow/20 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-600">Pending</span>
                <Clock className="h-4 w-4 text-yellow" />
              </div>
              <div className="text-2xl font-bold text-navy">{summary.pendingCount}</div>
              <div className="text-xs text-gray-500 mt-1">
                {formatCurrency(summary.pendingTotalAmount)} total
              </div>
            </div>

            {/* PTP Kept Rate */}
            <div className="bg-green/10 border border-green/20 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-600">Kept Rate</span>
                {summary.keptRateTrend === 'up' ? (
                  <TrendingUp className="h-4 w-4 text-green" />
                ) : summary.keptRateTrend === 'down' ? (
                  <TrendingDown className="h-4 w-4 text-red" />
                ) : (
                  <div className="h-4 w-4" />
                )}
              </div>
              <div className="text-2xl font-bold text-navy">
                {formatPercent(summary.keptRate)}
              </div>
              <div className="text-xs text-gray-500 mt-1">PTP fulfillment rate</div>
            </div>
          </div>

          {/* Due Today List */}
          {ptpsDueToday.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-navy mb-3 flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Due Today ({ptpsDueToday.length})
              </h3>
              <div className="space-y-2">
                {ptpsDueToday.map((ptp) => {
                  const accountName = accountNames?.[ptp.faid] || ptp.faid
                  return (
                    <div
                      key={ptp.ptp_id}
                      className="flex items-center justify-between p-3 bg-amber/5 border border-amber/20 rounded-lg hover:bg-amber/10 transition-colors cursor-pointer"
                      onClick={() => handleOpenModal(ptp)}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium text-navy">
                            {accountName}
                          </span>
                          <Badge variant="outline" className="bg-amber/10 text-amber border-amber/20 text-xs">
                            Due Today
                          </Badge>
                        </div>
                        <div className="text-sm text-gray-600">
                          {formatCurrency(ptp.promised_amount)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 ml-4" onClick={(e) => e.stopPropagation()}>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs bg-green/10 hover:bg-green/20 border-green/20 text-green"
                          onClick={() => handleMarkAsKept(ptp)}
                        >
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          Kept
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs bg-red/10 hover:bg-red/20 border-red/20 text-red"
                          onClick={() => handleMarkAsBroken(ptp)}
                        >
                          <XCircle className="h-3 w-3 mr-1" />
                          Broken
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* At-Risk PTPs */}
          {atRiskPtps.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-navy mb-3 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber" />
                At-Risk PTPs ({atRiskPtps.length})
              </h3>
              <div className="space-y-2">
                {atRiskPtps.map((ptp) => {
                  const accountName = accountNames?.[ptp.faid] || ptp.faid
                  return (
                    <div
                      key={ptp.ptp_id}
                      className="flex items-center justify-between p-3 bg-red/5 border border-red/20 rounded-lg hover:bg-red/10 transition-colors cursor-pointer"
                      onClick={() => handleOpenModal(ptp)}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <AlertTriangle className="h-4 w-4 text-amber flex-shrink-0" />
                          <span className="text-sm font-medium text-navy">
                            {accountName}
                          </span>
                          <Badge
                            variant="outline"
                            className="bg-red/10 text-red border-red/20 text-xs"
                          >
                            {ptp.break_probability}% risk
                          </Badge>
                        </div>
                        <div className="text-sm text-gray-600">
                          {formatCurrency(ptp.promised_amount)} • Due{' '}
                          {new Date(ptp.promised_date).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Empty State */}
          {ptpsDueToday.length === 0 && atRiskPtps.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <Calendar className="h-12 w-12 mx-auto mb-3 text-gray-400" />
              <p className="text-sm">No PTPs due today or at risk</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Update PTP Status Modal */}
      {selectedPTP && (
        <UpdatePTPStatusModal
          isOpen={isUpdateModalOpen}
          onClose={() => {
            setIsUpdateModalOpen(false)
            setSelectedPTP(null)
          }}
          ptp={selectedPTP}
        />
      )}
    </>
  )
}

