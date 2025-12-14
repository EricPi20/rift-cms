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
  Phone,
  Calendar,
  ArrowRight,
  BarChart3,
  Clock,
  FileText,
  CheckCircle2,
  Activity,
} from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { mockApi } from '@/api/mockApi'
import { useAuthStore } from '@/store/authStore'
import { formatCurrency, formatPercent } from '@/lib/formatters'
import type { Account } from '@/types'

interface AssignmentInfo {
  analystName: string
  assignmentMonth: string
  totalAccountsAssigned: number
  totalARAssigned: number
  daysRemainingInMonth: number
}

interface KPIs {
  collectionMTD: number
  collectionTarget: number
  contactRate: number
  ptpRate: number
  ptpKeptRate: number
}

interface DailyCollection {
  day: number
  date: string
  amount: number
}

export default function CollectionAssistantDashboardPage() {
  const navigate = useNavigate()
  const currentUser = useAuthStore((state) => state.currentUser)
  const [selectedAccount, setSelectedAccount] = useState<string | null>(null)

  // Early returns with visible content
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-navy mb-4">Collection Assistant Dashboard</h1>
          <p className="text-gray-600">Please log in to view the dashboard</p>
        </div>
      </div>
    )
  }

  if (currentUser.role !== 'COLLECTION_ASSISTANT') {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-navy mb-4">Collection Assistant Dashboard</h1>
          <p className="text-gray-600 font-semibold text-lg mb-2">Dashboard not available</p>
          <p className="text-gray-500">This dashboard is only available for Collection Assistants.</p>
          <p className="text-gray-500 mt-2">Your role: {currentUser.role}</p>
        </div>
      </div>
    )
  }

  // Mock data - in real implementation, this would come from API
  const currentDate = new Date()
  const currentMonth = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`
  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate()
  const daysRemaining = daysInMonth - currentDate.getDate()

  // Mock assignment info
  const assignmentInfo: AssignmentInfo = {
    analystName: 'Ramon Villanueva', // Mock analyst name
    assignmentMonth: currentMonth,
    totalAccountsAssigned: 25,
    totalARAssigned: 1250000,
    daysRemainingInMonth: daysRemaining,
  }

  // Mock KPIs
  const kpis: KPIs = {
    collectionMTD: 850000,
    collectionTarget: 1000000,
    contactRate: 72.5,
    ptpRate: 45.0,
    ptpKeptRate: 68.0,
  }

  // Generate mock daily collection data for current month
  const generateDailyCollection = (): DailyCollection[] => {
    const days: DailyCollection[] = []
    const today = currentDate.getDate()
    
    for (let day = 1; day <= today; day++) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day)
      const dayOfWeek = date.getDay()
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
      
      // Generate realistic collection amounts (lower on weekends)
      const baseAmount = 35000
      const variation = Math.random() * 0.4 - 0.2 // -20% to +20%
      const weekendFactor = isWeekend ? 0.3 : 1
      const amount = baseAmount * (1 + variation) * weekendFactor
      
      days.push({
        day,
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        amount: Math.round(amount),
      })
    }
    
    return days
  }

  const dailyCollection = generateDailyCollection()

  // Fetch assigned accounts
  const { data: assignedAccounts, isLoading: isLoadingAccounts } = useQuery({
    queryKey: ['accounts', 'assigned', 'assistant', currentUser.id],
    queryFn: async () => {
      if (!currentUser) return { items: [], total: 0 }
      // In real implementation, this would query account_assignments table
      // For now, return empty array - accounts would be assigned via account assignments API
      return { items: [], total: 0 }
    },
    enabled: !!currentUser,
  })

  // Mock priority accounts (top 5 to contact today)
  const priorityAccounts: Array<{
    faid: string
    accountName: string
    overdueAmount: number
    dpd: number
    lastActivity?: string
  }> = [
    {
      faid: 'FA001234',
      accountName: 'ABC Corporation',
      overdueAmount: 125000,
      dpd: 95,
      lastActivity: '2024-01-10',
    },
    {
      faid: 'FA001235',
      accountName: 'XYZ Industries',
      overdueAmount: 98000,
      dpd: 87,
      lastActivity: '2024-01-12',
    },
    {
      faid: 'FA001236',
      accountName: 'Tech Solutions Inc',
      overdueAmount: 156000,
      dpd: 102,
      lastActivity: '2024-01-08',
    },
    {
      faid: 'FA001237',
      accountName: 'Global Services Co',
      overdueAmount: 89000,
      dpd: 78,
      lastActivity: '2024-01-14',
    },
    {
      faid: 'FA001238',
      accountName: 'Digital Ventures Ltd',
      overdueAmount: 112000,
      dpd: 91,
      lastActivity: '2024-01-11',
    },
  ]

  // Mock assigned accounts for table
  const mockAssignedAccounts: Array<{
    faid: string
    accountName: string
    overdue: number
    dpd: number
    lastActivity?: string
    status: string
  }> = [
    {
      faid: 'FA001234',
      accountName: 'ABC Corporation',
      overdue: 125000,
      dpd: 95,
      lastActivity: '2024-01-10',
      status: 'Active',
    },
    {
      faid: 'FA001235',
      accountName: 'XYZ Industries',
      overdue: 98000,
      dpd: 87,
      lastActivity: '2024-01-12',
      status: 'Active',
    },
    {
      faid: 'FA001236',
      accountName: 'Tech Solutions Inc',
      overdue: 156000,
      dpd: 102,
      lastActivity: '2024-01-08',
      status: 'Active',
    },
    {
      faid: 'FA001237',
      accountName: 'Global Services Co',
      overdue: 89000,
      dpd: 78,
      lastActivity: '2024-01-14',
      status: 'Active',
    },
    {
      faid: 'FA001238',
      accountName: 'Digital Ventures Ltd',
      overdue: 112000,
      dpd: 91,
      lastActivity: '2024-01-11',
      status: 'Active',
    },
  ]

  const collectionAchievement = kpis.collectionTarget > 0 
    ? (kpis.collectionMTD / kpis.collectionTarget) * 100 
    : 0

  const handleLogActivity = (faid: string) => {
    navigate(`/accounts/${faid}?tab=activities`)
  }

  const handleCreatePTP = (faid: string) => {
    navigate(`/accounts/${faid}?tab=ptps`)
  }

  const handleViewAccount = (faid: string) => {
    navigate(`/accounts/${faid}`)
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-navy mb-2">Collection Assistant Dashboard</h1>
            <p className="text-gray-600">Your assigned accounts and performance metrics</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>

        {/* Row 1: Assignment Info Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-navy">Assignment Information</CardTitle>
            <CardDescription>Current month assignment details</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div>
                <p className="text-sm text-gray-600 mb-1">Currently assigned to</p>
                <p className="text-lg font-semibold text-navy">{assignmentInfo.analystName}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Assignment month</p>
                <p className="text-lg font-semibold text-navy">
                  {new Date(assignmentInfo.assignmentMonth + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Total accounts assigned</p>
                <p className="text-lg font-semibold text-navy">{assignmentInfo.totalAccountsAssigned}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Total AR assigned</p>
                <p className="text-lg font-semibold text-navy">{formatCurrency(assignmentInfo.totalARAssigned)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Days remaining in month</p>
                <p className="text-lg font-semibold text-navy">{assignmentInfo.daysRemainingInMonth}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Row 2: KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Collection MTD vs Target</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-navy">{formatCurrency(kpis.collectionMTD)}</span>
                  <span className="text-sm text-gray-500">/ {formatCurrency(kpis.collectionTarget)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-cyan h-2 rounded-full" 
                      style={{ width: `${Math.min(collectionAchievement, 100)}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium text-gray-700">{collectionAchievement.toFixed(1)}%</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Contact Rate</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <span className="text-2xl font-bold text-navy">{formatPercent(kpis.contactRate)}</span>
                <p className="text-xs text-gray-500">Percentage of accounts contacted</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">PTP Rate</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <span className="text-2xl font-bold text-navy">{formatPercent(kpis.ptpRate)}</span>
                <p className="text-xs text-gray-500">Percentage of accounts with PTP</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">PTP Kept Rate</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <span className="text-2xl font-bold text-navy">{formatPercent(kpis.ptpKeptRate)}</span>
                <p className="text-xs text-gray-500">Percentage of PTPs kept</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Row 3: My Performance Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-navy">My Performance - Daily Collection</CardTitle>
            <CardDescription>Collection amounts for current month</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={dailyCollection}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis 
                  tick={{ fontSize: 12 }}
                  tickFormatter={(value) => `₱${(value / 1000).toFixed(0)}k`}
                />
                <Tooltip 
                  formatter={(value: number) => formatCurrency(value)}
                  labelStyle={{ color: '#1E3A5F' }}
                />
                <Bar dataKey="amount" fill="#4ABFED" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Row 4: Today's Priority Accounts */}
        <Card>
          <CardHeader>
            <CardTitle className="text-navy">Today's Priority Accounts</CardTitle>
            <CardDescription>Top 5 accounts to contact today</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {priorityAccounts.map((account) => (
                <div 
                  key={account.faid}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex-1 grid grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Account Name</p>
                      <p className="font-semibold text-navy">{account.accountName}</p>
                      <p className="text-xs text-gray-500 mt-1">FAID: {account.faid}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Overdue Amount</p>
                      <p className="font-semibold text-navy">{formatCurrency(account.overdueAmount)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">DPD</p>
                      <Badge variant={account.dpd > 90 ? 'risk-high' : 'default'} className="mt-1">
                        {account.dpd} days
                      </Badge>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Last Activity</p>
                      <p className="text-sm text-gray-700">
                        {account.lastActivity 
                          ? new Date(account.lastActivity).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                          : 'No activity'
                        }
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleLogActivity(account.faid)}
                    >
                      <Activity className="h-4 w-4 mr-2" />
                      Log Activity
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleCreatePTP(account.faid)}
                    >
                      <Calendar className="h-4 w-4 mr-2" />
                      Create PTP
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Row 5: My Assigned Accounts Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-navy">My Assigned Accounts</CardTitle>
            <CardDescription>All accounts assigned to you this month</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingAccounts ? (
              <div className="text-center py-8 text-gray-500">Loading accounts...</div>
            ) : mockAssignedAccounts.length === 0 ? (
              <div className="text-center py-8 text-gray-500">No accounts assigned</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50">
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">FAID</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Account Name</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Overdue</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">DPD</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Last Activity</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {mockAssignedAccounts.map((account) => (
                      <tr 
                        key={account.faid}
                        className="cursor-pointer hover:bg-gray-50 transition-colors"
                        onClick={() => handleViewAccount(account.faid)}
                      >
                        <td className="px-4 py-3 text-sm font-mono">{account.faid}</td>
                        <td className="px-4 py-3 text-sm font-medium">{account.accountName}</td>
                        <td className="px-4 py-3 text-sm">{formatCurrency(account.overdue)}</td>
                        <td className="px-4 py-3 text-sm">
                          <Badge variant={account.dpd > 90 ? 'risk-high' : 'default'}>
                            {account.dpd} days
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-sm">
                          {account.lastActivity 
                            ? new Date(account.lastActivity).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                            : 'No activity'
                          }
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <Badge variant="default">{account.status}</Badge>
                        </td>
                        <td className="px-4 py-3 text-sm text-right">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleViewAccount(account.faid)
                            }}
                          >
                            View
                            <ArrowRight className="h-4 w-4 ml-2" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
