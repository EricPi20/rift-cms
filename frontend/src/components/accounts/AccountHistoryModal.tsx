import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { mockApi } from '@/api/mockApi'
import { formatCurrency, formatDate } from '@/lib/formatters'
import type { Account, AccountStatistics, PTP, PaymentArrangement } from '@/types'
import { X, TrendingUp, DollarSign, FileText, CreditCard } from 'lucide-react'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

interface AccountHistoryModalProps {
  isOpen: boolean
  onClose: () => void
  faid: string
  accountName?: string
}

type TabValue = 'financial' | 'ptps' | 'settlements'

const tabs: { value: TabValue; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { value: 'financial', label: 'Financial History', icon: DollarSign },
  { value: 'ptps', label: 'PTP History', icon: FileText },
  { value: 'settlements', label: 'Settlement History', icon: CreditCard },
]

/**
 * Format currency for chart display (abbreviated)
 */
function formatChartCurrency(value: number): string {
  if (value >= 1000000) {
    return `₱${(value / 1000000).toFixed(1)}M`
  }
  if (value >= 1000) {
    return `₱${(value / 1000).toFixed(0)}K`
  }
  return `₱${value.toFixed(0)}`
}

/**
 * Get PTP status badge color
 */
function getPTPStatusBadgeColor(status: string): string {
  const colors: Record<string, string> = {
    PENDING: 'bg-amber/10 text-amber border-amber/20',
    KEPT: 'bg-green/10 text-green border-green/20',
    BROKEN: 'bg-red/10 text-red border-red/20',
    PARTIAL: 'bg-cyan/10 text-cyan border-cyan/20',
  }
  return colors[status] || 'bg-gray-100 text-gray-700'
}

/**
 * Get arrangement status badge color
 */
function getArrangementStatusBadgeColor(status: string): string {
  const colors: Record<string, string> = {
    PENDING: 'bg-amber/10 text-amber border-amber/20',
    APPROVED: 'bg-green/10 text-green border-green/20',
    ACTIVE: 'bg-cyan/10 text-cyan border-cyan/20',
    COMPLETED: 'bg-green/10 text-green border-green/20',
    DEFAULTED: 'bg-red/10 text-red border-red/20',
    CANCELLED: 'bg-gray-100 text-gray-700',
  }
  return colors[status] || 'bg-gray-100 text-gray-700'
}

