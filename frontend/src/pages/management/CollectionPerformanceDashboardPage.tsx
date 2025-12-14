import { useState, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
  TrendingUp,
  Download,
  Calendar,
  Sparkles,
  Medal,
  ArrowRight,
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
  ComposedChart,
} from 'recharts'
import { useAuthStore } from '@/store/authStore'
import { formatCurrency, formatPercent } from '@/lib/formatters'

// Types
interface SegmentData {
  segment: string
  target: number
  actual: number
  achievement: number
}

interface TeamPerformance {
  rank: number
  team: string
  lead: string
  target: number
  actual: number
  achievement: number
}

interface CollectorPerformance {
  rank: number
  name: string
  team: string
  achievement: number
  collection: number
}

interface CollectorNeedingAttention {
  name: string
  team: string
  achievement: number
  gapAmount: number
}

// Mock data generators
function generateMonthlyCollectionData() {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return months.map((month, index) => ({
    month,
    actual: 95000000 + (index * 2000000) + (Math.random() * 5000000),
    target: 100000000 + (index * 2000000),
  }))
}

function generateDailyCollectionData(monthKey?: string) {
  const days = []
  let year: number
  let month: number
  
  if (monthKey) {
    // Parse monthKey format: "YYYY-MM"
    const [y, m] = monthKey.split('-')
    year = parseInt(y, 10)
    month = parseInt(m, 10) - 1 // JavaScript months are 0-indexed
  } else {
    const today = new Date()
    year = today.getFullYear()
    month = today.getMonth()
  }
  
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  
  let cumulative = 0
  for (let day = 1; day <= daysInMonth; day++) {
    const daily = 40000000 + (Math.random() * 10000000)
    cumulative += daily
    days.push({
      day: day.toString(),
      daily,
      cumulative,
      targetRunRate: 45000000 * day,
    })
  }
  return days
}

function generateSegmentData(): SegmentData[] {
  return [
    { segment: 'KA', target: 600000000, actual: 520000000, achievement: 87 },
    { segment: 'SV', target: 400000000, actual: 350000000, achievement: 88 },
    { segment: 'EV & LGU', target: 200000000, actual: 160000000, achievement: 80 },
    { segment: 'OMNI', target: 150000000, actual: 120000000, achievement: 80 },
    { segment: 'GOV', target: 50000000, actual: 40000000, achievement: 80 },
  ]
}

function generateTeamPerformance(): TeamPerformance[] {
  return [
    { rank: 1, team: 'Team Alpha', lead: 'Ana Martinez', target: 120000000, actual: 144000000, achievement: 120 },
    { rank: 2, team: 'Team Beta', lead: 'Juan Santos', target: 110000000, actual: 107800000, achievement: 98 },
    { rank: 3, team: 'Team Gamma', lead: 'Maria Cruz', target: 100000000, actual: 92000000, achievement: 92 },
    { rank: 4, team: 'Team Delta', lead: 'Pedro Reyes', target: 95000000, actual: 80750000, achievement: 85 },
    { rank: 5, team: 'Team Epsilon', lead: 'Rosa Tan', target: 90000000, actual: 70200000, achievement: 78 },
  ]
}

function generateTopCollectors(): CollectorPerformance[] {
  return [
    { rank: 1, name: 'Maria Santos', team: 'Team Alpha', achievement: 135, collection: 58000000 },
    { rank: 2, name: 'Juan Dela Cruz', team: 'Team Alpha', achievement: 128, collection: 52000000 },
    { rank: 3, name: 'Ana Martinez', team: 'Team Beta', achievement: 122, collection: 48000000 },
    { rank: 4, name: 'Pedro Garcia', team: 'Team Gamma', achievement: 118, collection: 45000000 },
    { rank: 5, name: 'Rosa Villanueva', team: 'Team Beta', achievement: 115, collection: 42000000 },
  ]
}

