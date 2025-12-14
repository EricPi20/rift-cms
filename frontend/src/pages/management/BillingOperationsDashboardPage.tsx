import { useState, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Download,
  Calendar,
  Sparkles,
  Medal,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ExternalLink,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { useAuthStore } from '@/store/authStore'
import { formatPercent } from '@/lib/formatters'

// Types
interface DailyRequestVolume {
  date: string
  completed: number
  pending: number
  rejected: number
}

interface RequestByType {
  type: string
  count: number
  percentage: number
}

interface SLATrend {
  week: string
  compliance: number
  target: number
}

interface SLAByType {
  type: string
  slaTarget: number
  avgTime: number
  metPercent: number
  status: 'met' | 'warning' | 'failed'
}

interface AnalystPerformance {
  rank: number
  name: string
  completed: number
  avgTime: number
  slaPercent: number
  rejectionRate: number
}

interface AnalystWorkload {
  name: string
  pending: number
}

interface RequestByRole {
  role: string
  count: number
  percentage: number
}

interface TopRequestor {
  name: string
  role: string
  count: number
}

interface PendingAging {
  category: string
  count: number
  color: string
}

interface OldestPendingRequest {
  id: string
  type: string
  account: string
  requester: string
  priority: string
  age: string
  assignedTo: string
}

// Mock data generators
function generateDailyRequestVolume(): DailyRequestVolume[] {
  const data: DailyRequestVolume[] = []
  const today = new Date()
  
  for (let i = 29; i >= 0; i--) {
    const date = new Date(today)
    date.setDate(date.getDate() - i)
    const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    
    // Generate realistic daily volumes
    const baseCompleted = 7 + Math.floor(Math.random() * 3)
    const basePending = Math.floor(Math.random() * 2)
    const baseRejected = Math.random() < 0.1 ? 1 : 0
    
    data.push({
      date: dateStr,
      completed: baseCompleted,
      pending: basePending,
      rejected: baseRejected,
    })
  }
  
  return data
}

function generateRequestsByType(): RequestByType[] {
  return [
    { type: 'Resend Invoice', count: 86, percentage: 35 },
    { type: 'Post Payment', count: 61, percentage: 25 },
    { type: 'Update Billing Email', count: 37, percentage: 15 },
    { type: 'Adjust Payment', count: 29, percentage: 12 },
    { type: 'Update Billing SPOC', count: 20, percentage: 8 },
    { type: 'Include FAID', count: 12, percentage: 5 },
  ]
}

function generateSLATrend(): SLATrend[] {
  return [
    { week: 'Week 1', compliance: 92, target: 95 },
    { week: 'Week 2', compliance: 93, target: 95 },
    { week: 'Week 3', compliance: 91, target: 95 },
    { week: 'Week 4', compliance: 94, target: 95 },
    { week: 'Week 5', compliance: 95, target: 95 },
    { week: 'Week 6', compliance: 93, target: 95 },
    { week: 'Week 7', compliance: 96, target: 95 },
    { week: 'Week 8', compliance: 94, target: 95 },
    { week: 'Week 9', compliance: 95, target: 95 },
    { week: 'Week 10', compliance: 94, target: 95 },
    { week: 'Week 11', compliance: 93, target: 95 },
    { week: 'Week 12', compliance: 94, target: 95 },
  ]
}

function generateSLAByType(): SLAByType[] {
  return [
    { type: 'Resend Invoice', slaTarget: 4, avgTime: 3.2, metPercent: 96, status: 'met' },
    { type: 'Update Billing Email', slaTarget: 2, avgTime: 1.5, metPercent: 98, status: 'met' },
    { type: 'Update Billing SPOC', slaTarget: 4, avgTime: 3.8, metPercent: 94, status: 'met' },
    { type: 'Post Payment', slaTarget: 8, avgTime: 6.2, metPercent: 92, status: 'warning' },
    { type: 'Adjust Payment', slaTarget: 24, avgTime: 18, metPercent: 88, status: 'warning' },
    { type: 'Include FAID', slaTarget: 24, avgTime: 20, metPercent: 90, status: 'met' },
  ]
}

function generateAnalystPerformance(): AnalystPerformance[] {
  return [
    { rank: 1, name: 'Susan Lee', completed: 145, avgTime: 4.0, slaPercent: 96, rejectionRate: 2 },
    { rank: 2, name: 'John Santos', completed: 73, avgTime: 4.5, slaPercent: 92, rejectionRate: 3 },
    { rank: 3, name: 'Maria Cruz', completed: 68, avgTime: 4.8, slaPercent: 90, rejectionRate: 4 },
    { rank: 4, name: 'Pedro Reyes', completed: 65, avgTime: 5.2, slaPercent: 88, rejectionRate: 5 },
    { rank: 5, name: 'Ana Garcia', completed: 60, avgTime: 5.5, slaPercent: 85, rejectionRate: 6 },
  ]
}

function generateAnalystWorkload(): AnalystWorkload[] {
  return [
    { name: 'Susan Lee', pending: 8 },
    { name: 'John Santos', pending: 6 },
    { name: 'Maria Cruz', pending: 4 },
    { name: 'Pedro Reyes', pending: 4 },
  ]
}

function generateRequestsByRole(): RequestByRole[] {
  return [
    { role: 'Analyst', count: 98, percentage: 40 },
    { role: 'Account Manager', count: 74, percentage: 30 },
    { role: 'Lead', count: 37, percentage: 15 },
    { role: 'Industry Head', count: 24, percentage: 10 },
    { role: 'Collection Assistant', count: 12, percentage: 5 },
  ]
}

function generateTopRequestors(): TopRequestor[] {
  return [
    { name: 'Ramon Villanueva', role: 'Analyst', count: 24 },
    { name: 'Patricia Tan', role: 'Account Manager', count: 18 },
    { name: 'Ana Martinez', role: 'Lead', count: 12 },
    { name: 'Roberto Garcia', role: 'Industry Head', count: 8 },
    { name: 'Mark Gonzales', role: 'Collection Assistant', count: 6 },
  ]
}

function generatePendingAging(): PendingAging[] {
  return [
    { category: '< 4 hours', count: 8, color: '#10B981' },
    { category: '4-24 hours', count: 10, color: '#F59E0B' },
    { category: '24-48 hours', count: 3, color: '#EF4444' },
    { category: '> 48 hours', count: 1, color: '#DC2626' },
  ]
}

function generateOldestPendingRequests(): OldestPendingRequest[] {
  return [
    { id: 'REQ-089', type: 'Adjust Payment', account: 'SM Prime', requester: 'Ana Martinez', priority: 'HIGH', age: '3 days', assignedTo: 'Susan Lee' },
    { id: 'REQ-092', type: 'Include FAID', account: 'Ayala Land', requester: 'Roberto Garcia', priority: 'MEDIUM', age: '2 days', assignedTo: 'John Santos' },
    { id: 'REQ-095', type: 'Post Payment', account: 'BDO', requester: 'Ramon Villanueva', priority: 'HIGH', age: '1 day', assignedTo: 'Susan Lee' },
    { id: 'REQ-098', type: 'Resend Invoice', account: 'Metrobank', requester: 'Patricia Tan', priority: 'MEDIUM', age: '8 hours', assignedTo: 'Unassigned' },
    { id: 'REQ-099', type: 'Update Email', account: 'PLDT', requester: 'Mark Gonzales', priority: 'LOW', age: '4 hours', assignedTo: 'John Santos' },
  ]
}

// Request type colors
const REQUEST_TYPE_COLORS: Record<string, string> = {
  'Resend Invoice': '#3B82F6',
  'Post Payment': '#10B981',
  'Update Billing Email': '#F59E0B',
  'Adjust Payment': '#EF4444',
  'Update Billing SPOC': '#8B5CF6',
  'Include FAID': '#EC4899',
}

export default function BillingOperationsDashboardPage() {
  const currentUser = useAuthStore((state) => state.currentUser)
  const [period, setPeriod] = useState('Monthly')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [selectedAnalyst, setSelectedAnalyst] = useState('All')

  // Early return if not MANAGEMENT
  if (!currentUser || currentUser.role !== 'MANAGEMENT') {
    return (
      <div className="bg-gray-50 p-6 min-h-full">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <p className="text-gray-600">This dashboard is only available for Management role.</p>
          </div>
        </div>
      </div>
    )
  }

  // Generate mock data
  const dailyRequestVolume = useMemo(() => generateDailyRequestVolume(), [])
  const requestsByType = useMemo(() => generateRequestsByType(), [])
  const slaTrend = useMemo(() => generateSLATrend(), [])
  const slaByType = useMemo(() => generateSLAByType(), [])
  const analystPerformance = useMemo(() => generateAnalystPerformance(), [])
  const analystWorkload = useMemo(() => generateAnalystWorkload(), [])
  const requestsByRole = useMemo(() => generateRequestsByRole(), [])
  const topRequestors = useMemo(() => generateTopRequestors(), [])
  const pendingAging = useMemo(() => generatePendingAging(), [])
  const oldestPendingRequests = useMemo(() => generateOldestPendingRequests(), [])

  // Calculate summary metrics
  const summaryMetrics = useMemo(() => {
    const totalRequests = 245
    const completed = 218
    const pending = 22
    const rejected = 5
    const slaCompliance = 94
    const avgResolution = 4.2
    
    return {
      totalRequests,
      completed,
      pending,
      rejected,
      completedPercent: Math.round((completed / totalRequests) * 100),
      rejectedPercent: Math.round((rejected / totalRequests) * 100),
      slaCompliance,
      avgResolution,
    }
  }, [])

  const handleExport = () => {
    // Export functionality
    console.log('Exporting dashboard data...')
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'HIGH':
      case 'URGENT':
        return 'text-red-600'
      case 'MEDIUM':
        return 'text-yellow-600'
      case 'LOW':
        return 'text-green-600'
      default:
        return 'text-gray-600'
    }
  }

  const getAgeColor = (age: string) => {
    const daysMatch = age.match(/(\d+)\s*days?/)
    const hoursMatch = age.match(/(\d+)\s*hours?/)
    
    if (daysMatch) {
      const days = parseInt(daysMatch[1])
      if (days >= 2) return 'bg-red-50'
      if (days === 1) return 'bg-orange-50'
    }
    
    if (hoursMatch) {
      const hours = parseInt(hoursMatch[1])
      if (hours >= 8) return 'bg-yellow-50'
    }
    
    return 'bg-white'
  }

  return (
    <div className="bg-gray-50 p-4 min-h-full">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-navy mb-2">Billing Operations Dashboard</h1>
            <p className="text-gray-600">Billing request operations and SLA performance overview</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-gray-500" />
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md bg-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan"
              >
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md bg-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan"
              />
              <span className="text-gray-500">to</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md bg-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan"
              />
            </div>
            <select
              value={selectedAnalyst}
              onChange={(e) => setSelectedAnalyst(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md bg-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan"
            >
              <option value="All">All Analysts</option>
              <option value="Susan Lee">Susan Lee</option>
              <option value="John Santos">John Santos</option>
              <option value="Maria Cruz">Maria Cruz</option>
              <option value="Pedro Reyes">Pedro Reyes</option>
            </select>
            <Button className="bg-yellow text-navy hover:bg-yellow/90" onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        {/* Section 1: Operations Summary */}
        <Card>
          <div className="bg-navy text-white px-4 py-3 rounded-t-lg">
            <h2 className="text-lg font-semibold">Operations Summary</h2>
          </div>
          <CardContent className="p-4">
            {/* AI Insights Box */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-4">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="h-4 w-4 text-[#FFD100]" />
                <span className="text-sm font-semibold text-[#FFD100]">✨ AI Insights</span>
              </div>
              <p className="text-sm text-gray-700">
                Billing Operations processed 245 requests this month with 94% SLA compliance. Average resolution time improved to 4.2 hours (▼0.8 hrs MOM). Top request type: Post Payment (35%). Attention needed: 8 requests pending over 24 hours.
              </p>
            </div>

            {/* KPI Cards Row - 6 cards in single row */}
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <Card className="bg-white">
                <CardContent className="p-4">
                  <p className="text-sm text-gray-600 mb-2">Total Requests</p>
                  <p className="text-2xl font-bold text-navy">{summaryMetrics.totalRequests}</p>
                  <p className="text-xs text-gray-500 mt-1">MTD</p>
                </CardContent>
              </Card>
              <Card className="bg-white">
                <CardContent className="p-4">
                  <p className="text-sm text-gray-600 mb-2">Completed</p>
                  <p className="text-2xl font-bold text-navy">{summaryMetrics.completed}</p>
                  <p className="text-xs text-gray-500 mt-1">({summaryMetrics.completedPercent}%)</p>
                </CardContent>
              </Card>
              <Card className="bg-white">
                <CardContent className="p-4">
                  <p className="text-sm text-gray-600 mb-2">Pending</p>
                  <p className={`text-2xl font-bold ${summaryMetrics.pending > 30 ? 'text-red-600' : summaryMetrics.pending > 15 ? 'text-yellow-600' : 'text-navy'}`}>
                    {summaryMetrics.pending}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">({Math.round((summaryMetrics.pending / summaryMetrics.totalRequests) * 100)}%)</p>
                </CardContent>
              </Card>
              <Card className="bg-white">
                <CardContent className="p-4">
                  <p className="text-sm text-gray-600 mb-2">Rejected</p>
                  <p className="text-2xl font-bold text-navy">{summaryMetrics.rejected}</p>
                  <p className="text-xs text-gray-500 mt-1">({summaryMetrics.rejectedPercent}%)</p>
                </CardContent>
              </Card>
              <Card className="bg-white">
                <CardContent className="p-4">
                  <p className="text-sm text-gray-600 mb-2">SLA Compliance</p>
                  <p className={`text-2xl font-bold ${summaryMetrics.slaCompliance >= 95 ? 'text-green-600' : summaryMetrics.slaCompliance >= 85 ? 'text-yellow-600' : 'text-red-600'}`}>
                    {summaryMetrics.slaCompliance}%
                  </p>
                </CardContent>
              </Card>
              <Card className="bg-white">
                <CardContent className="p-4">
                  <p className="text-sm text-gray-600 mb-2">Avg Resolution</p>
                  <p className="text-2xl font-bold text-navy">{summaryMetrics.avgResolution} hrs</p>
                </CardContent>
              </Card>
            </div>
          </CardContent>
        </Card>

        {/* Section 2: Request Volume - Side by Side */}
        <Card>
          <div className="bg-navy text-white px-4 py-3 rounded-t-lg">
            <h2 className="text-lg font-semibold">Request Volume</h2>
          </div>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Left Chart - Daily Request Volume */}
              <Card>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-base font-semibold text-navy">Daily Request Volume (Last 30 Days)</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={dailyRequestVolume}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis
                        dataKey="date"
                        stroke="#6b7280"
                        style={{ fontSize: '10px' }}
                        angle={-45}
                        textAnchor="end"
                        height={60}
                      />
                      <YAxis
                        stroke="#6b7280"
                        style={{ fontSize: '10px' }}
                      />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
                      />
                      <Legend />
                      <Bar dataKey="completed" stackId="a" fill="#10B981" name="Completed" />
                      <Bar dataKey="pending" stackId="a" fill="#F59E0B" name="Pending" />
                      <Bar dataKey="rejected" stackId="a" fill="#EF4444" name="Rejected" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Right Chart - Requests by Type (Donut) */}
              <Card>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-base font-semibold text-navy">Requests by Type</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie
                        data={requestsByType}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, count, percentage }) => `${name}: ${count} (${percentage}%)`}
                        outerRadius={100}
                        innerRadius={60}
                        fill="#8884d8"
                        dataKey="count"
                      >
                        {requestsByType.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={REQUEST_TYPE_COLORS[entry.type]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </CardContent>
        </Card>

        {/* Section 3: SLA Performance */}
        <Card>
          <div className="bg-navy text-white px-4 py-3 rounded-t-lg">
            <h2 className="text-lg font-semibold">SLA Performance</h2>
          </div>
          <CardContent className="p-4">
            {/* AI Insights Box */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-4">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="h-4 w-4 text-[#FFD100]" />
                <span className="text-sm font-semibold text-[#FFD100]">✨ AI Insights</span>
              </div>
              <p className="text-sm text-gray-700">
                SLA compliance at 94% exceeds target of 90%. Post Payment and Adjust Payment types showing higher resolution times. Recommend additional training on payment posting procedures.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Left Chart - SLA Compliance Trend */}
              <Card>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-base font-semibold text-navy">Weekly SLA Compliance</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <ResponsiveContainer width="100%" height={250}>
                    <LineChart data={slaTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis
                        dataKey="week"
                        stroke="#6b7280"
                        style={{ fontSize: '10px' }}
                      />
                      <YAxis
                        stroke="#6b7280"
                        style={{ fontSize: '10px' }}
                        domain={[80, 100]}
                        tickFormatter={(value) => `${value}%`}
                      />
                      <Tooltip
                        formatter={(value: number) => `${value}%`}
                        contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
                      />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="compliance"
                        stroke="#4ABFED"
                        strokeWidth={2}
                        name="SLA Compliance"
                        dot={{ r: 3 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="target"
                        stroke="#FFD100"
                        strokeWidth={2}
                        strokeDasharray="5 5"
                        name="Target (95%)"
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Right Table - SLA by Request Type */}
              <Card>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-base font-semibold text-navy">SLA by Type</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-sm">
                      <thead>
                        <tr className="bg-navy text-white">
                          <th className="px-2 py-2 text-left text-xs font-semibold">Type</th>
                          <th className="px-2 py-2 text-right text-xs font-semibold">SLA Target</th>
                          <th className="px-2 py-2 text-right text-xs font-semibold">Avg Time</th>
                          <th className="px-2 py-2 text-right text-xs font-semibold">Met %</th>
                          <th className="px-2 py-2 text-center text-xs font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {slaByType.map((item, index) => (
                          <tr
                            key={index}
                            className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}
                          >
                            <td className="px-2 py-2 text-xs text-gray-900">{item.type}</td>
                            <td className="px-2 py-2 text-xs text-right text-gray-600">{item.slaTarget} hrs</td>
                            <td className="px-2 py-2 text-xs text-right text-gray-600">{item.avgTime} hrs</td>
                            <td className="px-2 py-2 text-xs text-right font-semibold text-navy">{item.metPercent}%</td>
                            <td className="px-2 py-2 text-xs text-center">
                              {item.status === 'met' && <CheckCircle2 className="h-4 w-4 text-green-600 mx-auto" />}
                              {item.status === 'warning' && <AlertTriangle className="h-4 w-4 text-yellow-600 mx-auto" />}
                              {item.status === 'failed' && <XCircle className="h-4 w-4 text-red-600 mx-auto" />}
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

        {/* Section 4: Analyst Performance & Workload */}
        <Card>
          <div className="bg-navy text-white px-4 py-3 rounded-t-lg">
            <h2 className="text-lg font-semibold">Analyst Performance</h2>
          </div>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Left - Analyst Leaderboard */}
              <Card>
                <CardHeader className="p-4 pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base font-semibold text-navy">Analyst Performance</CardTitle>
                    <a href="#" className="text-xs text-cyan hover:underline flex items-center gap-1">
                      View All <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-sm">
                      <thead>
                        <tr className="bg-navy text-white">
                          <th className="px-2 py-2 text-center text-xs font-semibold">Rank</th>
                          <th className="px-2 py-2 text-left text-xs font-semibold">Analyst</th>
                          <th className="px-2 py-2 text-right text-xs font-semibold">Completed</th>
                          <th className="px-2 py-2 text-right text-xs font-semibold">Avg Time</th>
                          <th className="px-2 py-2 text-right text-xs font-semibold">SLA %</th>
                          <th className="px-2 py-2 text-right text-xs font-semibold">Rejection Rate</th>
                        </tr>
                      </thead>
                      <tbody>
                        {analystPerformance.map((analyst, index) => (
                          <tr
                            key={index}
                            className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}
                          >
                            <td className="px-2 py-2 text-xs text-center">
                              {analyst.rank <= 3 ? (
                                <Medal className={`h-4 w-4 mx-auto ${analyst.rank === 1 ? 'text-yellow-500' : analyst.rank === 2 ? 'text-gray-400' : 'text-amber-600'}`} />
                              ) : (
                                <span className="text-gray-600">{analyst.rank}</span>
                              )}
                            </td>
                            <td className="px-2 py-2 text-xs text-gray-900">{analyst.name}</td>
                            <td className="px-2 py-2 text-xs text-right text-gray-600">{analyst.completed}</td>
                            <td className="px-2 py-2 text-xs text-right text-gray-600">{analyst.avgTime} hrs</td>
                            <td className="px-2 py-2 text-xs text-right font-semibold text-navy">{analyst.slaPercent}%</td>
                            <td className="px-2 py-2 text-xs text-right text-gray-600">{analyst.rejectionRate}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              {/* Right - Current Workload */}
              <Card>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-base font-semibold text-navy">Current Workload</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={analystWorkload} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis type="number" stroke="#6b7280" style={{ fontSize: '10px' }} />
                      <YAxis
                        dataKey="name"
                        type="category"
                        stroke="#6b7280"
                        style={{ fontSize: '10px' }}
                        width={100}
                      />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
                      />
                      <Bar dataKey="pending" radius={[0, 4, 4, 0]}>
                        {analystWorkload.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={
                              entry.pending < 5
                                ? '#10B981'
                                : entry.pending <= 10
                                ? '#F59E0B'
                                : '#EF4444'
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </CardContent>
        </Card>

        {/* Section 5: Request Sources & Aging */}
        <Card>
          <div className="bg-navy text-white px-4 py-3 rounded-t-lg">
            <h2 className="text-lg font-semibold">Request Sources & Aging</h2>
          </div>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Left - Requests by Role */}
              <Card>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-base font-semibold text-navy">By Requester Role</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={requestsByRole} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis type="number" stroke="#6b7280" style={{ fontSize: '10px' }} />
                      <YAxis
                        dataKey="role"
                        type="category"
                        stroke="#6b7280"
                        style={{ fontSize: '10px' }}
                        width={120}
                      />
                      <Tooltip
                        formatter={(value: number, name: string, props: any) => [
                          `${value} (${props.payload.percentage}%)`,
                          'Count',
                        ]}
                        contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
                      />
                      <Bar dataKey="count" fill="#4ABFED" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Middle - Top Requestors */}
              <Card>
                <CardHeader className="p-4 pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base font-semibold text-navy">Top Requestors</CardTitle>
                    <a href="#" className="text-xs text-cyan hover:underline flex items-center gap-1">
                      View All <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-sm">
                      <thead>
                        <tr className="bg-navy text-white">
                          <th className="px-2 py-2 text-left text-xs font-semibold">Name</th>
                          <th className="px-2 py-2 text-left text-xs font-semibold">Role</th>
                          <th className="px-2 py-2 text-right text-xs font-semibold">Count</th>
                        </tr>
                      </thead>
                      <tbody>
                        {topRequestors.map((requestor, index) => (
                          <tr
                            key={index}
                            className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}
                          >
                            <td className="px-2 py-2 text-xs text-gray-900">{requestor.name}</td>
                            <td className="px-2 py-2 text-xs text-gray-600">{requestor.role}</td>
                            <td className="px-2 py-2 text-xs text-right font-semibold text-navy">{requestor.count}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              {/* Right - Pending Aging */}
              <Card>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-base font-semibold text-navy">Pending Aging</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="space-y-3">
                    {pendingAging.map((item, index) => (
                      <div key={index} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-4 h-4 rounded"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="text-sm text-gray-700">{item.category}</span>
                        </div>
                        <span className="text-sm font-semibold text-navy">{item.count}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </CardContent>
        </Card>

        {/* Section 6: Oldest Pending Requests */}
        <Card>
          <div className="bg-red-600 text-white px-4 py-3 rounded-t-lg">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Action Required - Oldest Pending Requests</h2>
              <a href="#" className="text-xs text-white hover:underline flex items-center gap-1">
                View All <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
          <CardContent className="p-4">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-navy text-white">
                    <th className="px-2 py-2 text-left text-xs font-semibold">Request ID</th>
                    <th className="px-2 py-2 text-left text-xs font-semibold">Type</th>
                    <th className="px-2 py-2 text-left text-xs font-semibold">Account</th>
                    <th className="px-2 py-2 text-left text-xs font-semibold">Requester</th>
                    <th className="px-2 py-2 text-left text-xs font-semibold">Priority</th>
                    <th className="px-2 py-2 text-left text-xs font-semibold">Age</th>
                    <th className="px-2 py-2 text-left text-xs font-semibold">Assigned To</th>
                    <th className="px-2 py-2 text-center text-xs font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {oldestPendingRequests.map((request, index) => (
                    <tr
                      key={index}
                      className={`${getAgeColor(request.age)} ${index % 2 === 0 ? '' : 'bg-opacity-50'}`}
                    >
                      <td className="px-2 py-2 text-xs text-gray-900 font-medium">{request.id}</td>
                      <td className="px-2 py-2 text-xs text-gray-700">{request.type}</td>
                      <td className="px-2 py-2 text-xs text-gray-700">{request.account}</td>
                      <td className="px-2 py-2 text-xs text-gray-700">{request.requester}</td>
                      <td className={`px-2 py-2 text-xs font-semibold ${getPriorityColor(request.priority)}`}>
                        {request.priority}
                      </td>
                      <td className="px-2 py-2 text-xs text-gray-700">{request.age}</td>
                      <td className="px-2 py-2 text-xs text-gray-700">{request.assignedTo}</td>
                      <td className="px-2 py-2 text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 px-2 text-xs"
                          onClick={() => console.log(`View ${request.id}`)}
                        >
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
