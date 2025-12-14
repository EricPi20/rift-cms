import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { 
  TrendingUp, 
  TrendingDown,
  Target, 
  RefreshCw,
  Download,
  ArrowRight,
  BarChart3,
  X,
} from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { mockApi } from '@/api/mockApi'
import { useAuthStore } from '@/store/authStore'
import { formatCurrency, formatPercent } from '@/lib/formatters'
import type { Account } from '@/types'

export default function AccountManagerDashboardPage() {
  const navigate = useNavigate()
  const currentUser = useAuthStore((state) => state.currentUser)
  const [selectedBucket, setSelectedBucket] = useState<string | null>(null)

  // Early returns with visible content
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-navy mb-4">Account Manager Dashboard</h1>
          <p className="text-gray-600">Please log in to view the dashboard</p>
        </div>
      </div>
    )
  }

  if (currentUser.role !== 'ACCOUNT_MANAGER') {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-navy mb-4">Account Manager Dashboard</h1>
          <p className="text-gray-600 font-semibold text-lg mb-2">Dashboard not available</p>
          <p className="text-gray-500">This dashboard is only available for Account Managers.</p>
          <p className="text-gray-500 mt-2">Your role: {currentUser.role}</p>
        </div>
      </div>
    )
  }

  // Fetch dashboard data
  const { data: dashboardData, isLoading, error } = useQuery({
    queryKey: ['dashboard', 'accountManager', currentUser.id],
    queryFn: () => mockApi.dashboard.getAccountManagerDashboard(currentUser.id),
    enabled: !!currentUser.id,
  })

  // Safe defaults
  const kpis = dashboardData?.kpis || {
    dso: 0,
    dsoTarget: 45,
    dsoTrend: 0,
    dqRate: 0,
    dqRateTrend: 0,
    arDqRate: 0,
    arDqRateTrend: 0,
  }

  const portfolioSummary = dashboardData?.portfolioSummary || {
    active: { count: 0, balance: 0 },
    historic: { count: 0, balance: 0 },
    delinquent: { count: 0, balance: 0 },
  }

  const historicalAR = dashboardData?.historicalAR || []
  const historicalBilled = dashboardData?.historicalBilled || []
  const historicalPayment = dashboardData?.historicalPayment || []
  const agingBreakdown = dashboardData?.agingBreakdown || []
  const topDelinquentAccounts = dashboardData?.topDelinquentAccounts || []
  const topAccountsPaid = dashboardData?.topAccountsPaid || []
  const churnData = dashboardData?.churnData || {
    monthlyTrend: [],
    churn: { count: 0, arValue: 0, momChange: 0, topAccounts: [] },
    termination: { count: 0, arValue: 0, momChange: 0, topAccounts: [] },
    disconnection: { count: 0, arValue: 0, momChange: 0, topAccounts: [] },
  }

  // Debug log to verify churn data
  console.log('Churn Data:', churnData)

  // Trend indicator component
  const TrendIndicator = ({ trend }: { trend: number }) => {
    if (trend > 0) {
      return (
        <div className="flex items-center gap-1 text-red-600">
          <TrendingUp className="h-4 w-4" />
          <span className="text-sm font-medium">+{Math.abs(trend).toFixed(1)}%</span>
        </div>
      )
    } else if (trend < 0) {
      return (
        <div className="flex items-center gap-1 text-green-600">
          <TrendingDown className="h-4 w-4" />
          <span className="text-sm font-medium">{Math.abs(trend).toFixed(1)}%</span>
        </div>
      )
    }
    return <span className="text-sm text-gray-500">No change</span>
  }

  // Format month for display
  const formatMonth = (monthStr: string): string => {
    const [year, month] = monthStr.split('-')
    const date = new Date(parseInt(year), parseInt(month) - 1, 1)
    return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
  }

  // Handle refresh
  const handleRefresh = () => {
    window.location.reload()
  }

  // Handle export
  const handleExport = () => {
    // Simple CSV export
    const csvRows: string[] = []
    csvRows.push('Account Manager Portfolio Summary')
    csvRows.push(`Generated: ${new Date().toLocaleString()}`)
    csvRows.push('')
    csvRows.push('KPIs')
    csvRows.push(`DSO,${kpis.dso.toFixed(1)} days`)
    csvRows.push(`DQ Rate,${kpis.dqRate.toFixed(2)}%`)
    csvRows.push(`AR DQ Rate,${kpis.arDqRate.toFixed(2)}%`)
    
    const csvContent = csvRows.join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `account-manager-portfolio-${new Date().toISOString().split('T')[0]}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
  }

  // Get DPD range for a bucket
  const getDPDRange = (bucket: string): { min: number; max: number } => {
    if (bucket.includes('Current')) {
      return { min: 0, max: 89 }
    } else if (bucket.includes('90-180')) {
      return { min: 90, max: 180 }
    } else if (bucket.includes('180-360')) {
      return { min: 180, max: 360 }
    } else if (bucket.includes('LOAR 1-Year')) {
      return { min: 361, max: 730 }
    } else if (bucket.includes('LOAR 2-Year')) {
      return { min: 731, max: Infinity }
    }
    return { min: 0, max: Infinity }
  }

  // Fetch accounts for selected bucket
  const { data: bucketAccounts, isLoading: isLoadingBucketAccounts } = useQuery({
    queryKey: ['accounts', 'agingBucket', selectedBucket, currentUser?.id],
    queryFn: async () => {
      if (!selectedBucket || !currentUser) return { items: [], total: 0 }
      const dpdRange = getDPDRange(selectedBucket)
      const response = await mockApi.accounts.getAll(currentUser, {})
      const filtered = response.items.filter((acc: Account) => {
        const dpd = acc.daysPastDue || 0
        if (dpdRange.max === Infinity) {
          return dpd >= dpdRange.min
        }
        return dpd >= dpdRange.min && dpd <= dpdRange.max
      })
      return { items: filtered, total: filtered.length }
    },
    enabled: !!selectedBucket && !!currentUser,
  })

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-navy mb-2">Account Manager Dashboard</h1>
            <p className="text-gray-600">Portfolio metrics for your assigned accounts</p>
            {isLoading && <p className="text-sm text-cyan mt-1">Loading dashboard data...</p>}
            {error && (
              <p className="text-sm text-red-600 mt-1">
                Error: {error instanceof Error ? error.message : 'Failed to load data'}
              </p>
            )}
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isLoading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* DSO Card */}
          <Card>
            <CardHeader className="pb-2 p-4">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <Target className="h-4 w-4 text-cyan" />
                DSO
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="text-2xl font-bold text-navy mb-2">
                {kpis.dso.toFixed(1)} days
              </div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">Target: {kpis.dsoTarget} days</span>
                <TrendIndicator trend={kpis.dsoTrend} />
              </div>
              <div className="text-xs text-gray-500">
                {kpis.dso <= kpis.dsoTarget ? 'On target' : `${(kpis.dso - kpis.dsoTarget).toFixed(1)} days over target`}
              </div>
            </CardContent>
          </Card>

          {/* DQ Rate Card */}
          <Card>
            <CardHeader className="pb-2 p-4">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-cyan" />
                DQ Rate (90DPD)
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="text-2xl font-bold text-navy mb-2">
                {formatPercent(kpis.dqRate, 1)}
              </div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">Accounts past 90 days due</span>
                <TrendIndicator trend={kpis.dqRateTrend} />
              </div>
              <div className="text-xs text-gray-500">vs last month</div>
            </CardContent>
          </Card>

          {/* AR DQ Rate Card */}
          <Card>
            <CardHeader className="pb-2 p-4">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-cyan" />
                AR DQ Rate
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="text-2xl font-bold text-navy mb-2">
                {formatPercent(kpis.arDqRate, 1)}
              </div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">Delinquent AR percentage</span>
                <TrendIndicator trend={kpis.arDqRateTrend} />
              </div>
              <div className="text-xs text-gray-500">vs last month</div>
            </CardContent>
          </Card>
        </div>

        {/* Historical Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Historical AR */}
          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base font-semibold">Historical AR</CardTitle>
              <CardDescription className="text-xs">Last 12 months</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              {historicalAR.length === 0 ? (
                <div className="h-[300px] flex items-center justify-center text-gray-500">
                  <p className="text-sm">No historical AR data available</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={historicalAR} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis 
                      dataKey="month" 
                      stroke="#6b7280"
                      style={{ fontSize: '10px' }}
                      tickFormatter={formatMonth}
                    />
                    <YAxis 
                      stroke="#6b7280"
                      style={{ fontSize: '10px' }}
                      tickFormatter={(value) => `₱${(value / 1000).toFixed(0)}K`}
                    />
                    <Tooltip 
                      formatter={(value: number) => formatCurrency(value)}
                      labelFormatter={(label) => `Month: ${formatMonth(label)}`}
                      contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
                    />
                    <Bar 
                      dataKey="value" 
                      fill="#4ABFED" 
                      name="AR Balance"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Historical Billed */}
          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base font-semibold">Historical Billed Amount</CardTitle>
              <CardDescription className="text-xs">Last 12 months</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              {historicalBilled.length === 0 ? (
                <div className="h-[300px] flex items-center justify-center text-gray-500">
                  <p className="text-sm">No historical billed data available</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={historicalBilled} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis 
                      dataKey="month" 
                      stroke="#6b7280"
                      style={{ fontSize: '10px' }}
                      tickFormatter={formatMonth}
                    />
                    <YAxis 
                      stroke="#6b7280"
                      style={{ fontSize: '10px' }}
                      tickFormatter={(value) => `₱${(value / 1000).toFixed(0)}K`}
                    />
                    <Tooltip 
                      formatter={(value: number) => formatCurrency(value)}
                      labelFormatter={(label) => `Month: ${formatMonth(label)}`}
                      contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
                    />
                    <Bar 
                      dataKey="value" 
                      fill="#FFD100" 
                      name="Billed Amount"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Historical Payment */}
          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base font-semibold">Historical Payment</CardTitle>
              <CardDescription className="text-xs">Last 12 months</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              {historicalPayment.length === 0 ? (
                <div className="h-[300px] flex items-center justify-center text-gray-500">
                  <p className="text-sm">No historical payment data available</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={historicalPayment} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis 
                      dataKey="month" 
                      stroke="#6b7280"
                      style={{ fontSize: '10px' }}
                      tickFormatter={formatMonth}
                    />
                    <YAxis 
                      stroke="#6b7280"
                      style={{ fontSize: '10px' }}
                      tickFormatter={(value) => `₱${(value / 1000).toFixed(0)}K`}
                    />
                    <Tooltip 
                      formatter={(value: number) => formatCurrency(value)}
                      labelFormatter={(label) => `Month: ${formatMonth(label)}`}
                      contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
                    />
                    <Bar 
                      dataKey="value" 
                      fill="#10B981" 
                      name="Payment"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Portfolio Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base font-semibold">Active Accounts</CardTitle>
              <CardDescription className="text-xs">Currently active in portfolio</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="text-2xl font-bold text-navy mb-2">
                {portfolioSummary.active.count}
              </div>
              <div className="text-sm text-gray-600">
                {formatCurrency(portfolioSummary.active.balance)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base font-semibold">Historic Accounts</CardTitle>
              <CardDescription className="text-xs">Previously managed accounts</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="text-2xl font-bold text-navy mb-2">
                {portfolioSummary.historic.count}
              </div>
              <div className="text-sm text-gray-600">
                {formatCurrency(portfolioSummary.historic.balance)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base font-semibold">Delinquent Accounts</CardTitle>
              <CardDescription className="text-xs">Accounts requiring attention</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="text-2xl font-bold text-red-600 mb-2">
                {portfolioSummary.delinquent.count}
              </div>
              <div className="text-sm text-gray-600">
                {formatCurrency(portfolioSummary.delinquent.balance)}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Aging Breakdown */}
        {agingBreakdown.length > 0 && (
          <Card>
            <CardHeader className="pb-2 p-4">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-cyan" />
                AR Aging Distribution
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 p-4">
              <div className="grid grid-cols-5 gap-2">
                {agingBreakdown.map((bucket, idx) => (
                  <div 
                    key={idx} 
                    className="p-2 rounded border bg-gray-50 cursor-pointer hover:bg-gray-100 hover:border-cyan transition-colors"
                    onClick={() => setSelectedBucket(bucket.bucket)}
                  >
                    <div className="text-xs font-semibold text-navy mb-1.5 leading-tight">{bucket.bucket}</div>
                    <div className="space-y-1">
                      <div>
                        <div className="text-[10px] text-gray-500">Accounts</div>
                        <div className="text-xs font-semibold text-navy">{bucket.accountCount}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-gray-500">Total AR</div>
                        <div className="text-xs font-semibold text-cyan">{formatCurrency(bucket.totalAR)}</div>
                      </div>
                      <div className="pt-0.5">
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0">{formatPercent(bucket.percentageOfTotal, 1)}</Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Top Accounts Paid */}
        {topAccountsPaid.length > 0 && (
          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <TrendingUp className="h-4 w-4 text-green" />
                Top Accounts Paid This Month
              </CardTitle>
              <CardDescription className="text-xs">Companies with highest payments received this month</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-2 px-3 text-xs font-semibold text-navy">Company Name</th>
                      <th className="text-left py-2 px-3 text-xs font-semibold text-navy">FAID</th>
                      <th className="text-right py-2 px-3 text-xs font-semibold text-navy">Payment</th>
                      <th className="text-left py-2 px-3 text-xs font-semibold text-navy">Payment Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topAccountsPaid.slice(0, 5).map((account, index) => (
                      <tr
                        key={account.faid || index}
                        className="border-b border-gray-100 hover:bg-gray-50 transition-colors cursor-pointer"
                        onClick={() => navigate(`/accounts/${account.faid}`)}
                      >
                        <td className="py-2 px-3 text-sm text-gray-700 font-medium">
                          {account.companyName || 'Unknown'}
                        </td>
                        <td className="py-2 px-3 text-sm text-cyan hover:underline">
                          {account.faid}
                        </td>
                        <td className="py-2 px-3 text-sm text-right font-semibold text-navy">
                          {formatCurrency(account.payment || 0)}
                        </td>
                        <td className="py-2 px-3 text-sm text-gray-600">
                          {account.paymentDate 
                            ? new Date(account.paymentDate).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })
                            : 'N/A'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Top Delinquent Accounts */}
        {topDelinquentAccounts.length > 0 && (
          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-lg font-semibold">Top Accounts by Delinquent AR</CardTitle>
              <CardDescription className="text-xs">Sorted by delinquent AR amount (descending)</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-2 px-3 text-xs font-semibold text-gray-700">Rank</th>
                      <th className="text-left py-2 px-3 text-xs font-semibold text-gray-700">FAID</th>
                      <th className="text-left py-2 px-3 text-xs font-semibold text-gray-700">Account Name</th>
                      <th className="text-left py-2 px-3 text-xs font-semibold text-gray-700">Corporation</th>
                      <th className="text-right py-2 px-3 text-xs font-semibold text-gray-700">Delinquent AR</th>
                      <th className="text-right py-2 px-3 text-xs font-semibold text-gray-700">DPD</th>
                      <th className="text-left py-2 px-3 text-xs font-semibold text-gray-700">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topDelinquentAccounts.slice(0, 5).map((account) => (
                      <tr key={account.faid} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-2 px-3 text-sm text-gray-700">{account.rank}</td>
                        <td className="py-2 px-3 text-sm font-medium text-navy">{account.faid}</td>
                        <td className="py-2 px-3 text-sm text-gray-700">{account.accountName}</td>
                        <td className="py-2 px-3 text-sm text-gray-700">{account.corporationName}</td>
                        <td className="py-2 px-3 text-sm text-right font-semibold text-red-600">
                          {formatCurrency(account.delinquentAR)}
                        </td>
                        <td className="py-2 px-3 text-sm text-right text-gray-700">{account.dpd} days</td>
                        <td className="py-2 px-3">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => navigate(`/accounts/${account.faid}`)}
                            className="text-cyan hover:text-cyan/80 text-xs"
                          >
                            View Account
                            <ArrowRight className="h-3 w-3 ml-1" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Churn, Termination & Disconnection Section */}
        <Card>
          <CardHeader className="p-4 pb-2 bg-navy text-white rounded-t-lg">
            <CardTitle className="text-lg font-semibold text-white">Churn, Termination & Disconnection</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            {/* KPI Cards Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              {/* Churn Card */}
              <Card>
                <CardHeader className="pb-2 p-4">
                  <CardTitle className="text-sm font-medium text-gray-600">Churn</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold text-navy mb-1">
                    {churnData.churn.count}
                  </div>
                  <div className="text-sm text-gray-600 mb-2">
                    AR: {formatCurrency(churnData.churn.arValue)}
                  </div>
                  <TrendIndicator trend={churnData.churn.momChange} />
                </CardContent>
              </Card>

              {/* Termination Card */}
              <Card>
                <CardHeader className="pb-2 p-4">
                  <CardTitle className="text-sm font-medium text-gray-600">Termination</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold text-navy mb-1">
                    {churnData.termination.count}
                  </div>
                  <div className="text-sm text-gray-600 mb-2">
                    AR: {formatCurrency(churnData.termination.arValue)}
                  </div>
                  <TrendIndicator trend={churnData.termination.momChange} />
                </CardContent>
              </Card>

              {/* Disconnection Card */}
              <Card>
                <CardHeader className="pb-2 p-4">
                  <CardTitle className="text-sm font-medium text-gray-600">Disconnection</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold text-navy mb-1">
                    {churnData.disconnection.count}
                  </div>
                  <div className="text-sm text-gray-600 mb-2">
                    AR: {formatCurrency(churnData.disconnection.arValue)}
                  </div>
                  <TrendIndicator trend={churnData.disconnection.momChange} />
                </CardContent>
              </Card>
            </div>

            {/* Monthly Trend Chart */}
            {churnData.monthlyTrend.length > 0 && (
              <Card className="mb-4">
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-base font-semibold">Monthly Trend</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={churnData.monthlyTrend} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis 
                        dataKey="month" 
                        stroke="#6b7280"
                        style={{ fontSize: '10px' }}
                      />
                      <YAxis 
                        stroke="#6b7280"
                        style={{ fontSize: '10px' }}
                        tickFormatter={(value) => `₱${(value / 1000000).toFixed(0)}M`}
                      />
                      <Tooltip 
                        formatter={(value: number) => formatCurrency(value)}
                        labelFormatter={(label) => `Month: ${label}`}
                        contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
                      />
                      <Legend />
                      <Bar dataKey="churn" fill="#4ABFED" name="Churn" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="termination" fill="#EF4444" name="Termination" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="disconnection" fill="#F59E0B" name="Disconnection" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            {/* Three Tables Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Top Churn Accounts */}
              <Card>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-sm font-semibold">Top Churn Accounts</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-200">
                          <th className="text-left py-1.5 px-2 text-xs font-semibold text-navy">Account</th>
                          <th className="text-left py-1.5 px-2 text-xs font-semibold text-navy">Tribe</th>
                          <th className="text-right py-1.5 px-2 text-xs font-semibold text-navy">AR</th>
                        </tr>
                      </thead>
                      <tbody>
                        {churnData.churn.topAccounts.map((account, idx) => (
                          <tr key={idx} className="border-b border-gray-100">
                            <td className="py-1.5 px-2 text-xs text-gray-700">{account.accountName}</td>
                            <td className="py-1.5 px-2 text-xs text-gray-600">{account.tribe}</td>
                            <td className="py-1.5 px-2 text-xs text-right font-semibold text-navy">
                              {formatCurrency(account.ar)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              {/* Top Terminations */}
              <Card>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-sm font-semibold">Top Terminations</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-200">
                          <th className="text-left py-1.5 px-2 text-xs font-semibold text-navy">Account</th>
                          <th className="text-left py-1.5 px-2 text-xs font-semibold text-navy">Tribe</th>
                          <th className="text-right py-1.5 px-2 text-xs font-semibold text-navy">AR</th>
                        </tr>
                      </thead>
                      <tbody>
                        {churnData.termination.topAccounts.map((account, idx) => (
                          <tr key={idx} className="border-b border-gray-100">
                            <td className="py-1.5 px-2 text-xs text-gray-700">{account.accountName}</td>
                            <td className="py-1.5 px-2 text-xs text-gray-600">{account.tribe}</td>
                            <td className="py-1.5 px-2 text-xs text-right font-semibold text-navy">
                              {formatCurrency(account.ar)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              {/* Top Disconnections */}
              <Card>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-sm font-semibold">Top Disconnections</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-200">
                          <th className="text-left py-1.5 px-2 text-xs font-semibold text-navy">Account</th>
                          <th className="text-left py-1.5 px-2 text-xs font-semibold text-navy">Tribe</th>
                          <th className="text-right py-1.5 px-2 text-xs font-semibold text-navy">AR</th>
                          <th className="text-right py-1.5 px-2 text-xs font-semibold text-navy">Days</th>
                        </tr>
                      </thead>
                      <tbody>
                        {churnData.disconnection.topAccounts.map((account, idx) => (
                          <tr key={idx} className="border-b border-gray-100">
                            <td className="py-1.5 px-2 text-xs text-gray-700">{account.accountName}</td>
                            <td className="py-1.5 px-2 text-xs text-gray-600">{account.tribe}</td>
                            <td className="py-1.5 px-2 text-xs text-right font-semibold text-navy">
                              {formatCurrency(account.ar)}
                            </td>
                            <td className="py-1.5 px-2 text-xs text-right text-gray-600">
                              {account.daysDisconnected}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>
          </CardContent>
        </Card>

        {/* Empty state if no data */}
        {!isLoading && !error && !dashboardData && (
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-gray-600">
                No dashboard data available. Please ensure you have assigned accounts.
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Aging Bucket Accounts Modal */}
      {selectedBucket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setSelectedBucket(null)}
          />

          {/* Modal */}
          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-5xl mx-4 max-h-[90vh] overflow-hidden z-50 flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 shrink-0">
              <div>
                <h2 className="text-2xl font-semibold text-navy">Accounts - {selectedBucket}</h2>
                <p className="text-sm text-gray-600 mt-1">
                  {bucketAccounts?.total || 0} account{bucketAccounts?.total !== 1 ? 's' : ''} in this category
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSelectedBucket(null)}
                className="h-8 w-8"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {isLoadingBucketAccounts ? (
                <div className="flex items-center justify-center h-64">
                  <p className="text-gray-600">Loading accounts...</p>
                </div>
              ) : bucketAccounts && bucketAccounts.items.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 text-sm font-semibold text-navy">FAID</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-navy">Account Name</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-navy">Corporation</th>
                        <th className="text-right py-3 px-4 text-sm font-semibold text-navy">Total AR</th>
                        <th className="text-right py-3 px-4 text-sm font-semibold text-navy">DPD</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-navy">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bucketAccounts.items.map((account: Account) => (
                        <tr
                          key={account.faid}
                          className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                        >
                          <td className="py-3 px-4 text-sm font-medium text-cyan">
                            {account.faid}
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-700">
                            {account.accountName}
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-700">
                            {account.corporation?.name || 'N/A'}
                          </td>
                          <td className="py-3 px-4 text-sm text-right font-semibold text-navy">
                            {formatCurrency(account.totalOutstanding || 0)}
                          </td>
                          <td className="py-3 px-4 text-sm text-right text-gray-700">
                            {account.daysPastDue || 0} days
                          </td>
                          <td className="py-3 px-4">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedBucket(null)
                                navigate(`/accounts/${account.faid}`)
                              }}
                              className="text-cyan hover:text-cyan/80"
                            >
                              View
                              <ArrowRight className="h-3 w-3 ml-1" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="flex items-center justify-center h-64">
                  <p className="text-gray-600">No accounts found in this category</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