function generateCollectorsNeedingAttention(): CollectorNeedingAttention[] {
  return [
    { name: 'John Doe', team: 'Team Epsilon', achievement: 65, gapAmount: 12000000 },
    { name: 'Jane Smith', team: 'Team Delta', achievement: 68, gapAmount: 10000000 },
    { name: 'Mike Johnson', team: 'Team Zeta', achievement: 70, gapAmount: 8000000 },
    { name: 'Sarah Lee', team: 'Team Epsilon', achievement: 72, gapAmount: 7500000 },
    { name: 'Tom Wilson', team: 'Team Delta', achievement: 75, gapAmount: 6000000 },
  ]
}

function generatePTPTrendData() {
  const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return months.map((month) => ({
    month,
    keptRate: 68 + Math.random() * 8,
    target: 75,
  }))
}

function generateDailyActivityData() {
  const days = []
  for (let day = 1; day <= 15; day++) {
    days.push({
      day: day.toString(),
      calls: 200 + Math.random() * 50,
      emails: 150 + Math.random() * 30,
      sms: 100 + Math.random() * 20,
    })
  }
  return days
}

function getMonthOptions(): Array<{ value: string; label: string }> {
  const options: Array<{ value: string; label: string }> = []
  const now = new Date()
  
  for (let i = 0; i < 12; i++) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    options.push({
      value: `${year}-${month}`,
      label: `${monthNames[date.getMonth()]} ${year}`,
    })
  }
  
  return options
}