export function AccountHistoryModal({ isOpen, onClose, faid, accountName }: AccountHistoryModalProps) {
  const [activeTab, setActiveTab] = useState<TabValue>('financial')

  // Fetch account details
  const { data: account } = useQuery({
    queryKey: ['account', faid],
    queryFn: () => mockApi.accounts.getById(faid),
    enabled: isOpen && !!faid,
  })

  // Fetch account statistics (historical AR, billed, payments)
  const { data: accountStats, isLoading: isLoadingStats } = useQuery({
    queryKey: ['accountStatistics', faid],
    queryFn: () => mockApi.accounts.getStatistics(faid),
    enabled: isOpen && !!faid && activeTab === 'financial',
  })

  // Fetch PTPs
  const { data: ptps, isLoading: isLoadingPtps } = useQuery({
    queryKey: ['ptps', 'account', faid],
    queryFn: () => mockApi.ptps.getByAccount(faid),
    enabled: isOpen && !!faid && activeTab === 'ptps',
  })

  // Fetch settlements (arrangements with type SETTLEMENT)
  const { data: settlements, isLoading: isLoadingSettlements } = useQuery({
    queryKey: ['settlements', 'account', faid],
    queryFn: async () => {
      const allArrangements = await mockApi.arrangements.getAll({ faid })
      return allArrangements.filter((arr) => arr.arrangement_type === 'SETTLEMENT')
    },
    enabled: isOpen && !!faid && activeTab === 'settlements',
  })

  if (!isOpen) return null

  const displayAccountName = accountName || account?.accountName || faid

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-xl w-full max-w-6xl mx-4 max-h-[90vh] overflow-hidden z-50 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 shrink-0">
          <div>
            <h2 className="text-2xl font-semibold text-navy">Account History</h2>
            <p className="text-sm text-gray-600 mt-1">
              {displayAccountName} ({faid})
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 px-6 pt-4 border-b border-gray-200 shrink-0">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.value
            return (
              <button
                key={tab.value}
                onClick={() => setActiveTab(tab.value)}
                className={`
                  flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors
                  ${isActive
                    ? 'text-cyan border-b-2 border-cyan'
                    : 'text-gray-600 hover:text-navy'
                  }
                `}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Content - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Financial History Tab */}
          {activeTab === 'financial' && (
            <div className="space-y-6">
              {isLoadingStats ? (
                <div className="text-center py-12">
                  <p className="text-gray-600">Loading financial history...</p>
                </div>
              ) : accountStats ? (
                <>
                  {/* Historical AR Chart */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg font-semibold text-navy flex items-center gap-2">
                        <TrendingUp className="h-5 w-5" />
                        Historical Accounts Receivable (Last 12 Months)
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={accountStats.historicalAR}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis
                            dataKey="month"
                            tickFormatter={(value) => {
                              const [year, month] = value.split('-')
                              return `${month}/${year.slice(2)}`
                            }}
                          />
                          <YAxis tickFormatter={formatChartCurrency} />
                          <Tooltip
                            formatter={(value: number) => formatCurrency(value)}
                            labelFormatter={(label) => {
                              const [year, month] = label.split('-')
                              const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
                              return `${monthNames[parseInt(month) - 1]} ${year}`
                            }}
                          />
                          <Legend />
                          <Line
                            type="monotone"
                            dataKey="value"
                            name="AR Balance"
                            stroke="#1E3A5F"
                            strokeWidth={2}
                            dot={{ r: 4 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>

                  {/* Historical Billed Amount Chart */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg font-semibold text-navy flex items-center gap-2">
                        <DollarSign className="h-5 w-5" />
                        Historical Billed Amount (Last 12 Months)
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={accountStats.historicalBilled}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis
                            dataKey="month"
                            tickFormatter={(value) => {
                              const [year, month] = value.split('-')
                              return `${month}/${year.slice(2)}`
                            }}
                          />
                          <YAxis tickFormatter={formatChartCurrency} />
                          <Tooltip
                            formatter={(value: number) => formatCurrency(value)}
                            labelFormatter={(label) => {
                              const [year, month] = label.split('-')
                              const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
                              return `${monthNames[parseInt(month) - 1]} ${year}`
                            }}
                          />
                          <Legend />
                          <Bar
                            dataKey="value"
                            name="Billed Amount"
                            fill="#4ABFED"
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>

                  {/* Historical Payments Chart */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg font-semibold text-navy flex items-center gap-2">
                        <DollarSign className="h-5 w-5" />
                        Payment History (Last 12 Months)
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={accountStats.historicalPayments}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis
                            dataKey="month"
                            tickFormatter={(value) => {
                              const [year, month] = value.split('-')
                              return `${month}/${year.slice(2)}`
                            }}
                          />
                          <YAxis tickFormatter={formatChartCurrency} />
                          <Tooltip
                            formatter={(value: number) => formatCurrency(value)}
                            labelFormatter={(label) => {
                              const [year, month] = label.split('-')
                              const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
                              return `${monthNames[parseInt(month) - 1]} ${year}`
                            }}
                          />
                          <Legend />
                          <Bar
                            dataKey="value"
                            name="Payments"
                            fill="#10B981"
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                </>
              ) : (
                <div className="text-center py-12">
                  <p className="text-gray-600">No financial history available</p>
                </div>
              )}
            </div>
          )}

          {/* PTP History Tab */}
          {activeTab === 'ptps' && (
            <div className="space-y-4">
              {isLoadingPtps ? (
                <div className="text-center py-12">
                  <p className="text-gray-600">Loading PTP history...</p>
                </div>
              ) : ptps && ptps.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                          PTP ID
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                          Promised Amount
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                          Promised Date
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                          Status
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                          Actual Amount
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                          Actual Date
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                          Created Date
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {ptps
                        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                        .map((ptp) => (
                          <tr key={ptp.ptp_id} className="hover:bg-gray-50">
                            <td className="px-4 py-4 whitespace-nowrap text-sm font-semibold text-navy">
                              #{ptp.ptp_id}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm font-semibold text-navy">
                              {formatCurrency(ptp.promised_amount)}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">
                              {formatDate(ptp.promised_date)}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap">
                              <Badge className={getPTPStatusBadgeColor(ptp.status)}>
                                {ptp.status}
                              </Badge>
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">
                              {ptp.actual_amount ? formatCurrency(ptp.actual_amount) : '—'}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">
                              {ptp.actual_date ? formatDate(ptp.actual_date) : '—'}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">
                              {formatDate(ptp.created_at)}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className="text-gray-600">No PTP history available</p>
                </div>
              )}
            </div>
          )}

          {/* Settlement History Tab */}
          {activeTab === 'settlements' && (
            <div className="space-y-4">
              {isLoadingSettlements ? (
                <div className="text-center py-12">
                  <p className="text-gray-600">Loading settlement history...</p>
                </div>
              ) : settlements && settlements.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                          Arrangement ID
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                          Total Amount
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                          Discount Amount
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                          Start Date
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                          End Date
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                          Status
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                          Created Date
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {settlements
                        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                        .map((settlement) => (
                          <tr key={settlement.arrangement_id} className="hover:bg-gray-50">
                            <td className="px-4 py-4 whitespace-nowrap text-sm font-semibold text-navy">
                              {settlement.arrangement_id}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm font-semibold text-navy">
                              {formatCurrency(settlement.total_amount)}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">
                              {settlement.discount_amount ? formatCurrency(settlement.discount_amount) : '—'}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">
                              {formatDate(settlement.start_date)}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">
                              {formatDate(settlement.end_date)}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap">
                              <Badge className={getArrangementStatusBadgeColor(settlement.status)}>
                                {settlement.status}
                              </Badge>
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">
                              {formatDate(settlement.created_at)}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className="text-gray-600">No settlement history available</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

