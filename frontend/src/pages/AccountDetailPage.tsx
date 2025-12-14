import { useState, useMemo } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { LogActivityModal } from '@/components/activities/LogActivityModal'
import { CreatePTPModal } from '@/components/ptps/CreatePTPModal'
import { UpdatePTPStatusModal } from '@/components/ptp/UpdatePTPStatusModal'
import { DeletePTPModal } from '@/components/ptp/DeletePTPModal'
import { CreateArrangementModal } from '@/components/arrangements/CreateArrangementModal'
import { EditArrangementModal } from '@/components/arrangements/EditArrangementModal'
import { ArrangementDetail } from '@/components/arrangements/ArrangementDetail'
import { AccountHistoryModal } from '@/components/accounts/AccountHistoryModal'
import { CreateBillingRequestModal } from '@/components/billing/CreateBillingRequestModal'
import { mockApi } from '@/api/mockApi'
import { formatCurrency } from '@/lib/formatters'
import { useAuthStore } from '@/store/authStore'
import type { Account, Segment, RiskTier, LOARCategory, Product, CollectionActivity, PromiseToPay, PaymentArrangement, PTP, AccountStatistics, AccountProduct, AccountAging, MonthlyData } from '@/types'
import {
  Building2,
  Phone,
  Mail,
  MapPin,
  Calendar,
  DollarSign,
  TrendingUp,
  AlertCircle,
  FileText,
  CreditCard,
  Lightbulb,
  MessageSquare,
  Plus,
  ChevronDown,
  Activity,
  CheckCircle2,
  Clock,
  XCircle,
  Trash2,
  BarChart3,
  ListChecks,
  Star,
  Info,
  X,
} from 'lucide-react'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { products } from '@/api/mock/products'
import { activities } from '@/api/mock/activities'

/**
 * Format segment for display
 */
function formatSegment(segment: Segment): string {
  return segment
    .split('_')
    .map(word => word.charAt(0) + word.slice(1).toLowerCase())
    .join(' ')
}

/**
 * Format product for display
 */
function formatProduct(product: Product): string {
  return product.charAt(0) + product.slice(1).toLowerCase()
}

/**
 * Format date for display
 */
function formatDate(dateString?: string): string {
  if (!dateString) return 'N/A'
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
    return `₱${(value / 1000).toFixed(0)}K`
  }
  return `₱${value.toFixed(0)}`
}

/**
 * Get Next Best Action (NBA) for an account
 */