export default function CollectionPerformanceDashboardPage() {
  const currentUser = useAuthStore((state) => state.currentUser)
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })
  const [selectedTeam, setSelectedTeam] = useState<string>('All')
  const [selectedSegment, setSelectedSegment] = useState<string>('All')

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

  // Mock data
  const collectionSummary = useMemo(() => ({
    target: 1400000000,
    actual: 1190000000,
    achievement: 85,
    dso: 45,
    efficiency: 78,
  }), [])

  const segmentData = useMemo(() => generateSegmentData(), [])
  const teamPerformance = useMemo(() => generateTeamPerformance(), [])
  const topCollectors = useMemo(() => generateTopCollectors(), [])
  const collectorsNeedingAttention = useMemo(() => generateCollectorsNeedingAttention(), [])
  const monthlyCollectionData = useMemo(() => generateMonthlyCollectionData(), [])
  const dailyCollectionData = useMemo(() => generateDailyCollectionData(selectedMonth), [selectedMonth])
  const ptpTrendData = useMemo(() => generatePTPTrendData(), [])
  const dailyActivityData = useMemo(() => generateDailyActivityData(), [])

  const monthOptions = useMemo(() => getMonthOptions(), [])

  // Get current month label for display
  const currentMonthLabel = useMemo(() => {
    const selected = monthOptions.find(opt => opt.value === selectedMonth)
    return selected ? selected.label : 'Current Month'
  }, [selectedMonth, monthOptions])

  const handleExport = () => {
    // Export functionality
    console.log('Exporting dashboard data...')
  }

  const getMedalIcon = (rank: number) => {
    if (rank === 1) return <Medal className="h-4 w-4 text-yellow-500" />
    if (rank === 2) return <Medal className="h-4 w-4 text-gray-400" />
    if (rank === 3) return <Medal className="h-4 w-4 text-amber-600" />
    return null
  }

  const getAchievementColor = (achievement: number) => {
    if (achievement >= 100) return 'text-green-600'
    if (achievement >= 80) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getAchievementBadgeColor = (achievement: number) => {
    if (achievement >= 100) return 'bg-green text-white'
    if (achievement >= 80) return 'bg-yellow text-navy'
    return 'bg-red text-white'
  }

  return (
    <div className="bg-gray-50 p-4 min-h-full">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-navy mb-2">Collection Performance Dashboard</h1>
            <p className="text-gray-600">Collection metrics and team performance overview</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-gray-500" />
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md bg-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan"
              >
                {monthOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <select
              value={selectedTeam}
              onChange={(e) => setSelectedTeam(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md bg-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan"
            >
              <option value="All">All Teams</option>
              <option value="Alpha">Team Alpha</option>
              <option value="Beta">Team Beta</option>
              <option value="Gamma">Team Gamma</option>
            </select>
            <select
              value={selectedSegment}
              onChange={(e) => setSelectedSegment(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md bg-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan"
            >
              <option value="All">All Segments</option>
              <option value="KA">KA</option>
              <option value="SV">SV</option>
              <option value="EV & LGU">EV & LGU</option>
              <option value="OMNI">OMNI</option>
              <option value="GOV">GOV</option>
            </select>
            <Button className="bg-yellow text-navy hover:bg-yellow/90" onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        {/* Section 1: Collection Summary */}
        <Card>
          <div className="bg-navy text-white px-4 py-3 rounded-t-lg">
            <h2 className="text-lg font-semibold">Collection Summary</h2>
          </div>
          <CardContent className="p-4">
            {/* AI Insights Box */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-4">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="h-4 w-4 text-[#FFD100]" />
                <span className="text-sm font-semibold text-[#FFD100]">✨ AI Insights</span>
              </div>
              <p className="text-sm text-gray-700">
                MTD Collection reached {formatCurrency(collectionSummary.actual)} ({formatPercent(collectionSummary.achievement)} of target), with 15 days remaining. Top performing teams include Team Alpha ({formatPercent(120)} achievement) and Team Beta ({formatPercent(98)} achievement). Focus areas: Key Accounts segment showing {formatPercent(72)} achievement.
              </p>
            </div>

            {/* KPI Cards Row */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <Card className="bg-white">
                <CardContent className="p-4">
                  <p className="text-sm text-gray-600 mb-2">Collection Target</p>
                  <p className="text-xl font-bold text-navy">
                    {formatCurrency(collectionSummary.target)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">MTD Target</p>
                </CardContent>
              </Card>
              <Card className="bg-white">
                <CardContent className="p-4">
                  <p className="text-sm text-gray-600 mb-2">Collection Actual</p>
                  <p className={`text-xl font-bold ${collectionSummary.achievement >= 100 ? 'text-green-600' : collectionSummary.achievement >= 80 ? 'text-yellow-600' : 'text-red-600'}`}>
                    {formatCurrency(collectionSummary.actual)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">MTD Actual</p>
                </CardContent>
              </Card>
              <Card className="bg-white">
                <CardContent className="p-4">
                  <p className="text-sm text-gray-600 mb-2">Achievement</p>
                  <p className={`text-xl font-bold ${getAchievementColor(collectionSummary.achievement)}`}>
                    {formatPercent(collectionSummary.achievement)}
                  </p>
                  <Progress value={collectionSummary.achievement} className="h-2 mt-2" />
                </CardContent>
              </Card>
              <Card className="bg-white">
                <CardContent className="p-4">
                  <p className="text-sm text-gray-600 mb-2">DSO</p>
                  <p className="text-xl font-bold text-navy">
                    {collectionSummary.dso} days
                  </p>
                </CardContent>
              </Card>
              <Card className="bg-white">
                <CardContent className="p-4">
                  <p className="text-sm text-gray-600 mb-2">Collection Efficiency</p>
                  <p className="text-xl font-bold text-navy">
                    {formatPercent(collectionSummary.efficiency)}
                  </p>
                </CardContent>
              </Card>
            </div>
          </CardContent>
        </Card>

        {/* Section 2: Collection Trends (Side by Side) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Left Chart - Monthly Collection vs Target */}
          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base font-semibold text-navy">Monthly Collection vs Target</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <ResponsiveContainer width="100%" height={280}>
                <ComposedChart data={monthlyCollectionData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="month"
                    stroke="#6b7280"
                    style={{ fontSize: '12px' }}
                  />
                  <YAxis
                    stroke="#6b7280"
                    style={{ fontSize: '12px' }}
                    tickFormatter={(value) => `₱${(value / 1000000).toFixed(0)}M`}
                  />
                  <Tooltip
                    formatter={(value: number, name: string) => {
                      if (name === 'target') {
                        return [formatCurrency(value), 'Target']
                      }
                      return [formatCurrency(value), 'Actual']
                    }}
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
                  />
                  <Legend />
                  <Bar dataKey="actual" fill="#4ABFED" name="Actual" />
                  <Line
                    type="monotone"
                    dataKey="target"
                    stroke="#FFD100"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    name="Target"
                    dot={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Right Chart - Daily Collection (Current Month) */}
          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base font-semibold text-navy">Daily Collection - {currentMonthLabel}</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <ResponsiveContainer width="100%" height={280}>
                <ComposedChart data={dailyCollectionData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="day"
                    stroke="#6b7280"
                    style={{ fontSize: '12px' }}
                  />
                  <YAxis
                    yAxisId="left"
                    stroke="#6b7280"
                    style={{ fontSize: '12px' }}
                    tickFormatter={(value) => `₱${(value / 1000000).toFixed(0)}M`}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    stroke="#6b7280"
                    style={{ fontSize: '12px' }}
                    tickFormatter={(value) => `₱${(value / 1000000).toFixed(0)}M`}
                  />
                  <Tooltip
                    formatter={(value: number, name: string) => formatCurrency(value)}
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
                  />
                  <Legend />
                  <Bar yAxisId="left" dataKey="daily" fill="#4ABFED" name="Daily" />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="cumulative"
                    stroke="#10B981"
                    strokeWidth={2}
                    name="Cumulative"
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="targetRunRate"
                    stroke="#FFD100"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    name="Target Run Rate"
                    dot={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Section 3: Segment & Team Performance (Side by Side) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Left - Collection by Segment */}
          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base font-semibold text-navy">Collection by Segment</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <ResponsiveContainer width="100%" height={250}>
                <BarChart
                  data={segmentData}
                  layout="vertical"
                  margin={{ top: 5, right: 30, left: 80, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    type="number"
                    stroke="#6b7280"
                    style={{ fontSize: '12px' }}
                    tickFormatter={(value) => `₱${(value / 1000000).toFixed(0)}M`}
                  />
                  <YAxis
                    dataKey="segment"
                    type="category"
                    stroke="#6b7280"
                    style={{ fontSize: '12px' }}
                    width={75}
                  />
                  <Tooltip
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
                  />
                  <Legend />
                  <Bar dataKey="target" fill="#9CA3AF" name="Target" />
                  <Bar dataKey="actual" fill="#4ABFED" name="Actual" />
                </BarChart>
              </ResponsiveContainer>
              <div className="mt-2 text-xs text-gray-600">
                {segmentData.map((seg) => (
                  <div key={seg.segment} className="flex items-center justify-between mb-1">
                    <span>{seg.segment}:</span>
                    <span className={getAchievementColor(seg.achievement)}>
                      {formatPercent(seg.achievement)}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Right - Team Leaderboard */}
          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-base font-semibold text-navy">Team Performance</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-navy text-white">
                      <th className="px-2 py-2 text-left text-xs font-semibold">Rank</th>
                      <th className="px-2 py-2 text-left text-xs font-semibold">Team</th>
                      <th className="px-2 py-2 text-left text-xs font-semibold">Lead</th>
                      <th className="px-2 py-2 text-right text-xs font-semibold">Target</th>
                      <th className="px-2 py-2 text-right text-xs font-semibold">Actual</th>
                      <th className="px-2 py-2 text-right text-xs font-semibold">Achievement</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teamPerformance.map((team, index) => (
                      <tr
                        key={index}
                        className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}
                      >
                        <td className="px-2 py-2 text-xs text-gray-900">
                          <div className="flex items-center gap-1">
                            {getMedalIcon(team.rank)}
                            <span>{team.rank}</span>
                          </div>
                        </td>
                        <td className="px-2 py-2 text-xs text-gray-900 font-medium">{team.team}</td>
                        <td className="px-2 py-2 text-xs text-gray-600">{team.lead}</td>
                        <td className="px-2 py-2 text-xs text-right text-gray-700">
                          {formatCurrency(team.target)}
                        </td>
                        <td className="px-2 py-2 text-xs text-right text-gray-700">
                          {formatCurrency(team.actual)}
                        </td>
                        <td className="px-2 py-2 text-xs text-right">
                          <Badge className={getAchievementBadgeColor(team.achievement)}>
                            {formatPercent(team.achievement)}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-3 text-right">
                <a href="#" className="text-xs text-cyan hover:underline flex items-center justify-end gap-1">
                  View All <ArrowRight className="h-3 w-3" />
                </a>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Section 4: Collector Performance */}
        <Card>
          <div className="bg-navy text-white px-4 py-3 rounded-t-lg">
            <h2 className="text-lg font-semibold">Collector Performance</h2>
          </div>
          <CardContent className="p-4">
            {/* AI Insights Box */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-4">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="h-4 w-4 text-[#FFD100]" />
                <span className="text-sm font-semibold text-[#FFD100]">✨ AI Insights</span>
              </div>
              <p className="text-sm text-gray-700">
                Top performer Maria Santos achieved {formatPercent(135)} of target. 3 collectors are below {formatPercent(70)} achievement and require attention. Average collection per analyst is {formatCurrency(45000000)}.
              </p>
            </div>

            {/* Two Tables Side by Side */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Left Table - Top Collectors */}
              <Card>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-base font-semibold text-navy">Top 5 Collectors</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-sm">
                      <thead>
                        <tr className="bg-navy text-white">
                          <th className="px-2 py-2 text-left text-xs font-semibold">Rank</th>
                          <th className="px-2 py-2 text-left text-xs font-semibold">Name</th>
                          <th className="px-2 py-2 text-left text-xs font-semibold">Team</th>
                          <th className="px-2 py-2 text-right text-xs font-semibold">Achievement</th>
                          <th className="px-2 py-2 text-right text-xs font-semibold">Collection</th>
                        </tr>
                      </thead>
                      <tbody>
                        {topCollectors.map((collector, index) => (
                          <tr
                            key={index}
                            className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}
                          >
                            <td className="px-2 py-2 text-xs text-gray-900">
                              <div className="flex items-center gap-1">
                                {getMedalIcon(collector.rank)}
                                <span>{collector.rank}</span>
                              </div>
                            </td>
                            <td className="px-2 py-2 text-xs text-gray-900 font-medium">{collector.name}</td>
                            <td className="px-2 py-2 text-xs text-gray-600">{collector.team}</td>
                            <td className="px-2 py-2 text-xs text-right">
                              <Badge className={getAchievementBadgeColor(collector.achievement)}>
                                {formatPercent(collector.achievement)}
                              </Badge>
                            </td>
                            <td className="px-2 py-2 text-xs text-right font-semibold text-navy">
                              {formatCurrency(collector.collection)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              {/* Right Table - Collectors Needing Attention */}
              <Card>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-base font-semibold text-navy">Below Target (&lt;80%)</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-sm">
                      <thead>
                        <tr className="bg-red text-white">
                          <th className="px-2 py-2 text-left text-xs font-semibold">Name</th>
                          <th className="px-2 py-2 text-left text-xs font-semibold">Team</th>
                          <th className="px-2 py-2 text-right text-xs font-semibold">Achievement</th>
                          <th className="px-2 py-2 text-right text-xs font-semibold">Gap Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {collectorsNeedingAttention.map((collector, index) => (
                          <tr
                            key={index}
                            className={`${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'} border-l-4 border-red`}
                          >
                            <td className="px-2 py-2 text-xs text-gray-900 font-medium">{collector.name}</td>
                            <td className="px-2 py-2 text-xs text-gray-600">{collector.team}</td>
                            <td className="px-2 py-2 text-xs text-right text-red-600 font-semibold">
                              {formatPercent(collector.achievement)}
                            </td>
                            <td className="px-2 py-2 text-xs text-right font-semibold text-red-600">
                              {formatCurrency(collector.gapAmount)}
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

        {/* Section 5: PTP & Activity Metrics */}
        <Card>
          <div className="bg-navy text-white px-4 py-3 rounded-t-lg">
            <h2 className="text-lg font-semibold">PTP & Contact Performance</h2>
          </div>
          <CardContent className="p-4">
            {/* KPI Cards Row */}
            <div className="grid grid-cols-1 md:grid-cols-6 gap-4 mb-4">
              <Card className="bg-white">
                <CardContent className="p-4">
                  <p className="text-sm text-gray-600 mb-2">PTP Count</p>
                  <p className="text-xl font-bold text-navy">2,450</p>
                </CardContent>
              </Card>
              <Card className="bg-white">
                <CardContent className="p-4">
                  <p className="text-sm text-gray-600 mb-2">PTP Amount</p>
                  <p className="text-xl font-bold text-navy">{formatCurrency(890000000)}</p>
                </CardContent>
              </Card>
              <Card className="bg-white">
                <CardContent className="p-4">
                  <p className="text-sm text-gray-600 mb-2">PTP Kept Rate</p>
                  <p className="text-xl font-bold text-navy">{formatPercent(72)}</p>
                </CardContent>
              </Card>
              <Card className="bg-white">
                <CardContent className="p-4">
                  <p className="text-sm text-gray-600 mb-2">Contact Rate</p>
                  <p className="text-xl font-bold text-navy">{formatPercent(85)}</p>
                </CardContent>
              </Card>
              <Card className="bg-white">
                <CardContent className="p-4">
                  <p className="text-sm text-gray-600 mb-2">RPC Rate</p>
                  <p className="text-xl font-bold text-navy">{formatPercent(62)}</p>
                </CardContent>
              </Card>
              <Card className="bg-white">
                <CardContent className="p-4">
                  <p className="text-sm text-gray-600 mb-2">Activities</p>
                  <p className="text-xl font-bold text-navy">12,450</p>
                </CardContent>
              </Card>
            </div>

            {/* Two Charts Side by Side */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Left Chart - PTP Trend */}
              <Card>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-base font-semibold text-navy">PTP Kept Rate Trend</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={ptpTrendData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis
                        dataKey="month"
                        stroke="#6b7280"
                        style={{ fontSize: '12px' }}
                      />
                      <YAxis
                        stroke="#6b7280"
                        style={{ fontSize: '12px' }}
                        tickFormatter={(value) => `${value}%`}
                      />
                      <Tooltip
                        formatter={(value: number) => `${value.toFixed(1)}%`}
                        contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
                      />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="keptRate"
                        stroke="#4ABFED"
                        strokeWidth={2}
                        name="Kept Rate"
                        dot={{ r: 3 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="target"
                        stroke="#FFD100"
                        strokeWidth={2}
                        strokeDasharray="5 5"
                        name="Target"
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Right Chart - Daily Activity */}
              <Card>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-base font-semibold text-navy">Daily Activity Volume</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={dailyActivityData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis
                        dataKey="day"
                        stroke="#6b7280"
                        style={{ fontSize: '12px' }}
                      />
                      <YAxis
                        stroke="#6b7280"
                        style={{ fontSize: '12px' }}
                      />
                      <Tooltip
                        formatter={(value: number) => value.toFixed(0)}
                        contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
                      />
                      <Legend />
                      <Bar dataKey="calls" stackId="a" fill="#4ABFED" name="Calls" />
                      <Bar dataKey="emails" stackId="a" fill="#10B981" name="Emails" />
                      <Bar dataKey="sms" stackId="a" fill="#FFD100" name="SMS" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
