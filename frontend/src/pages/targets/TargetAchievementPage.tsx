import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { mockApi } from '@/api/mockApi'
import { formatCurrency, formatPercent } from '@/lib/formatters'
import type { TargetAchievement } from '@/types'
import {
  Calendar,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Download,
  BarChart3,
  FileBarChart,
} from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart as RechartsPieChart, Pie, Cell } from 'recharts'

export default function TargetAchievementPage() {
  // Get current month in YYYY-MM format
  const getCurrentMonth = () => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  }

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth())

  const { data: achievementData, isLoading } = useQuery({
    queryKey: ['targets', 'achievement', selectedMonth],
    queryFn: () => mockApi.targets.getAchievement(selectedMonth),
  })

  const handleExport = () => {
    if (!achievementData) return

    // Create CSV content
    const headers = [
      'Collector Name',
      'Team',
      'Target Amount',
      'Actual Amount',
      'Achievement %',
      'Status',
      'DSO Target',
      'DSO Actual',
      'Contact Rate Target',
      'Contact Rate Actual',
      'PTP Rate Target',
      'PTP Rate Actual',
      'PTP Kept Rate Target',
      'PTP Kept Rate Actual',
    ]

    const rows = achievementData.achievements.map((a) => [
      a.collector_name,
      a.team_name,
      a.target_amount,
      a.actual_amount,
      a.achievement_percent.toFixed(2),
      a.status,
      a.dso_target,
      a.dso_actual,
      a.contact_rate_target,
      a.contact_rate_actual,
      a.ptp_rate_target,
      a.ptp_rate_actual,
      a.ptp_kept_rate_target,
      a.ptp_kept_rate_actual,
    ])

    const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `target_achievement_${selectedMonth}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <p className="text-gray-600">Loading achievement data...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!achievementData) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <p className="text-red-600">Failed to load achievement data</p>
          </div>
        </div>
      </div>
    )
  }

  // Prepare chart data
  const barChartData = achievementData.achievements
    .sort((a, b) => b.achievement_percent - a.achievement_percent)
    .slice(0, 10)
    .map((a) => ({
      name: a.collector_name.split(' ')[0], // First name only for chart
      target: a.target_amount,
      actual: a.actual_amount,
    }))

  const pieChartData = [
    { name: 'On Track', value: achievementData.onTrack, color: '#10B981' },
    { name: 'At Risk', value: achievementData.atRisk, color: '#F59E0B' },
    { name: 'Below Target', value: achievementData.belowTarget, color: '#EF4444' },
  ]

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-navy mb-2">Target Achievement</h1>
            <p className="text-gray-600">View actual performance vs targets</p>
          </div>
          <Button
            onClick={handleExport}
            className="bg-yellow text-navy hover:bg-yellow/90"
          >
            <Download className="h-4 w-4 mr-2" />
            Export to Excel
          </Button>
        </div>

        {/* Month Selector */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-cyan" />
              Select Month
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-48"
            />
          </CardContent>
        </Card>

        {/* Achievement Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-cyan" />
                Overall Achievement
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-navy">
                {formatPercent(achievementData.overallAchievement)}
              </div>
              <div className="text-sm text-gray-600 mt-1">Average across all collectors</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green" />
                On Track
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-navy">{achievementData.onTrack}</div>
              <div className="text-sm text-gray-600 mt-1">≥90% achievement</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber" />
                At Risk
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-navy">{achievementData.atRisk}</div>
              <div className="text-sm text-gray-600 mt-1">70-89% achievement</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <XCircle className="h-4 w-4 text-red" />
                Below Target
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-navy">{achievementData.belowTarget}</div>
              <div className="text-sm text-gray-600 mt-1">&lt;70% achievement</div>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Bar Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-cyan" />
                Target vs Actual (Top 10 Collectors)
              </CardTitle>
              <CardDescription>Collection target vs actual performance</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={barChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="name"
                    stroke="#6b7280"
                    style={{ fontSize: '12px' }}
                  />
                  <YAxis
                    stroke="#6b7280"
                    style={{ fontSize: '12px' }}
                    tickFormatter={(value) => `₱${(value / 1000000).toFixed(1)}M`}
                  />
                  <Tooltip
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
                  />
                  <Legend />
                  <Bar dataKey="target" fill="#4ABFED" name="Target" />
                  <Bar dataKey="actual" fill="#10B981" name="Actual" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Pie Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileBarChart className="h-5 w-5 text-cyan" />
                Achievement Distribution
              </CardTitle>
              <CardDescription>Status breakdown across collectors</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <RechartsPieChart>
                  <Pie
                    data={pieChartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </RechartsPieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Achievement Table */}
        <Card>
          <CardHeader>
            <CardTitle>Achievement Details</CardTitle>
            <CardDescription>
              Detailed performance metrics for each collector
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50">
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                      Collector Name
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                      Team
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                      Target Amount
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                      Actual Amount
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                      Achievement %
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {achievementData.achievements.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                        No achievement data found for this month
                      </td>
                    </tr>
                  ) : (
                    achievementData.achievements
                      .sort((a, b) => b.achievement_percent - a.achievement_percent)
                      .map((achievement, index) => {
                        const statusColors = {
                          ON_TRACK: 'bg-green text-white',
                          AT_RISK: 'bg-amber text-white',
                          BELOW_TARGET: 'bg-red text-white',
                        }

                        return (
                          <tr
                            key={index}
                            className="border-b border-gray-200 hover:bg-gray-50"
                          >
                            <td className="px-4 py-3 text-sm font-medium text-navy">
                              {achievement.collector_name}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-600">
                              {achievement.team_name}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-600">
                              {formatCurrency(achievement.target_amount)}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-600">
                              {formatCurrency(achievement.actual_amount)}
                            </td>
                            <td className="px-4 py-3 text-sm font-semibold">
                              {formatPercent(achievement.achievement_percent)}
                            </td>
                            <td className="px-4 py-3 text-sm">
                              <Badge className={statusColors[achievement.status]}>
                                {achievement.status.replace('_', ' ')}
                              </Badge>
                            </td>
                          </tr>
                        )
                      })
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