function getNextBestAction(account: Account): string {
  if (account.daysPastDue > 365) {
    return 'Escalate to legal review'
  }
  if (account.daysPastDue > 180) {
    return 'Request payment arrangement'
  }
  if (account.priorityScore > 80) {
    return 'Schedule urgent call'
  }
  if (account.lastPaymentDate) {
    const lastPayment = new Date(account.lastPaymentDate)
    const daysSincePayment = Math.floor((Date.now() - lastPayment.getTime()) / (1000 * 60 * 60 * 24))
    if (daysSincePayment > 30) {
      return 'Follow up on payment'
    }
  }
  return 'Regular contact check'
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

type TabValue = 'overview' | 'worklist' | 'activities' | 'ptps' | 'arrangements' | 'insights'

interface Tab {
  value: TabValue
  label: string
  icon: React.ComponentType<{ className?: string }>
}

const tabs: Tab[] = [
  { value: 'overview', label: 'Overview', icon: FileText },
  { value: 'worklist', label: 'Worklist', icon: ListChecks },
  { value: 'activities', label: 'Activities', icon: Activity },
  { value: 'ptps', label: 'PTPs', icon: CheckCircle2 },
  { value: 'arrangements', label: 'Arrangements', icon: CreditCard },
  { value: 'insights', label: 'AI Insights', icon: Lightbulb },
]

export default function AccountDetailPage() {
  const { faid } = useParams<{ faid: string }>()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<TabValue>('overview')
  const [requestDropdownOpen, setRequestDropdownOpen] = useState(false)
  const [isLogActivityModalOpen, setIsLogActivityModalOpen] = useState(false)
  const [isCreatePTPModalOpen, setIsCreatePTPModalOpen] = useState(false)
  const [isCreateBillingRequestModalOpen, setIsCreateBillingRequestModalOpen] = useState(false)
  const [selectedPTP, setSelectedPTP] = useState<PTP | null>(null)
  const [isUpdatePTPModalOpen, setIsUpdatePTPModalOpen] = useState(false)
  const [ptpToDelete, setPtpToDelete] = useState<PTP | null>(null)
  const [isDeletePTPModalOpen, setIsDeletePTPModalOpen] = useState(false)
  
  const currentUser = useAuthStore((state) => state.currentUser)
  const queryClient = useQueryClient()
  const isAnalyst = currentUser?.role === 'ANALYST'
  const isLead = currentUser?.role === 'LEAD'
  const canCreatePTPOrArrangement = currentUser?.role === 'ANALYST'
  const [isCreateArrangementModalOpen, setIsCreateArrangementModalOpen] = useState(false)
  const [isEditArrangementModalOpen, setIsEditArrangementModalOpen] = useState(false)
  const [selectedArrangement, setSelectedArrangement] = useState<PaymentArrangement | null>(null)
  const [viewArrangementId, setViewArrangementId] = useState<string | null>(null)
  const [selectedFaids, setSelectedFaids] = useState<Set<string>>(new Set())
  const [selectedFaid, setSelectedFaid] = useState<string | null>(null)
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false)
  const [isRequestUpdateModalOpen, setIsRequestUpdateModalOpen] = useState(false)

  // Fetch account data
  const { data: account, isLoading, error } = useQuery({
    queryKey: ['account', faid, currentUser?.id],
    queryFn: async () => {
      if (!faid) throw new Error('FAID is required')
      if (!currentUser) throw new Error('User not authenticated')
      console.log('AccountDetailPage: Fetching account', { faid, currentUser: { id: currentUser.id, role: currentUser.role } })
      const result = await mockApi.accounts.getById(faid, currentUser)
      console.log('AccountDetailPage: Account result', { 
        found: !!result, 
        accountName: result?.accountName,
        assignedAnalystId: result?.assignedAnalystId,
        currentUserId: currentUser.id
      })
      if (!result) {
        console.warn('AccountDetailPage: Account not found or not visible', { faid, currentUser: { id: currentUser.id, role: currentUser.role } })
      }
      return result
    },
    enabled: !!faid && !!currentUser,
  })

  // Fetch all accounts for the corporation
  const { data: corporationAccounts, isLoading: isLoadingCorpAccounts } = useQuery({
    queryKey: ['corporationAccounts', account?.corporationId, currentUser?.id],
    queryFn: () => {
      if (!account?.corporationId) return []
      if (!currentUser) return []
      return mockApi.accounts.getByCorpId(account.corporationId, currentUser)
    },
    enabled: !!account?.corporationId && !!currentUser,
  })

  // Aggregate products from all corporation accounts
  const companyProducts = useMemo(() => {
    if (!corporationAccounts) return []
    const allProducts: AccountProduct[] = []
    corporationAccounts.forEach(acc => {
      const accountProducts = products.filter(p => p.accountId === acc.id)
      allProducts.push(...accountProducts)
    })
    return allProducts
  }, [corporationAccounts])

  // Aggregate company-level metrics
  const companyMetrics = useMemo(() => {
    if (!corporationAccounts) return null
    return {
      totalOutstanding: corporationAccounts.reduce((sum, acc) => sum + acc.totalOutstanding, 0),
      totalOverdue: corporationAccounts.reduce((sum, acc) => sum + acc.overdueAmount, 0),
      maxDPD: Math.max(...corporationAccounts.map(acc => acc.daysPastDue), 0),
      highestRiskTier: corporationAccounts.reduce((highest, acc) => {
        const riskOrder = { LOW: 1, MEDIUM: 2, HIGH: 3, CRITICAL: 4 }
        return riskOrder[acc.riskTier] > riskOrder[highest.riskTier] ? acc : highest
      }, corporationAccounts[0]),
      totalAccounts: corporationAccounts.length,
    }
  }, [corporationAccounts])

  // Fetch PTPs for all corporation accounts
  const { data: ptps } = useQuery({
    queryKey: ['ptps', 'corporation', account?.corporationId],
    queryFn: async () => {
      if (!corporationAccounts) return []
      const allPtps: PTP[] = []
      for (const acc of corporationAccounts) {
        const accountPtps = await mockApi.ptps.getByAccount(acc.faid)
        allPtps.push(...accountPtps)
      }
      return allPtps
    },
    enabled: !!corporationAccounts && activeTab === 'ptps',
  })

  // Fetch arrangements for all corporation accounts
  const { data: allArrangements, isLoading: isLoadingArrangements } = useQuery({
    queryKey: ['arrangements', 'corporation', account?.corporationId],
    queryFn: async () => {
      if (!corporationAccounts) return []
      const allArr: PaymentArrangement[] = []
      for (const acc of corporationAccounts) {
        const accountArrangements = await mockApi.arrangements.getAll({ faid: acc.faid })
        allArr.push(...accountArrangements)
      }
      return allArr
    },
    enabled: !!corporationAccounts && activeTab === 'arrangements',
  })

  // Prioritize accounts mutation (for LEAD)
  const prioritizeAccountsMutation = useMutation({
    mutationFn: async (faids: string[]) => {
      if (!currentUser?.id) throw new Error('User not authenticated')
      return await mockApi.accounts.prioritizeAccounts(faids, currentUser.id)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['account'] })
      queryClient.invalidateQueries({ queryKey: ['corporationAccounts'] })
      queryClient.invalidateQueries({ queryKey: ['worklist'] })
      // CRITICAL: Invalidate dashboard queries since prioritize affects dashboard data
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      alert(`Successfully prioritized ${selectedFaids.size} account(s) for collection analysts`)
      setSelectedFaids(new Set())
    },
    onError: (error: Error) => {
      alert(error.message || 'Failed to prioritize accounts. Please try again.')
    },
  })

  // Request updates mutation (for LEAD)
  const requestUpdatesMutation = useMutation({
    mutationFn: async ({ faids, message }: { faids: string[]; message?: string }) => {
      if (!currentUser?.id) throw new Error('User not authenticated')
      
      // Get accounts and their assigned analysts
      const accountsToRequest = corporationAccounts?.filter(acc => faids.includes(acc.faid)) || []
      
      // Group by analyst to create requests
      const requestsByAnalyst = new Map<number, string[]>()
      for (const acc of accountsToRequest) {
        if (acc.assignedAnalystId) {
          const existing = requestsByAnalyst.get(acc.assignedAnalystId) || []
          existing.push(acc.faid)
          requestsByAnalyst.set(acc.assignedAnalystId, existing)
        }
      }

      // Create a request for each analyst
      const createdRequests = []
      for (const [analystId, faidsForAnalyst] of requestsByAnalyst.entries()) {
        const account = accountsToRequest.find(acc => acc.assignedAnalystId === analystId)
        const request = await mockApi.requests.create({
          type: 'REQUEST_INFO',
          requestedById: currentUser.id,
          assignedToId: analystId,
          accountId: account?.id,
          subject: `Update Request for ${faidsForAnalyst.length === 1 ? `FAID ${faidsForAnalyst[0]}` : `${faidsForAnalyst.length} FAIDs`}`,
          description: message || `Please provide an update on the following account(s): ${faidsForAnalyst.join(', ')}`,
          priority: 'MEDIUM',
        })
        createdRequests.push(request)
      }

      return { success: true, requests: createdRequests }
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['requests'] })
      alert(`Successfully created ${data.requests.length} update request(s) for collection analysts`)
      setIsRequestUpdateModalOpen(false)
      setSelectedFaids(new Set())
    },
    onError: (error: Error) => {
      alert(error.message || 'Failed to request updates. Please try again.')
    },
  })

  // Fetch company statistics (aggregated across all corporation accounts)
  const { data: companyStats, isLoading: isLoadingStats } = useQuery({
    queryKey: ['companyStatistics', account?.corporationId],
    queryFn: async () => {
      if (!corporationAccounts || corporationAccounts.length === 0) {
        throw new Error('No corporation accounts found')
      }

      // Get statistics for each account and aggregate them
      const allStats = await Promise.all(
        corporationAccounts.map(acc => mockApi.accounts.getStatistics(acc.faid))
      )

      // Aggregate historical data by month
      const months = allStats[0]?.historicalAR.map(m => m.month) || []
      
      const aggregatedAR: MonthlyData[] = months.map(month => ({
        month,
        value: allStats.reduce((sum, stat) => {
          const monthData = stat.historicalAR.find(m => m.month === month)
          return sum + (monthData?.value || 0)
        }, 0)
      }))

      const aggregatedBilled: MonthlyData[] = months.map(month => ({
        month,
        value: allStats.reduce((sum, stat) => {
          const monthData = stat.historicalBilled.find(m => m.month === month)
          return sum + (monthData?.value || 0)
        }, 0)
      }))

      const aggregatedPayments: MonthlyData[] = months.map(month => ({
        month,
        value: allStats.reduce((sum, stat) => {
          const monthData = stat.historicalPayments.find(m => m.month === month)
          return sum + (monthData?.value || 0)
        }, 0)
      }))

      // Aggregate other metrics
      const totalActiveAccountsCount = allStats.reduce((sum, stat) => sum + stat.activeAccountsCount, 0)
      const totalHistoricAccountsCount = allStats.reduce((sum, stat) => sum + stat.historicAccountsCount, 0)
      const totalActiveAccountsAmount = allStats.reduce((sum, stat) => sum + stat.totalActiveAccountsAmount, 0)
      const totalHistoricAccountsAmount = allStats.reduce((sum, stat) => sum + stat.totalHistoricAccountsAmount, 0)
      const totalDQAccount = allStats.reduce((sum, stat) => sum + stat.totalDQAccount, 0)

      // Aggregate aging
      const aggregatedAging: AccountAging = {
        currentTo89DPD: allStats.reduce((sum, stat) => sum + stat.aging.currentTo89DPD, 0),
        dpd90To180: allStats.reduce((sum, stat) => sum + stat.aging.dpd90To180, 0),
        dpd180To360: allStats.reduce((sum, stat) => sum + stat.aging.dpd180To360, 0),
        loar1Year: allStats.reduce((sum, stat) => sum + stat.aging.loar1Year, 0),
        loar2Year: allStats.reduce((sum, stat) => sum + stat.aging.loar2Year, 0),
      }

      return {
        historicalAR: aggregatedAR,
        historicalBilled: aggregatedBilled,
        historicalPayments: aggregatedPayments,
        activeAccountsCount: totalActiveAccountsCount,
        historicAccountsCount: totalHistoricAccountsCount,
        totalActiveAccountsAmount,
        totalHistoricAccountsAmount,
        totalDQAccount,
        aging: aggregatedAging,
      }
    },
    enabled: !!corporationAccounts && corporationAccounts.length > 0 && activeTab === 'overview',
  })

  // Debug logging
  console.log('AccountDetailPage - FAID:', faid, 'Account:', account, 'Loading:', isLoading, 'Error:', error)

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <p className="text-gray-600">Loading account details...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <p className="text-red-600 mb-4">Error loading account: {error instanceof Error ? error.message : 'Unknown error'}</p>
            <Button onClick={() => navigate('/worklist')}>Back to Worklist</Button>
          </div>
        </div>
      </div>
    )
  }

  if (!account) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <p className="text-red-600 mb-4">Account not found or you don't have permission to view it</p>
            <p className="text-gray-600 text-sm mb-4">FAID: {faid}</p>
            {process.env.NODE_ENV === 'development' && (
              <div className="mt-4 text-xs text-gray-400 space-y-1 bg-gray-100 p-4 rounded max-w-md mx-auto text-left">
                <p><strong>Debug Info:</strong></p>
                <p>Current User ID: {currentUser?.id}</p>
                <p>Current User Role: {currentUser?.role}</p>
                <p>FAID: {faid}</p>
                <p>Loading: {isLoading ? 'true' : 'false'}</p>
                <p>Error: {error ? (error instanceof Error ? error.message : String(error)) : 'none'}</p>
              </div>
            )}
            <Button onClick={() => navigate('/worklist')}>Back to Worklist</Button>
          </div>
        </div>
      </div>
    )
  }

  const segmentColors: Record<Segment, string> = {
    KEY_ACCOUNTS: 'bg-navy text-white',
    EMERGING_VERTICALS: 'bg-cyan text-white',
    GOVERNMENT: 'bg-green text-white',
    OMNI: 'bg-amber text-white',
  }

  const riskColors: Record<RiskTier, string> = {
    LOW: 'bg-green text-white',
    MEDIUM: 'bg-amber text-white',
    HIGH: 'bg-amber text-white',
    CRITICAL: 'bg-red text-white',
  }

  const loarColors: Record<LOARCategory, string> = {
    CURRENT: '',
    LOAR_1_YEAR: 'bg-amber text-white',
    LOAR_2_YEAR: 'bg-red text-white',
  }

  const productColors: Record<Product, string> = {
    MOBILE: 'bg-cyan/20 text-cyan border-cyan/30',
    DATA: 'bg-navy/20 text-navy border-navy/30',
    ICT: 'bg-amber/20 text-amber border-amber/30',
  }

  return (
    <>
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Card */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
              {/* Left: Company Info */}
              <div className="flex-1">
                <div className="flex items-start gap-4 mb-4">
                  <div className="flex-1">
                    <h1 className="text-3xl font-bold text-navy mb-2">
                      {account.corporation?.name || account.accountName}
                    </h1>
                    <div className="flex items-center gap-4 mb-4">
                      {corporationAccounts && corporationAccounts.length > 0 && (
                        <span className="text-sm text-gray-600">
                          {corporationAccounts.length} {corporationAccounts.length === 1 ? 'FAID' : 'FAIDs'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Badges */}
                <div className="flex flex-wrap items-center gap-2 mb-4">
                  {account.corporation?.segment && (
                    <Badge className={segmentColors[account.corporation.segment] || 'bg-gray-200 text-gray-700'}>
                      {formatSegment(account.corporation.segment)}
                    </Badge>
                  )}
                  {companyMetrics && (
                    <Badge className={riskColors[companyMetrics.highestRiskTier.riskTier] || 'bg-gray-200 text-gray-700'}>
                      {companyMetrics.highestRiskTier.riskTier} Risk
                    </Badge>
                  )}
                  {companyMetrics && companyMetrics.maxDPD > 365 && (
                    <Badge className="bg-red text-white">
                      LOAR 2-Year
                    </Badge>
                  )}
                  {companyMetrics && companyMetrics.maxDPD > 180 && companyMetrics.maxDPD <= 365 && (
                    <Badge className="bg-amber text-white">
                      LOAR 1-Year
                    </Badge>
                  )}
                </div>
              </div>

              {/* Right: Key Metrics */}
              {companyMetrics && (
                <div className="grid grid-cols-3 gap-4 lg:min-w-[400px]">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="text-sm text-gray-600 mb-1">Balance</div>
                    <div className="text-xl font-bold text-navy">{formatCurrency(companyMetrics.totalOutstanding)}</div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="text-sm text-gray-600 mb-1">Overdue</div>
                    <div className="text-xl font-bold text-red">{formatCurrency(companyMetrics.totalOverdue)}</div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="text-sm text-gray-600 mb-1">Max DPD</div>
                    <div className={`text-xl font-bold ${companyMetrics.maxDPD > 365 ? 'text-red' : companyMetrics.maxDPD > 180 ? 'text-amber' : 'text-gray-700'}`}>
                      {companyMetrics.maxDPD} days
                    </div>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Card className="mt-6 shadow-md">
          <div className="border-b-2 border-gray-200 bg-gray-50">
            <div className="flex items-center gap-1 px-6 overflow-x-auto min-h-[60px]">
              {tabs.map((tab) => {
                const Icon = tab.icon
                const isActive = activeTab === tab.value
                return (
                  <button
                    key={tab.value}
                    onClick={() => setActiveTab(tab.value)}
                    className={`
                      flex items-center gap-2 px-5 py-4 border-b-2 transition-all whitespace-nowrap text-sm font-medium
                      ${isActive
                        ? 'border-cyan text-cyan font-bold bg-white shadow-sm'
                        : 'border-transparent text-gray-700 hover:text-cyan hover:border-gray-300 hover:bg-white'
                      }
                    `}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
          <CardContent className="pt-6 min-h-[400px]">
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Contact Information */}
                  <div>
                    <h3 className="text-lg font-semibold text-navy mb-4">Contact Information</h3>
                    <div className="space-y-3">
                      {account.corporation?.phone && (
                        <div className="flex items-center gap-3">
                          <Phone className="h-5 w-5 text-gray-400" />
                          <span className="text-gray-700">{account.corporation.phone}</span>
                        </div>
                      )}
                      {account.corporation?.email && (
                        <div className="flex items-center gap-3">
                          <Mail className="h-5 w-5 text-gray-400" />
                          <span className="text-gray-700">{account.corporation.email}</span>
                        </div>
                      )}
                      {account.corporation?.address && (
                        <div className="flex items-start gap-3">
                          <MapPin className="h-5 w-5 text-gray-400 mt-0.5" />
                          <div className="text-gray-700">
                            <div>{account.corporation.address}</div>
                            {account.corporation.city && (
                              <div>{account.corporation.city}, {account.corporation.province}</div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Scores & Metrics */}
                  <div>
                    <h3 className="text-lg font-semibold text-navy mb-4">Company Metrics</h3>
                    <div className="space-y-4">
                      {companyMetrics && (
                        <>
                          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span className="text-gray-700">Total Accounts</span>
                            <span className="text-xl font-bold text-navy">{companyMetrics.totalAccounts}</span>
                          </div>
                          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span className="text-gray-700">Risk Tier</span>
                            <Badge className={riskColors[companyMetrics.highestRiskTier.riskTier] || 'bg-gray-200 text-gray-700'}>
                              {companyMetrics.highestRiskTier.riskTier}
                            </Badge>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Company Accounts */}
                {corporationAccounts && corporationAccounts.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-navy mb-4">Accounts ({corporationAccounts.length})</h3>
                    <div className="border border-gray-200 rounded-lg overflow-hidden">
                      <div className="overflow-x-auto overflow-y-auto max-h-[700px]">
                        <table className="w-full min-w-full">
                        <thead>
                          <tr className="border-b border-gray-200">
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                              FAID
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                              Account Name
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                              Type
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                              Status
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                              Risk Tier
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                              Balance
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                              Overdue
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                              DPD
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                              Priority Score
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                              Last Payment
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                              Notes
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {corporationAccounts.map((acc) => (
                            <tr key={acc.faid} className="hover:bg-gray-50">
                              <td className="px-4 py-4 whitespace-nowrap">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setSelectedFaid(acc.faid)
                                    setIsHistoryModalOpen(true)
                                  }}
                                  className="text-cyan hover:text-cyan/80 hover:underline font-semibold cursor-pointer"
                                >
                                  {acc.faid}
                                </button>
                              </td>
                              <td className="px-4 py-4 text-sm text-gray-700 max-w-xs">
                                <div className="truncate" title={acc.accountName}>
                                  {acc.accountName}
                                </div>
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap">
                                <Badge
                                  variant="outline"
                                  className={`${productColors[acc.accountType] || 'bg-gray-100 text-gray-700'}`}
                                >
                                  {formatProduct(acc.accountType)}
                                </Badge>
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">
                                {acc.status}
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  <Badge className={riskColors[acc.riskTier] || 'bg-gray-200 text-gray-700'}>
                                    {acc.riskTier}
                                  </Badge>
                                  {acc.loarCategory !== 'CURRENT' && (
                                    <Badge className={loarColors[acc.loarCategory] || 'bg-gray-200 text-gray-700'}>
                                      {acc.loarCategory === 'LOAR_1_YEAR' ? 'LOAR 1-Year' : 'LOAR 2-Year'}
                                    </Badge>
                                  )}
                                </div>
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap text-sm font-semibold text-navy">
                                {formatCurrency(acc.totalOutstanding)}
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap text-sm font-semibold text-red">
                                {formatCurrency(acc.overdueAmount)}
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap text-sm">
                                <span className={`font-semibold ${acc.daysPastDue > 365 ? 'text-red' : acc.daysPastDue > 180 ? 'text-amber' : 'text-gray-700'}`}>
                                  {acc.daysPastDue} days
                                </span>
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap text-sm font-semibold text-navy">
                                {acc.priorityScore}
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">
                                {acc.lastPaymentDate ? (
                                  <div>
                                    <div>{formatDate(acc.lastPaymentDate)}</div>
                                    {acc.lastPaymentAmount && (
                                      <div className="text-xs text-gray-500">{formatCurrency(acc.lastPaymentAmount)}</div>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-gray-400">N/A</span>
                                )}
                              </td>
                              <td className="px-4 py-4 text-sm text-gray-600 max-w-xs">
                                {acc.notes ? (
                                  <div className="truncate" title={acc.notes}>
                                    {acc.notes}
                                  </div>
                                ) : (
                                  <span className="text-gray-400">—</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* Company Statistics Section */}
                {isLoadingStats ? (
                  <div className="text-center py-8 text-gray-500">Loading company statistics...</div>
                ) : companyStats ? (
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold text-navy">Company Statistics</h3>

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
                            <LineChart data={companyStats.historicalAR}>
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
                            <BarChart data={companyStats.historicalBilled}>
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
                          <BarChart data={companyStats.historicalPayments}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis 
                              dataKey="month" 
                              tickFormatter={(value) => {
                                const date = new Date(value + '-01')
                                return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
                              }}
                            />
                            <YAxis tickFormatter={(value) => formatCurrency(value)} />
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
                          <div className="text-2xl font-bold text-navy mb-1">{companyStats.activeAccountsCount}</div>
                          <div className="text-sm text-gray-500">Total: {formatCurrency(companyStats.totalActiveAccountsAmount)}</div>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="pt-6">
                          <div className="text-sm text-gray-600 mb-1">Historic Accounts</div>
                          <div className="text-2xl font-bold text-gray-700 mb-1">{companyStats.historicAccountsCount}</div>
                          <div className="text-sm text-gray-500">Total: {formatCurrency(companyStats.totalHistoricAccountsAmount)}</div>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="pt-6">
                          <div className="text-sm text-gray-600 mb-1">Total DQ Account</div>
                          <div className="text-2xl font-bold text-red">{formatCurrency(companyStats.totalDQAccount)}</div>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="pt-6">
                          <div className="text-sm text-gray-600 mb-1">Total Accounts</div>
                          <div className="text-2xl font-bold text-navy">
                            {companyStats.activeAccountsCount + companyStats.historicAccountsCount}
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
                            <div className="text-xl font-bold text-navy">{formatCurrency(companyStats.aging.currentTo89DPD)}</div>
                          </div>
                          <div className="p-4 bg-amber/10 rounded-lg border border-amber/20">
                            <div className="text-sm text-gray-600 mb-2">90 to 180 DPD</div>
                            <div className="text-xl font-bold text-amber">{formatCurrency(companyStats.aging.dpd90To180)}</div>
                          </div>
                          <div className="p-4 bg-amber/20 rounded-lg border border-amber/30">
                            <div className="text-sm text-gray-600 mb-2">180 to 360 DPD</div>
                            <div className="text-xl font-bold text-amber">{formatCurrency(companyStats.aging.dpd180To360)}</div>
                          </div>
                          <div className="p-4 bg-amber/30 rounded-lg border border-amber/40">
                            <div className="text-sm text-gray-600 mb-2">LOAR 1-Year</div>
                            <div className="text-xl font-bold text-amber">{formatCurrency(companyStats.aging.loar1Year)}</div>
                          </div>
                          <div className="p-4 bg-red/20 rounded-lg border border-red/30">
                            <div className="text-sm text-gray-600 mb-2">LOAR 2-Year</div>
                            <div className="text-xl font-bold text-red">{formatCurrency(companyStats.aging.loar2Year)}</div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                ) : null}
              </div>
            )}

            {/* Worklist Tab */}
            {activeTab === 'worklist' && (
              <div className="space-y-4">
                {isLoadingCorpAccounts ? (
                  <div className="text-center py-12 text-gray-500">Loading accounts...</div>
                ) : corporationAccounts && corporationAccounts.length > 0 ? (
                  <>
                    <div className="flex items-center justify-between mb-4">
                      <div className="text-sm text-gray-600">
                        {selectedFaids.size > 0 && (
                          <span>{selectedFaids.size} {selectedFaids.size === 1 ? 'FAID' : 'FAIDs'} selected</span>
                        )}
                      </div>
                      <div className="flex gap-2">
                        {selectedFaids.size > 0 && isLead && (
                          <>
                            <Button
                              onClick={() => {
                                const faidsArray = Array.from(selectedFaids)
                                if (faidsArray.length > 0) {
                                  prioritizeAccountsMutation.mutate(faidsArray)
                                }
                              }}
                              variant="default"
                              className="bg-yellow hover:bg-yellow/90 text-navy"
                              disabled={selectedFaids.size === 0 || prioritizeAccountsMutation.isPending}
                            >
                              <Star className="h-4 w-4 mr-2" />
                              Prioritize Accounts {selectedFaids.size > 0 && `(${selectedFaids.size})`}
                            </Button>
                            <Button
                              onClick={() => setIsRequestUpdateModalOpen(true)}
                              variant="default"
                              className="bg-cyan hover:bg-cyan/90 text-white"
                              disabled={selectedFaids.size === 0}
                            >
                              <Info className="h-4 w-4 mr-2" />
                              Request Updates {selectedFaids.size > 0 && `(${selectedFaids.size})`}
                            </Button>
                          </>
                        )}
                        {selectedFaids.size > 0 && canCreatePTPOrArrangement && (
                          <>
                            <Button
                              onClick={() => {
                                const faidsArray = Array.from(selectedFaids)
                                if (faidsArray.length > 0) {
                                  // For now, create PTP for first selected FAID
                                  // TODO: Support multiple FAIDs in modals
                                  setIsCreatePTPModalOpen(true)
                                }
                              }}
                              variant="outline"
                              className="border-2"
                              disabled={selectedFaids.size === 0}
                            >
                              <CheckCircle2 className="h-4 w-4 mr-2" />
                              Create PTP {selectedFaids.size > 0 && `(${selectedFaids.size})`}
                            </Button>
                            <Button
                              onClick={() => {
                                const faidsArray = Array.from(selectedFaids)
                                if (faidsArray.length > 0) {
                                  // For now, create Arrangement for first selected FAID
                                  // TODO: Support multiple FAIDs in modals
                                  setIsCreateArrangementModalOpen(true)
                                }
                              }}
                              variant="outline"
                              className="border-2"
                              disabled={selectedFaids.size === 0}
                            >
                              <CreditCard className="h-4 w-4 mr-2" />
                              Create Arrangement {selectedFaids.size > 0 && `(${selectedFaids.size})`}
                            </Button>
                          </>
                        )}
                        <Button
                          onClick={() => setSelectedFaids(new Set())}
                          variant="ghost"
                          size="sm"
                          disabled={selectedFaids.size === 0}
                        >
                          Clear Selection
                        </Button>
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-gray-200">
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50 w-12">
                              <input
                                type="checkbox"
                                checked={selectedFaids.size === corporationAccounts.length && corporationAccounts.length > 0}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedFaids(new Set(corporationAccounts.map(acc => acc.faid)))
                                  } else {
                                    setSelectedFaids(new Set())
                                  }
                                }}
                                className="rounded border-gray-300"
                              />
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                              FAID
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                              Account Name
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                              Balance
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                              Overdue
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                              DPD
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                              Risk Tier
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                              Priority Score
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {corporationAccounts.map((acc) => (
                            <tr 
                              key={acc.faid} 
                              className={`hover:bg-gray-50 cursor-pointer ${selectedFaids.has(acc.faid) ? 'bg-cyan/5' : ''}`}
                              onClick={() => {
                                const newSelected = new Set(selectedFaids)
                                if (newSelected.has(acc.faid)) {
                                  newSelected.delete(acc.faid)
                                } else {
                                  newSelected.add(acc.faid)
                                }
                                setSelectedFaids(newSelected)
                              }}
                            >
                              <td className="px-4 py-4 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                                <input
                                  type="checkbox"
                                  checked={selectedFaids.has(acc.faid)}
                                  onChange={(e) => {
                                    const newSelected = new Set(selectedFaids)
                                    if (e.target.checked) {
                                      newSelected.add(acc.faid)
                                    } else {
                                      newSelected.delete(acc.faid)
                                    }
                                    setSelectedFaids(newSelected)
                                  }}
                                  className="rounded border-gray-300"
                                />
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap">
                                <Link
                                  to={`/accounts/${acc.faid}`}
                                  className="text-cyan hover:text-cyan/80 font-medium"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {acc.faid}
                                </Link>
                              </td>
                              <td className="px-4 py-4 text-sm text-gray-700">{acc.accountName}</td>
                              <td className="px-4 py-4 whitespace-nowrap text-sm font-semibold text-navy">
                                {formatCurrency(acc.totalOutstanding)}
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap text-sm font-semibold text-red">
                                {formatCurrency(acc.overdueAmount)}
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap text-sm">
                                <span className={`font-semibold ${acc.daysPastDue > 365 ? 'text-red' : acc.daysPastDue > 180 ? 'text-amber' : 'text-gray-700'}`}>
                                  {acc.daysPastDue} days
                                </span>
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap text-sm">
                                <Badge className={riskColors[acc.riskTier] || 'bg-gray-200 text-gray-700'}>
                                  {acc.riskTier}
                                </Badge>
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap text-sm font-semibold text-navy">
                                {acc.priorityScore}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-12 text-gray-500">
                    <ListChecks className="h-12 w-12 mx-auto mb-3 text-gray-400" />
                    <p>No accounts found</p>
                  </div>
                )}
              </div>
            )}

            {/* Activities Tab */}
            {activeTab === 'activities' && (
              <div className="space-y-4">
                {(() => {
                  // Aggregate activities from all corporation accounts
                  const allActivities = corporationAccounts?.flatMap(acc => {
                    const accountActivities = activities.filter(a => a.accountId === acc.id)
                    return accountActivities.map(activity => ({ ...activity, faid: acc.faid, accountName: acc.accountName }))
                  }) || []
                  
                  return allActivities.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-gray-200">
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                              Date
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                              FAID
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                              Type
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                              Outcome
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                              Subject
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50">
                              Performed By
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {allActivities.map((activity) => (
                            <tr key={activity.id} className="hover:bg-gray-50">
                              <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">
                                {formatDate(activity.performedDate)}
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap text-sm">
                                <Link
                                  to={`/accounts/${activity.faid}`}
                                  className="text-cyan hover:text-cyan/80 font-medium"
                                >
                                  {activity.faid}
                                </Link>
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap text-sm">
                                <Badge variant="outline" className="bg-gray-100 text-gray-700">
                                  {activity.activityType}
                                </Badge>
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap text-sm">
                                <Badge variant="outline" className="bg-gray-100 text-gray-700">
                                  {activity.outcome}
                                </Badge>
                              </td>
                              <td className="px-4 py-4 text-sm text-gray-700">
                                {activity.subject || '—'}
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">
                                {activity.performedBy?.name || 'N/A'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-center py-12 text-gray-500">
                      <Activity className="h-12 w-12 mx-auto mb-3 text-gray-400" />
                      <p>No activities found</p>
                    </div>
                  )
                })()}
              </div>
            )}

            {/* PTPs Tab */}
            {activeTab === 'ptps' && (
              <div className="space-y-4">
                {ptps && ptps.length > 0 ? (
                  ptps.map((ptp) => {
                    const statusColors = {
                      PENDING: 'bg-amber/10 text-amber border-amber/20',
                      FULFILLED: 'bg-green/10 text-green border-green/20',
                      BROKEN: 'bg-red/10 text-red border-red/20',
                      CANCELLED: 'bg-gray-100 text-gray-700 border-gray-200',
                    }
                    const statusIcons = {
                      PENDING: Clock,
                      FULFILLED: CheckCircle2,
                      BROKEN: XCircle,
                      CANCELLED: XCircle,
                    }
                    const StatusIcon = statusIcons[ptp.status as keyof typeof statusIcons] || Clock

                    return (
                      <Card 
                        key={ptp.ptp_id} 
                        className="border-gray-200 cursor-pointer hover:border-cyan transition-colors"
                        onClick={() => {
                          setSelectedPTP(ptp)
                          setIsUpdatePTPModalOpen(true)
                        }}
                      >
                        <CardContent className="pt-6">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                <StatusIcon className="h-5 w-5 text-gray-400" />
                                <span className="font-semibold text-navy">PTP #{ptp.ptp_id}</span>
                                <Badge variant="outline" className={statusColors[ptp.status as keyof typeof statusColors] || 'bg-gray-100 text-gray-700'}>
                                  {ptp.status}
                                </Badge>
                                <Badge variant="outline" className="bg-gray-100 text-gray-700">
                                  {ptp.faid}
                                </Badge>
                              </div>
                              <div className="text-sm text-gray-600">
                                Promised: {formatDate(ptp.promised_date)} • Amount: {formatCurrency(ptp.promised_amount)}
                              </div>
                            </div>
                            {isAnalyst && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setPtpToDelete(ptp)
                                  setIsDeletePTPModalOpen(true)
                                }}
                                title="Delete PTP"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                          {ptp.actual_payment_date && (
                            <div className="mt-4 pt-4 border-t border-gray-200">
                              <div className="text-sm text-gray-600">
                                Paid: {formatDate(ptp.actual_payment_date)}
                                {ptp.actual_payment_amount && ` • Amount: ${formatCurrency(ptp.actual_payment_amount)}`}
                              </div>
                            </div>
                          )}
                          {ptp.notes && (
                            <div className="mt-4 pt-4 border-t border-gray-200">
                              <p className="text-sm text-gray-700">{ptp.notes}</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    )
                  })
                ) : (
                  <div className="text-center py-12 text-gray-500">
                    <CheckCircle2 className="h-12 w-12 mx-auto mb-3 text-gray-400" />
                    <p>No promises to pay found</p>
                  </div>
                )}
              </div>
            )}

            {/* Arrangements Tab */}
            {activeTab === 'arrangements' && (
              <div className="space-y-4">
                {canCreatePTPOrArrangement && (
                  <div className="flex justify-end">
                    <Button
                      onClick={() => setIsCreateArrangementModalOpen(true)}
                      className="bg-cyan hover:bg-cyan/90 text-white"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Create Arrangement
                    </Button>
                  </div>
                )}
                {isLoadingArrangements ? (
                  <div className="text-center py-12 text-gray-500">Loading arrangements...</div>
                ) : allArrangements && allArrangements.length > 0 ? (
                  allArrangements.map((arrangement) => {
                    const statusColors = {
                      DRAFT: 'bg-gray-200 text-gray-700',
                      PENDING_ENDORSEMENT: 'bg-yellow/10 text-yellow border-yellow/20',
                      PENDING_APPROVAL: 'bg-amber/10 text-amber border-amber/20',
                      APPROVED: 'bg-green/10 text-green border-green/20',
                      REJECTED: 'bg-red/10 text-red border-red/20',
                      ACTIVE: 'bg-green/10 text-green border-green/20',
                      COMPLETED: 'bg-cyan/10 text-cyan border-cyan/20',
                      DEFAULTED: 'bg-red/10 text-red border-red/20',
                      CANCELLED: 'bg-gray-100 text-gray-700 border-gray-200',
                    }

                    const canEdit = arrangement.status === 'DRAFT' || arrangement.status === 'PENDING_ENDORSEMENT'
                    const canView = true
                    const isPendingEndorsement = arrangement.status === 'PENDING_ENDORSEMENT'
                    const isPendingApproval = arrangement.status === 'PENDING_APPROVAL'
                    const isApproved = arrangement.status === 'ACTIVE' || arrangement.status === 'APPROVED'

                    return (
                      <Card 
                        key={arrangement.arrangement_id} 
                        className={`border-gray-200 ${canView ? 'cursor-pointer hover:border-cyan transition-colors' : ''}`}
                        onClick={() => {
                          if (canView) {
                            setViewArrangementId(arrangement.arrangement_id)
                          }
                        }}
                      >
                        <CardContent className="pt-6">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                <span className="font-semibold text-navy">Arrangement #{arrangement.arrangement_id}</span>
                                <Badge variant="outline" className="bg-gray-100 text-gray-700">
                                  {arrangement.faid}
                                </Badge>
                                <Badge variant="outline" className={statusColors[arrangement.status] || 'bg-gray-100 text-gray-700'}>
                                  {arrangement.status.replace(/_/g, ' ')}
                                </Badge>
                                <Badge variant="outline" className={getTypeBadgeStyle(arrangement.arrangement_type)}>
                                  {arrangement.arrangement_type}
                                </Badge>
                                {canEdit && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      setSelectedArrangement(arrangement)
                                      setIsEditArrangementModalOpen(true)
                                    }}
                                    className="text-cyan hover:text-cyan/80"
                                  >
                                    Edit
                                  </Button>
                                )}
                              </div>
                              <div className="text-sm text-gray-600">
                                Total: {formatCurrency(arrangement.total_amount)}
                                {arrangement.arrangement_type !== 'DISCOUNT' && (
                                  <> • {arrangement.num_installments} {arrangement.num_installments === 1 ? 'installment' : 'installments'}</>
                                )}
                              </div>
                              <div className="text-sm text-gray-600">
                                Start: {formatDate(arrangement.start_date)} • Approval: Collection Cluster Head
                              </div>
                              {/* Show endorsement status */}
                              {isPendingEndorsement && (
                                <div className="text-sm text-yellow-600 mt-2">
                                  ⏳ Pending endorsement by Collection Lead
                                </div>
                              )}
                              {/* Show approval status */}
                              {isPendingApproval && arrangement.endorsed_at && (
                                <div className="text-sm text-amber-600 mt-2">
                                  ✓ Endorsed on {formatDate(arrangement.endorsed_at)} • Awaiting approval by Collection Cluster Head
                                  {arrangement.endorsement_notes && (
                                    <div className="text-xs text-gray-500 italic mt-1">
                                      Note: {arrangement.endorsement_notes}
                                    </div>
                                  )}
                                </div>
                              )}
                              {/* Show approved status */}
                              {isApproved && arrangement.approved_at && (
                                <div className="text-sm text-green-600 mt-2">
                                  ✓ Approved on {formatDate(arrangement.approved_at)} by Collection Cluster Head
                                  {arrangement.approval_notes && (
                                    <div className="text-xs text-gray-500 italic mt-1">
                                      Note: {arrangement.approval_notes}
                                    </div>
                                  )}
                                </div>
                              )}
                              {isApproved && arrangement.endorsed_at && !arrangement.approved_at && (
                                <div className="text-sm text-cyan-600 mt-2">
                                  ✓ Endorsed on {formatDate(arrangement.endorsed_at)}
                                </div>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })
                ) : (
                  <div className="text-center py-12 text-gray-500">
                    <CreditCard className="h-12 w-12 mx-auto mb-3 text-gray-400" />
                    <p>No payment arrangements found</p>
                  </div>
                )}
              </div>
            )}

            {/* AI Insights Tab */}
            {activeTab === 'insights' && (
              <div className="space-y-6">
                {/* Next Best Action */}
                <Card className="border-cyan/20 bg-cyan/5">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-navy">
                      <Lightbulb className="h-5 w-5 text-cyan" />
                      Next Best Action
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-lg font-semibold text-navy">{getNextBestAction(account)}</p>
                  </CardContent>
                </Card>

                {/* Predictions */}
                <div>
                  <h3 className="text-lg font-semibold text-navy mb-4">Predictions</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Card className="border-gray-200">
                      <CardContent className="pt-6">
                        <div className="text-sm text-gray-600 mb-2">Payment Probability (30 days)</div>
                        <div className="text-2xl font-bold text-navy">
                          {account.priorityScore > 80 ? '15%' : account.priorityScore > 60 ? '35%' : '55%'}
                        </div>
                        <div className="text-xs text-gray-500 mt-1">Based on historical patterns</div>
                      </CardContent>
                    </Card>
                    <Card className="border-gray-200">
                      <CardContent className="pt-6">
                        <div className="text-sm text-gray-600 mb-2">Escalation Risk</div>
                        <div className="text-2xl font-bold text-red">
                          {account.daysPastDue > 365 ? 'High' : account.daysPastDue > 180 ? 'Medium' : 'Low'}
                        </div>
                        <div className="text-xs text-gray-500 mt-1">Risk of requiring legal action</div>
                      </CardContent>
                    </Card>
                  </div>
                </div>

                {/* Recommendations */}
                <div>
                  <h3 className="text-lg font-semibold text-navy mb-4">Recommendations</h3>
                  <div className="space-y-3">
                    {account.daysPastDue > 180 && (
                      <div className="p-4 bg-amber/10 border border-amber/20 rounded-lg">
                        <p className="text-sm text-gray-700">
                          Consider proposing a payment arrangement to prevent further escalation.
                        </p>
                      </div>
                    )}
                    {account.priorityScore > 80 && (
                      <div className="p-4 bg-red/10 border border-red/20 rounded-lg">
                        <p className="text-sm text-gray-700">
                          High priority account. Schedule immediate contact and consider escalation to management.
                        </p>
                      </div>
                    )}
                    {account.loarCategory !== 'CURRENT' && (
                      <div className="p-4 bg-amber/10 border border-amber/20 rounded-lg">
                        <p className="text-sm text-gray-700">
                          LOAR account detected. Review payment history and consider write-off options if appropriate.
                        </p>
                      </div>
                    )}
                    {(!account.activities || account.activities.length === 0) && (
                      <div className="p-4 bg-cyan/10 border border-cyan/20 rounded-lg">
                        <p className="text-sm text-gray-700">
                          No recent activities recorded. Initiate contact to establish communication.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Spacer for fixed action bar */}
        <div className="h-24" />
        </div>
      </div>

      {/* Action Bar - Fixed at bottom */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t-2 border-gray-300 shadow-2xl z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3 flex-wrap">
              <Button
                variant="default"
                size="default"
                className="bg-cyan hover:bg-cyan/90 text-white shadow-md"
                onClick={() => setIsLogActivityModalOpen(true)}
              >
                <Plus className="h-4 w-4" />
                Log Activity
              </Button>
              {canCreatePTPOrArrangement && (
                <Button
                  variant="outline"
                  size="default"
                  className="border-2 shadow-sm"
                  onClick={() => setIsCreatePTPModalOpen(true)}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Create PTP
                </Button>
              )}
              {(currentUser?.role === 'ACCOUNT_MANAGER' ||
                currentUser?.role === 'ANALYST' ||
                currentUser?.role === 'COLLECTION_ASSISTANT' ||
                currentUser?.role === 'LEAD' ||
                currentUser?.role === 'INDUSTRY_HEAD') && (
                <Button
                  variant="outline"
                  size="default"
                  className="border-2 shadow-sm"
                  onClick={() => setIsCreateBillingRequestModalOpen(true)}
                >
                  <FileText className="h-4 w-4" />
                  New Billing Request
                </Button>
              )}
              {/* Request dropdown removed for ANALYST, LEAD, ACCOUNT_MANAGER, INDUSTRY_HEAD - they use "New Billing Request" button instead */}
              {!(currentUser?.role === 'ACCOUNT_MANAGER' ||
                currentUser?.role === 'ANALYST' ||
                currentUser?.role === 'LEAD' ||
                currentUser?.role === 'INDUSTRY_HEAD') && (
                <div className="relative">
                  <Button
                    variant="outline"
                    onClick={() => setRequestDropdownOpen(!requestDropdownOpen)}
                  >
                    Request
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                  {requestDropdownOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setRequestDropdownOpen(false)}
                      />
                      <div className="absolute bottom-full left-0 mb-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                        <button
                          className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 first:rounded-t-lg last:rounded-b-lg"
                          onClick={() => {
                            // TODO: Handle request
                            setRequestDropdownOpen(false)
                          }}
                        >
                          Correct Email
                        </button>
                        <button
                          className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 first:rounded-t-lg last:rounded-b-lg"
                          onClick={() => {
                            // TODO: Handle request
                            setRequestDropdownOpen(false)
                          }}
                        >
                          Resend Bill
                        </button>
                        <button
                          className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 first:rounded-t-lg last:rounded-b-lg"
                          onClick={() => {
                            // TODO: Handle request
                            setRequestDropdownOpen(false)
                          }}
                        >
                          Post Payment
                        </button>
                        <button
                          className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 first:rounded-t-lg last:rounded-b-lg"
                          onClick={() => {
                            // TODO: Handle request
                            setRequestDropdownOpen(false)
                          }}
                        >
                          Request Info
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
            <Button
              variant="default"
              className="bg-yellow hover:bg-yellow/90 text-navy"
              onClick={() => navigate('/chat')}
            >
              <MessageSquare className="h-4 w-4" />
              AI Chat
            </Button>
          </div>
        </div>
      </div>

      {/* Log Activity Modal */}
      {account && (
        <LogActivityModal
          accountId={account.id}
          accountFaid={account.faid}
          isOpen={isLogActivityModalOpen}
          onClose={() => setIsLogActivityModalOpen(false)}
        />
      )}

      {/* Create PTP Modal */}
      {account && (
        <CreatePTPModal
          faid={selectedFaids.size > 0 ? Array.from(selectedFaids)[0] : account.faid}
          accountName={(() => {
            if (selectedFaids.size > 0) {
              const selectedFaid = Array.from(selectedFaids)[0]
              const selectedAccount = corporationAccounts?.find(acc => acc.faid === selectedFaid)
              return selectedAccount?.accountName || account.accountName
            }
            return account.accountName
          })()}
          corporationName={account.corporation?.name}
          selectedFaids={selectedFaids.size > 0 ? selectedFaids : undefined}
          allCorporationAccounts={corporationAccounts}
          isOpen={isCreatePTPModalOpen}
          onClose={() => setIsCreatePTPModalOpen(false)}
        />
      )}

      {/* Create Arrangement Modal */}
      {account && (
        <CreateArrangementModal
          faid={selectedFaids.size > 0 ? Array.from(selectedFaids)[0] : account.faid}
          accountName={(() => {
            if (selectedFaids.size > 0) {
              const selectedFaid = Array.from(selectedFaids)[0]
              const selectedAccount = corporationAccounts?.find(acc => acc.faid === selectedFaid)
              return selectedAccount?.accountName || account.accountName
            }
            return account.accountName
          })()}
          selectedFaids={selectedFaids.size > 0 ? selectedFaids : undefined}
          allCorporationAccounts={corporationAccounts}
          isOpen={isCreateArrangementModalOpen}
          onClose={() => setIsCreateArrangementModalOpen(false)}
        />
      )}

      {/* Update PTP Status Modal */}
      {selectedPTP && (
        <UpdatePTPStatusModal
          isOpen={isUpdatePTPModalOpen}
          onClose={() => {
            setIsUpdatePTPModalOpen(false)
            setSelectedPTP(null)
          }}
          ptp={selectedPTP}
        />
      )}

      {/* Delete PTP Modal */}
      {ptpToDelete && (
        <DeletePTPModal
          isOpen={isDeletePTPModalOpen}
          onClose={() => {
            setIsDeletePTPModalOpen(false)
            setPtpToDelete(null)
          }}
          ptp={ptpToDelete}
        />
      )}

      {/* Edit Arrangement Modal */}
      {selectedArrangement && account && (
        <EditArrangementModal
          isOpen={isEditArrangementModalOpen}
          onClose={() => {
            setIsEditArrangementModalOpen(false)
            setSelectedArrangement(null)
          }}
          arrangement={selectedArrangement}
          faid={account.faid}
          accountName={account.accountName}
        />
      )}

      {/* View Arrangement Detail */}
      {viewArrangementId && (
        <div className="fixed inset-0 z-50 bg-white overflow-auto">
          <ArrangementDetail
            arrangementId={viewArrangementId}
            onBack={() => setViewArrangementId(null)}
          />
        </div>
      )}

      {/* Account History Modal */}
      {selectedFaid && (
        <AccountHistoryModal
          isOpen={isHistoryModalOpen}
          onClose={() => {
            setIsHistoryModalOpen(false)
            setSelectedFaid(null)
          }}
          faid={selectedFaid}
          accountName={corporationAccounts?.find(acc => acc.faid === selectedFaid)?.accountName}
        />
      )}

      {/* Create Billing Request Modal */}
      {account && (
        <CreateBillingRequestModal
          isOpen={isCreateBillingRequestModalOpen}
          onClose={() => setIsCreateBillingRequestModalOpen(false)}
          faid={account.faid}
          accountName={account.accountName}
        />
      )}

      {/* Request Update Modal */}
      {isRequestUpdateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setIsRequestUpdateModalOpen(false)}
          />

          {/* Modal */}
          <div className="relative bg-white rounded-lg shadow-lg w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 sticky top-0 bg-white z-10">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-cyan/10 rounded-full">
                  <Info className="h-5 w-5 text-cyan" />
                </div>
                <h2 className="text-2xl font-semibold text-navy">Request Updates from Analysts</h2>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsRequestUpdateModalOpen(false)}
                className="h-8 w-8"
                disabled={requestUpdatesMutation.isPending}
              >
                <XCircle className="h-4 w-4" />
              </Button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              <div>
                <p className="text-sm text-gray-600 mb-4">
                  You are requesting updates for the following {selectedFaids.size} account(s):
                </p>
                <div className="bg-gray-50 rounded-lg p-4 mb-4">
                  <ul className="list-disc list-inside space-y-1">
                    {Array.from(selectedFaids).map((faid) => {
                      const acc = corporationAccounts?.find(a => a.faid === faid)
                      return (
                        <li key={faid} className="text-sm text-gray-700">
                          <span className="font-semibold">{faid}</span>
                          {acc && (
                            <> - {acc.accountName} {acc.assignedAnalystId && `(Assigned to Analyst)`}</>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Message (Optional)
                </label>
                <textarea
                  id="updateMessage"
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan focus:border-transparent"
                  placeholder="Add any specific information you need from the analysts..."
                  defaultValue=""
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <Button
                  variant="outline"
                  onClick={() => setIsRequestUpdateModalOpen(false)}
                  disabled={requestUpdatesMutation.isPending}
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    const message = (document.getElementById('updateMessage') as HTMLTextAreaElement)?.value || undefined
                    const faidsArray = Array.from(selectedFaids)
                    requestUpdatesMutation.mutate({ faids: faidsArray, message })
                  }}
                  className="bg-cyan hover:bg-cyan/90 text-white"
                  disabled={requestUpdatesMutation.isPending || selectedFaids.size === 0}
                >
                  {requestUpdatesMutation.isPending ? 'Sending...' : 'Send Request'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Billing Request Modal */}
      {account && (
        <CreateBillingRequestModal
          isOpen={isCreateBillingRequestModalOpen}
          onClose={() => setIsCreateBillingRequestModalOpen(false)}
          faid={account.faid}
          accountName={account.accountName}
        />
      )}
    </>
  )
}

