import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  TrendingUp,
  TrendingDown,
  Download,
  Calendar,
  BarChart3,
  Sparkles,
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
interface MonthlyARData {
  month: string
  monthKey: string // YYYYMM format
  active: number
  historic: number
  total: number
}

interface SegmentARData {
  segment: string
  '0-6months': number
  '7-12months': number
  '13months+': number
  historic: number
  total: number
}

interface MonthlyLOARData {
  month: string
  monthKey: string
  loar: number
}

interface LOARAccount {
  gbuName: string
  tribe: string
  ar1to2Years: number
  arOver2Years: number
  arTotal: number
}

interface MonthlyDQData {
  month: string
  monthKey: string
  actualDQ: number
  targetDQ: number
  dq60: number
}

interface DQAccount {
  gbuName: string
  tribe: string
  dqCount: number
  dqAR: number
  totalActiveAR: number
}

interface MonthlyChurnData {
  month: string
  monthKey: string
  churn: number
  termination: number
  disconnection: number
}

interface ChurnAccount {
  accountName: string
  tribe: string
  ar: number
}

interface TerminationAccount {
  accountName: string
  tribe: string
  ar: number
}

interface DisconnectionAccount {
  accountName: string
  tribe: string
  ar: number
  daysDisconnected: number
}

// Helper functions
function formatAmountInBillions(amount: number): string {
  return `${(amount / 1000000000).toFixed(1)}B`
}

function formatAmountInMillions(amount: number): string {
  return `${(amount / 1000000).toFixed(1)}M`
}

function formatMonthKey(monthKey: string): string {
  const year = monthKey.substring(0, 4)
  const month = monthKey.substring(4, 6)
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${monthNames[parseInt(month) - 1]} ${year}`
}

function getCurrentMonthKey(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  return `${year}${month}`
}

function getMonthOptions(): Array<{ value: string; label: string }> {
  const options: Array<{ value: string; label: string }> = []
  const now = new Date()
  
  for (let i = 0; i < 12; i++) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const monthKey = `${year}${month}`
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    options.push({
      value: monthKey,
      label: `${monthNames[date.getMonth()]} ${year}`,
    })
  }
  
  return options
}

// Mock data generators
function generateMonthlyARData(): MonthlyARData[] {
  const data: MonthlyARData[] = []
  const now = new Date()
  
  for (let i = 12; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const monthKey = `${year}${month}`
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    
    // Generate decreasing trend with seasonal variations
    const baseTotal = 7200000000 - (i * 25000000) // Decreasing trend
    const seasonalVariation = Math.sin(i * 0.5) * 50000000 // Seasonal variation
    const total = baseTotal + seasonalVariation
    
    const active = total * (0.60 + Math.random() * 0.05) // 60-65% active
    const historic = total - active
    
    data.push({
      month: `${monthNames[date.getMonth()]} ${year}`,
      monthKey,
      active,
      historic,
      total,
    })
  }
  
  return data
}

function generateSegmentARData(): SegmentARData[] {
  return [
    {
      segment: 'KA',
      '0-6months': 1800000000,
      '7-12months': 600000000,
      '13months+': 300000000,
      historic: 0,
      total: 2700000000, // 2.7B
    },
    {
      segment: 'SV',
      '0-6months': 1100000000,
      '7-12months': 400000000,
      '13months+': 200000000,
      historic: 0,
      total: 1700000000, // 1.7B
    },
    {
      segment: 'NO TRIBE/UNASSIGNED',
      '0-6months': 900000000,
      '7-12months': 350000000,
      '13months+': 150000000,
      historic: 0,
      total: 1400000000, // 1.4B
    },
    {
      segment: 'EV & LGU',
      '0-6months': 450000000,
      '7-12months': 150000000,
      '13months+': 94300000,
      historic: 0,
      total: 694300000, // 694.3M
    },
    {
      segment: 'OMNI',
      '0-6months': 220000000,
      '7-12months': 90000000,
      '13months+': 42100000,
      historic: 0,
      total: 352100000, // 352.1M
    },
    {
      segment: 'GOV',
      '0-6months': 65000000,
      '7-12months': 25000000,
      '13months+': 13200000,
      historic: 0,
      total: 103200000, // 103.2M (shown as 3.2M in image, but using calculated total)
    },
  ]
}

function generateMonthlyLOARData(): MonthlyLOARData[] {
  const data: MonthlyLOARData[] = []
  const now = new Date()
  
  for (let i = 12; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const monthKey = `${year}${month}`
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    
    // Generate decreasing trend
    const loar = 420000000 - (i * 3000000) + (Math.random() * 20000000 - 10000000)
    
    data.push({
      month: `${monthNames[date.getMonth()]} ${year}`,
      monthKey,
      loar: Math.max(350000000, loar),
    })
  }
  
  return data
}

function generateLOARAccounts(): LOARAccount[] {
  return [
    { gbuName: 'National Grid Corporation', tribe: 'KA', ar1to2Years: 19600000, arOver2Years: 12200000, arTotal: 31800000 },
    { gbuName: 'Eastern Telecommunications', tribe: 'SV', ar1to2Years: 0, arOver2Years: 19400000, arTotal: 19400000 },
    { gbuName: 'HGC Global Communications', tribe: 'KA', ar1to2Years: 16800000, arOver2Years: 0, arTotal: 16800000 },
    { gbuName: 'Ayala Corporation', tribe: 'KA', ar1to2Years: 3700000, arOver2Years: 13200000, arTotal: 16900000 },
    { gbuName: 'SM Prime Holdings', tribe: 'KA', ar1to2Years: 15200000, arOver2Years: 0, arTotal: 15200000 },
    { gbuName: 'Robinsons Land Corporation', tribe: 'SV', ar1to2Years: 14500000, arOver2Years: 0, arTotal: 14500000 },
    { gbuName: 'Metro Pacific Investments', tribe: 'KA', ar1to2Years: 0, arOver2Years: 13800000, arTotal: 13800000 },
    { gbuName: 'JG Summit Holdings', tribe: 'SV', ar1to2Years: 12800000, arOver2Years: 0, arTotal: 12800000 },
    { gbuName: 'Aboitiz Equity Ventures', tribe: 'KA', ar1to2Years: 0, arOver2Years: 11500000, arTotal: 11500000 },
    { gbuName: 'San Miguel Corporation', tribe: 'KA', ar1to2Years: 9800000, arOver2Years: 0, arTotal: 9800000 },
  ]
}

function generateMonthlyDQData(): MonthlyDQData[] {
  const data: MonthlyDQData[] = []
  const now = new Date()
  
  for (let i = 12; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const monthKey = `${year}${month}`
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    
    // Generate improving trend
    const actualDQ = 5.2 - (i * 0.04) + (Math.random() * 0.2 - 0.1)
    const targetDQ = 4.5
    const dq60 = actualDQ * 1.9 + (Math.random() * 0.3 - 0.15)
    
    data.push({
      month: `${monthNames[date.getMonth()]} ${year}`,
      monthKey,
      actualDQ: Math.max(4.0, actualDQ),
      targetDQ,
      dq60: Math.max(7.0, dq60),
    })
  }
  
  return data
}

function generateDQAccounts(): DQAccount[] {
  return [
    { gbuName: 'Gateway Infrastructure Inc', tribe: 'KA', dqCount: 28, dqAR: 220900000, totalActiveAR: 450000000 },
    { gbuName: 'Singapore Telecommunications', tribe: 'SV', dqCount: 22, dqAR: 55600000, totalActiveAR: 320000000 },
    { gbuName: 'National Grid Corporation', tribe: 'KA', dqCount: 3410, dqAR: 52100000, totalActiveAR: 180000000 },
    { gbuName: 'PLDT Inc', tribe: 'KA', dqCount: 15, dqAR: 48500000, totalActiveAR: 280000000 },
    { gbuName: 'Converge ICT Solutions', tribe: 'SV', dqCount: 12, dqAR: 42000000, totalActiveAR: 195000000 },
    { gbuName: 'Globe Telecom', tribe: 'KA', dqCount: 8, dqAR: 38500000, totalActiveAR: 150000000 },
    { gbuName: 'DITO Telecommunity', tribe: 'SV', dqCount: 18, dqAR: 32000000, totalActiveAR: 125000000 },
    { gbuName: 'Eastern Telecommunications', tribe: 'SV', dqCount: 6, dqAR: 28500000, totalActiveAR: 98000000 },
    { gbuName: 'HGC Global Communications', tribe: 'KA', dqCount: 9, dqAR: 24500000, totalActiveAR: 110000000 },
    { gbuName: 'Metro Pacific Investments', tribe: 'KA', dqCount: 5, dqAR: 22000000, totalActiveAR: 85000000 },
  ]
}

function generateMonthlyChurnData(): MonthlyChurnData[] {
  const data: MonthlyChurnData[] = []
  const now = new Date()
  
  // Last 6 months data
  const churnValues = [15000000, 18000000, 12000000, 14000000, 16000000, 20000000]
  const terminationValues = [8000000, 10000000, 7000000, 9000000, 11000000, 12000000]
  const disconnectionValues = [25000000, 22000000, 28000000, 20000000, 24000000, 30000000]
  
  for (let i = 5; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const monthKey = `${year}${month}`
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    
    data.push({
      month: `${monthNames[date.getMonth()]} ${year}`,
      monthKey,
      churn: churnValues[i],
      termination: terminationValues[i],
      disconnection: disconnectionValues[i],
    })
  }
  
  return data
}

function generateChurnAccounts(): ChurnAccount[] {
  return [
    { accountName: 'Globe Fintech Inc', tribe: 'KA', ar: 4200000 },
    { accountName: 'Tech Solutions Corp', tribe: 'SV', ar: 3800000 },
    { accountName: 'Manila Industries', tribe: 'KA', ar: 3100000 },
    { accountName: 'Pacific Trading', tribe: 'OMNI', ar: 2500000 },
    { accountName: 'Metro Services', tribe: 'EV & LGU', ar: 2000000 },
  ]
}

function generateTerminationAccounts(): TerminationAccount[] {
  return [
    { accountName: 'Delinquent Corp', tribe: 'KA', ar: 5500000 },
    { accountName: 'Non-Payer Inc', tribe: 'SV', ar: 4200000 },
    { accountName: 'Default Holdings', tribe: 'KA', ar: 3800000 },
    { accountName: 'Overdue LLC', tribe: 'OMNI', ar: 2900000 },
    { accountName: 'Suspended Co', tribe: 'GOV', ar: 2100000 },
  ]
}

function generateDisconnectionAccounts(): DisconnectionAccount[] {
  return [
    { accountName: 'Pending Payment Corp', tribe: 'KA', ar: 8200000, daysDisconnected: 45 },
    { accountName: 'Under Review Inc', tribe: 'SV', ar: 6500000, daysDisconnected: 30 },
    { accountName: 'Dispute Holdings', tribe: 'KA', ar: 5100000, daysDisconnected: 60 },
    { accountName: 'Temp Suspend LLC', tribe: 'EV & LGU', ar: 4200000, daysDisconnected: 15 },
    { accountName: 'Payment Delay Co', tribe: 'OMNI', ar: 3800000, daysDisconnected: 22 },
  ]
}

export default function PortfolioDashboardPage() {
  const currentUser = useAuthStore((state) => state.currentUser)
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey())
  const [selectedSegment, setSelectedSegment] = useState<string>('All')
  const [selectedTribe, setSelectedTribe] = useState<string>('All')
  const [selectedSquad, setSelectedSquad] = useState<string>('All')
  const [selectedGBU, setSelectedGBU] = useState<string>('All')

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
  const monthlyARData = useMemo(() => generateMonthlyARData(), [])
  const segmentARData = useMemo(() => generateSegmentARData(), [])
  const monthlyLOARData = useMemo(() => generateMonthlyLOARData(), [])
  const loarAccounts = useMemo(() => generateLOARAccounts(), [])
  const monthlyDQData = useMemo(() => generateMonthlyDQData(), [])
  const dqAccounts = useMemo(() => generateDQAccounts(), [])
  const monthlyChurnData = useMemo(() => generateMonthlyChurnData(), [])
  const churnAccounts = useMemo(() => generateChurnAccounts(), [])
  const terminationAccounts = useMemo(() => generateTerminationAccounts(), [])
  const disconnectionAccounts = useMemo(() => generateDisconnectionAccounts(), [])
  
  // Calculate churn metrics
  const churnMetrics = useMemo(() => {
    const latest = monthlyChurnData[monthlyChurnData.length - 1]
    const previous = monthlyChurnData[monthlyChurnData.length - 2]
    return {
      churn: {
        count: 45,
        arValue: churnAccounts.reduce((sum, acc) => sum + acc.ar, 0),
        momChange: previous ? ((latest.churn - previous.churn) / previous.churn) * 100 : 0,
      },
      termination: {
        count: 28,
        arValue: terminationAccounts.reduce((sum, acc) => sum + acc.ar, 0),
        momChange: previous ? ((latest.termination - previous.termination) / previous.termination) * 100 : 0,
      },
      disconnection: {
        count: 62,
        arValue: disconnectionAccounts.reduce((sum, acc) => sum + acc.ar, 0),
        momChange: previous ? ((latest.disconnection - previous.disconnection) / previous.disconnection) * 100 : 0,
      },
    }
  }, [monthlyChurnData, churnAccounts, terminationAccounts, disconnectionAccounts])

  // Calculate current AR metrics
  const currentAR = useMemo(() => {
    const latest = monthlyARData[monthlyARData.length - 1]
    const previous = monthlyARData[monthlyARData.length - 2]
    return {
      total: latest.total,
      active: latest.active,
      historic: latest.historic,
      totalMOM: latest.total - previous.total,
      activeMOM: latest.active - previous.active,
      historicMOM: latest.historic - previous.historic,
    }
  }, [monthlyARData])

  // Calculate LOAR metrics
  const currentLOAR = useMemo(() => {
    const latest = monthlyLOARData[monthlyLOARData.length - 1]
    const previous = monthlyLOARData[monthlyLOARData.length - 2]
    return {
      loar1Year: 384100000,
      loarLess1Year: 2700000000,
      loar1YearMOM: latest.loar - previous.loar,
    }
  }, [monthlyLOARData])

  // Calculate DQ metrics
  const currentDQ = useMemo(() => {
    const latest = monthlyDQData[monthlyDQData.length - 1]
    const previous = monthlyDQData[monthlyDQData.length - 2]
    return {
      dqPercent: latest.actualDQ,
      dqAR: 1700000000,
      dq60Percent: latest.dq60,
      dqPercentMOM: latest.actualDQ - previous.actualDQ,
    }
  }, [monthlyDQData])

  const monthOptions = useMemo(() => getMonthOptions(), [])

  return (
    <div className="bg-gray-50 p-4 min-h-full">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-navy mb-2">Portfolio Dashboard</h1>
            <p className="text-gray-600">B2B Accounts Receivable Overview</p>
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
              value={selectedSegment}
              onChange={(e) => setSelectedSegment(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md bg-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan"
            >
              <option value="All">All</option>
              <option value="KA">KA</option>
              <option value="SV">SV</option>
              <option value="EV & LGU">EV & LGU</option>
              <option value="OMNI">OMNI</option>
              <option value="GOV">GOV</option>
            </select>
            <Button className="bg-yellow text-navy hover:bg-yellow/90">
              <Download className="h-4 w-4 mr-2" />
              Export PDF
            </Button>
          </div>
        </div>

        {/* Section 1: Accounts Receivable (AR) */}
        <Card>
          <div className="bg-navy text-white px-4 py-3 rounded-t-lg">
            <h2 className="text-lg font-semibold">Accounts Receivable (AR)</h2>
          </div>
          <CardContent className="p-4">
            {/* Insight Text Box */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-4">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="h-4 w-4 text-[#FFD100]" />
                <span className="text-sm font-semibold text-[#FFD100]">AI Insights</span>
              </div>
              <p className="text-sm text-gray-700">
                B2B AR decreased to {formatAmountInBillions(currentAR.total)} (
                <span className="text-red-600">
                  ▼{formatAmountInMillions(Math.abs(currentAR.totalMOM))} MOM
                </span>
                ), as Historical AR decreased to {formatAmountInBillions(currentAR.historic)} (
                <span className="text-red-600">
                  ▼{formatAmountInMillions(Math.abs(currentAR.historicMOM))}
                </span>
                ) driven by Key Accounts (
                <span className="text-red-600">▼31M</span>
                ) and Strategic Verticals (
                <span className="text-red-600">▼25M MOM</span>
                ). Active AR remains relatively flat at {formatAmountInBillions(currentAR.active)} (
                <span className="text-green-600">
                  ▲{formatAmountInMillions(Math.abs(currentAR.activeMOM))}
                </span>
                ).
              </p>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <Card className="bg-white">
                <CardContent className="p-4">
                  <p className="text-sm text-gray-600 mb-2">Total AR</p>
                  <div className="flex items-baseline gap-2">
                    <p className="text-2xl font-bold text-navy">
                      {formatAmountInBillions(currentAR.total)}
                    </p>
                    {currentAR.totalMOM < 0 ? (
                      <span className="text-red-600 text-sm flex items-center">
                        <TrendingDown className="h-4 w-4 mr-1" />
                        {formatAmountInMillions(Math.abs(currentAR.totalMOM))}
                      </span>
                    ) : (
                      <span className="text-green-600 text-sm flex items-center">
                        <TrendingUp className="h-4 w-4 mr-1" />
                        {formatAmountInMillions(currentAR.totalMOM)}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-white">
                <CardContent className="p-4">
                  <p className="text-sm text-gray-600 mb-2">Active AR</p>
                  <div className="flex items-baseline gap-2">
                    <p className="text-3xl font-bold text-navy">
                      {formatAmountInBillions(currentAR.active)}
                    </p>
                    {currentAR.activeMOM < 0 ? (
                      <span className="text-red-600 text-sm flex items-center">
                        <TrendingDown className="h-4 w-4 mr-1" />
                        {formatAmountInMillions(Math.abs(currentAR.activeMOM))}
                      </span>
                    ) : (
                      <span className="text-green-600 text-sm flex items-center">
                        <TrendingUp className="h-4 w-4 mr-1" />
                        {formatAmountInMillions(currentAR.activeMOM)}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-white">
                <CardContent className="p-4">
                  <p className="text-sm text-gray-600 mb-2">Historic AR</p>
                  <div className="flex items-baseline gap-2">
                    <p className="text-3xl font-bold text-navy">
                      {formatAmountInBillions(currentAR.historic)}
                    </p>
                    {currentAR.historicMOM < 0 ? (
                      <span className="text-red-600 text-sm flex items-center">
                        <TrendingDown className="h-4 w-4 mr-1" />
                        {formatAmountInMillions(Math.abs(currentAR.historicMOM))}
                      </span>
                    ) : (
                      <span className="text-green-600 text-sm flex items-center">
                        <TrendingUp className="h-4 w-4 mr-1" />
                        {formatAmountInMillions(currentAR.historicMOM)}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Charts Side by Side */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Chart 1: Monthly AR Trend */}
              <Card>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-base font-semibold text-navy">Monthly AR</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={monthlyARData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis
                        dataKey="monthKey"
                        stroke="#6b7280"
                        style={{ fontSize: '10px' }}
                        tickFormatter={formatMonthKey}
                      />
                      <YAxis
                        stroke="#6b7280"
                        style={{ fontSize: '10px' }}
                        tickFormatter={(value) => `${(value / 1000000000).toFixed(1)}B`}
                      />
                      <Tooltip
                        formatter={(value: number) => formatCurrency(value)}
                        labelFormatter={(label) => `Month: ${formatMonthKey(label)}`}
                        contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
                      />
                      <Legend />
                      <Bar dataKey="active" stackId="a" fill="#4ABFED" name="ACT" />
                      <Bar dataKey="historic" stackId="a" fill="#1E3A5F" name="TERM" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Chart 2: Accounts Receivables by Segment */}
              <Card>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-base font-semibold text-navy">Accounts Receivables by Age</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart
                      data={segmentARData}
                      layout="vertical"
                      margin={{ top: 5, right: 30, left: 120, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis
                        type="number"
                        stroke="#6b7280"
                        style={{ fontSize: '10px' }}
                        tickFormatter={(value) => `${(value / 1000000000).toFixed(1)}B`}
                      />
                      <YAxis
                        dataKey="segment"
                        type="category"
                        stroke="#6b7280"
                        style={{ fontSize: '10px' }}
                        width={115}
                      />
                      <Tooltip
                        formatter={(value: number) => formatCurrency(value)}
                        labelFormatter={(label) => `Segment: ${label}`}
                        contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
                      />
                      <Legend />
                      <Bar dataKey="0-6months" stackId="a" fill="#1E3A5F" name="0-6 months" />
                      <Bar dataKey="7-12months" stackId="a" fill="#4ABFED" name="7-12 months" />
                      <Bar dataKey="13months+" stackId="a" fill="#87CEEB" name="13 months & up" />
                      <Bar dataKey="historic" stackId="a" fill="#6B7280" name="HISTORIC" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </CardContent>
        </Card>

        {/* Section 2: Long Outstanding AR (LOAR) */}
        <Card>
          <div className="bg-navy text-white px-4 py-3 rounded-t-lg">
            <h2 className="text-lg font-semibold">Long Outstanding AR (LOAR)</h2>
          </div>
          <CardContent className="p-4">
            {/* Insight Text Box */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-4">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="h-4 w-4 text-[#FFD100]" />
                <span className="text-sm font-semibold text-[#FFD100]">AI Insights</span>
              </div>
              <p className="text-sm text-gray-700">
                B2B LOAR improved to {formatAmountInMillions(currentLOAR.loar1Year)} (
                <span className="text-green-600">
                  ▼{formatAmountInMillions(Math.abs(currentLOAR.loar1YearMOM))}
                </span>
                ), mainly driven by payments for long outstanding. Top drivers of improvements include: National Grid Corporation (6M), BDO Unibank (5M), and Visayan Electric Company (3M).
              </p>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <Card className="bg-white">
                <CardContent className="p-4">
                  <p className="text-sm text-gray-600 mb-2">AR Uncollected &gt; 1 year</p>
                  <p className="text-xl font-bold text-navy mb-1">
                    {formatAmountInMillions(currentLOAR.loar1Year)}
                  </p>
                  <Badge className="bg-amber text-white">LOAR</Badge>
                </CardContent>
              </Card>
              <Card className="bg-white">
                <CardContent className="p-4">
                  <p className="text-sm text-gray-600 mb-2">AR Uncollected &lt; 1 year</p>
                  <p className="text-xl font-bold text-navy">
                    {formatAmountInBillions(currentLOAR.loarLess1Year / 1000000000)}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Chart and Table Side by Side */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Chart: Monthly LOAR Trend */}
              <Card>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-base font-semibold text-navy">Monthly LOAR</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={monthlyLOARData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis
                        dataKey="monthKey"
                        stroke="#6b7280"
                        style={{ fontSize: '10px' }}
                        tickFormatter={formatMonthKey}
                      />
                      <YAxis
                        stroke="#6b7280"
                        style={{ fontSize: '10px' }}
                        tickFormatter={(value) => `${(value / 1000000).toFixed(0)}M`}
                        domain={[0, 500]}
                      />
                      <Tooltip
                        formatter={(value: number) => formatCurrency(value)}
                        labelFormatter={(label) => `Month: ${formatMonthKey(label)}`}
                        contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
                      />
                      <Bar dataKey="loar" fill="#4ABFED" name="LOAR" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Table: Top Outstanding for AR 1 Year and Above */}
              <Card>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-base font-semibold text-navy">
                    Top Outstanding for AR 1 Year and above
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-sm">
                      <thead>
                        <tr className="bg-navy text-white">
                          <th className="px-2 py-2 text-left text-xs font-semibold">GBU NAME</th>
                          <th className="px-2 py-2 text-left text-xs font-semibold">TRIBE</th>
                          <th className="px-2 py-2 text-right text-xs font-semibold">AR Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {loarAccounts.slice(0, 5).map((account, index) => (
                          <tr
                            key={index}
                            className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}
                          >
                            <td className="px-2 py-2 text-xs text-gray-900">{account.gbuName}</td>
                            <td className="px-2 py-2 text-xs text-gray-600">{account.tribe}</td>
                            <td className="px-2 py-2 text-xs text-right font-semibold text-navy">
                              {formatAmountInMillions(account.arTotal)}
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

        {/* Section 3: Delinquency (DQ) */}
        <Card>
          <div className="bg-navy text-white px-4 py-3 rounded-t-lg">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Delinquency (DQ)</h2>
              <div className="flex items-center gap-4">
                <select
                  value={selectedTribe}
                  onChange={(e) => setSelectedTribe(e.target.value)}
                  className="px-3 py-1.5 border border-white/30 rounded-md bg-white/10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-white/50"
                >
                  <option value="All" className="text-gray-900">TRIBE: All</option>
                  <option value="KA" className="text-gray-900">KA</option>
                  <option value="SV" className="text-gray-900">SV</option>
                </select>
                <select
                  value={selectedSquad}
                  onChange={(e) => setSelectedSquad(e.target.value)}
                  className="px-3 py-1.5 border border-white/30 rounded-md bg-white/10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-white/50"
                >
                  <option value="All" className="text-gray-900">SQUAD: All</option>
                </select>
                <select
                  value={selectedGBU}
                  onChange={(e) => setSelectedGBU(e.target.value)}
                  className="px-3 py-1.5 border border-white/30 rounded-md bg-white/10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-white/50"
                >
                  <option value="All" className="text-gray-900">GBU: All</option>
                </select>
              </div>
            </div>
          </div>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-4">
              {/* Left: Definition Box */}
              <div className="lg:col-span-1">
                <Card className="bg-gray-50 border border-gray-200 h-full">
                  <CardContent className="p-4">
                    <p className="text-sm text-gray-700 mb-3">
                      Delinquency (DQ) is a measure of quality of active accounts that shows how much of active base remains unpaid and has become delinquent.
                    </p>
                    <ul className="text-sm text-gray-700 space-y-2 list-disc list-inside">
                      <li>Accounts with 60 days past due (for EV & OMNI)</li>
                      <li>Accounts with 90 days past due (for KA, SV & Gov)</li>
                    </ul>
                  </CardContent>
                </Card>
              </div>

              {/* Right: KPI Cards */}
              <div className="lg:col-span-2 h-full">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-full">
                  <Card className="bg-white h-full flex flex-col">
                    <CardContent className="p-4 flex flex-col flex-1">
                      <p className="text-sm text-gray-600 mb-3">DQ %</p>
                      <div className="flex items-baseline gap-2 flex-1">
                        <p className="text-3xl font-bold text-navy">
                          {formatPercent(currentDQ.dqPercent, 1)}
                        </p>
                        {currentDQ.dqPercentMOM < 0 ? (
                          <span className="text-green-600 text-sm flex items-center">
                            <TrendingDown className="h-4 w-4 mr-1" />
                            {formatPercent(Math.abs(currentDQ.dqPercentMOM), 1)}
                          </span>
                        ) : (
                          <span className="text-red-600 text-sm flex items-center">
                            <TrendingUp className="h-4 w-4 mr-1" />
                            {formatPercent(currentDQ.dqPercentMOM, 1)}
                          </span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-white h-full flex flex-col">
                    <CardContent className="p-4 flex flex-col flex-1">
                      <p className="text-sm text-gray-600 mb-3">DQ AR</p>
                      <div className="flex-1 flex items-start">
                        <p className="text-3xl font-bold text-navy">
                          {formatAmountInBillions(currentDQ.dqAR / 1000000000)}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-white h-full flex flex-col">
                    <CardContent className="p-4 flex flex-col flex-1">
                      <p className="text-sm text-gray-600 mb-3">DQ % (60DPD)</p>
                      <div className="flex-1 flex items-start">
                        <p className="text-3xl font-bold text-navy">
                          {formatPercent(currentDQ.dq60Percent, 1)}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>

            {/* AI Insights Box - Full Width Below */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-5 mb-6 -mt-2">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="h-4 w-4 text-[#FFD100]" />
                <span className="text-sm font-semibold text-[#FFD100]">AI Insights</span>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-gray-700 leading-relaxed">
                  B2B DQ slightly improved to {formatPercent(currentDQ.dqPercent, 1)} (
                  <span className="text-green-600">
                    ▼{formatPercent(Math.abs(currentDQ.dqPercentMOM), 1)}
                  </span>
                  ), driven by cure of previously DQ accounts. Top companies in terms of number of accounts include Toyota Mobility Solutions (894 cured accounts), First Balfour, Inc. (547 cured accounts) & Miescor Infrastructure Dev Corp (399 cured accounts).
                </p>
                <p className="text-sm text-gray-700 leading-relaxed">
                  DQ AR decreased to {formatAmountInBillions(currentDQ.dqAR / 1000000000)} (
                  <span className="text-green-600">▼50M MOM</span>
                  ), reflecting the overall improvement in delinquency rates.
                </p>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
              {/* Chart 1: DQ % Trend */}
              <Card>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-base font-semibold text-navy">DQ % Trend</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={monthlyDQData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis
                        dataKey="monthKey"
                        stroke="#6b7280"
                        style={{ fontSize: '12px' }}
                        tickFormatter={formatMonthKey}
                      />
                      <YAxis
                        stroke="#6b7280"
                        style={{ fontSize: '12px' }}
                        tickFormatter={(value) => `${value}%`}
                      />
                      <Tooltip
                        formatter={(value: number) => `${value.toFixed(1)}%`}
                        labelFormatter={(label) => `Month: ${formatMonthKey(label)}`}
                        contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
                      />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="actualDQ"
                        stroke="#4ABFED"
                        strokeWidth={2}
                        name="Actual DQ %"
                        dot={{ r: 3 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="targetDQ"
                        stroke="#FFD100"
                        strokeWidth={2}
                        strokeDasharray="5 5"
                        name="Target"
                        dot={{ r: 3 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="dq60"
                        stroke="#10B981"
                        strokeWidth={2}
                        strokeDasharray="2 2"
                        name="DQ 60%"
                        dot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Chart 2: DQ AR Trend */}
              <Card>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-base font-semibold text-navy">DQ AR Trend</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart
                      data={monthlyDQData.map((d) => ({
                        ...d,
                        dqAR: (d.actualDQ / 100) * 3600000000, // Calculate DQ AR from percentage
                        targetAR: (d.targetDQ / 100) * 3600000000,
                      }))}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis
                        dataKey="monthKey"
                        stroke="#6b7280"
                        style={{ fontSize: '12px' }}
                        tickFormatter={formatMonthKey}
                      />
                      <YAxis
                        stroke="#6b7280"
                        style={{ fontSize: '12px' }}
                        tickFormatter={(value) => `${(value / 1000000000).toFixed(1)}B`}
                      />
                      <Tooltip
                        formatter={(value: number) => formatCurrency(value)}
                        labelFormatter={(label) => `Month: ${formatMonthKey(label)}`}
                        contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
                      />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="dqAR"
                        stroke="#4ABFED"
                        strokeWidth={2}
                        name="DQ AR"
                        dot={{ r: 3 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="targetAR"
                        stroke="#FFD100"
                        strokeWidth={2}
                        strokeDasharray="5 5"
                        name="Target"
                        dot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Table: Top AR DQ Accounts */}
            <Card>
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-base font-semibold text-navy">
                  Top AR DQ Accounts for the Month
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="bg-navy text-white">
                        <th className="px-2 py-2 text-left text-xs font-semibold">GBU NAME</th>
                        <th className="px-2 py-2 text-left text-xs font-semibold">TRIBE</th>
                        <th className="px-2 py-2 text-right text-xs font-semibold">DQ AR</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dqAccounts.slice(0, 5).map((account, index) => (
                        <tr
                          key={index}
                          className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}
                        >
                          <td className="px-2 py-2 text-xs text-gray-900">{account.gbuName}</td>
                          <td className="px-2 py-2 text-xs text-gray-600">{account.tribe}</td>
                          <td className="px-2 py-2 text-xs text-right font-semibold text-navy">
                            {formatAmountInMillions(account.dqAR)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </CardContent>
        </Card>

        {/* Section 4: Churn, Termination & Disconnection */}
        <Card>
          <div className="bg-navy text-white px-4 py-3 rounded-t-lg">
            <h2 className="text-lg font-semibold">Churn, Termination & Disconnection</h2>
          </div>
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
                    {churnMetrics.churn.count}
                  </div>
                  <div className="text-sm text-gray-600 mb-2">
                    AR: {formatAmountInMillions(churnMetrics.churn.arValue)}
                  </div>
                  {churnMetrics.churn.momChange > 0 ? (
                    <div className="flex items-center gap-1 text-red-600">
                      <TrendingUp className="h-4 w-4" />
                      <span className="text-sm font-medium">+{Math.abs(churnMetrics.churn.momChange).toFixed(1)}%</span>
                    </div>
                  ) : churnMetrics.churn.momChange < 0 ? (
                    <div className="flex items-center gap-1 text-green-600">
                      <TrendingDown className="h-4 w-4" />
                      <span className="text-sm font-medium">{Math.abs(churnMetrics.churn.momChange).toFixed(1)}%</span>
                    </div>
                  ) : (
                    <span className="text-sm text-gray-500">No change</span>
                  )}
                </CardContent>
              </Card>

              {/* Termination Card */}
              <Card>
                <CardHeader className="pb-2 p-4">
                  <CardTitle className="text-sm font-medium text-gray-600">Termination</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold text-navy mb-1">
                    {churnMetrics.termination.count}
                  </div>
                  <div className="text-sm text-gray-600 mb-2">
                    AR: {formatAmountInMillions(churnMetrics.termination.arValue)}
                  </div>
                  {churnMetrics.termination.momChange > 0 ? (
                    <div className="flex items-center gap-1 text-red-600">
                      <TrendingUp className="h-4 w-4" />
                      <span className="text-sm font-medium">+{Math.abs(churnMetrics.termination.momChange).toFixed(1)}%</span>
                    </div>
                  ) : churnMetrics.termination.momChange < 0 ? (
                    <div className="flex items-center gap-1 text-green-600">
                      <TrendingDown className="h-4 w-4" />
                      <span className="text-sm font-medium">{Math.abs(churnMetrics.termination.momChange).toFixed(1)}%</span>
                    </div>
                  ) : (
                    <span className="text-sm text-gray-500">No change</span>
                  )}
                </CardContent>
              </Card>

              {/* Disconnection Card */}
              <Card>
                <CardHeader className="pb-2 p-4">
                  <CardTitle className="text-sm font-medium text-gray-600">Disconnection</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="text-2xl font-bold text-navy mb-1">
                    {churnMetrics.disconnection.count}
                  </div>
                  <div className="text-sm text-gray-600 mb-2">
                    AR: {formatAmountInMillions(churnMetrics.disconnection.arValue)}
                  </div>
                  {churnMetrics.disconnection.momChange > 0 ? (
                    <div className="flex items-center gap-1 text-red-600">
                      <TrendingUp className="h-4 w-4" />
                      <span className="text-sm font-medium">+{Math.abs(churnMetrics.disconnection.momChange).toFixed(1)}%</span>
                    </div>
                  ) : churnMetrics.disconnection.momChange < 0 ? (
                    <div className="flex items-center gap-1 text-green-600">
                      <TrendingDown className="h-4 w-4" />
                      <span className="text-sm font-medium">{Math.abs(churnMetrics.disconnection.momChange).toFixed(1)}%</span>
                    </div>
                  ) : (
                    <span className="text-sm text-gray-500">No change</span>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Monthly Trend Chart */}
            <Card className="mb-4">
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-base font-semibold">Monthly Trend</CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={monthlyChurnData} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis 
                      dataKey="monthKey" 
                      stroke="#6b7280"
                      style={{ fontSize: '10px' }}
                      tickFormatter={formatMonthKey}
                    />
                    <YAxis 
                      stroke="#6b7280"
                      style={{ fontSize: '10px' }}
                      tickFormatter={(value) => `₱${(value / 1000000).toFixed(0)}M`}
                    />
                    <Tooltip 
                      formatter={(value: number) => formatCurrency(value)}
                      labelFormatter={(label) => `Month: ${formatMonthKey(label)}`}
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

            {/* Three Tables Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Top Churn Accounts */}
              <Card>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-sm font-semibold">Top Churn Accounts</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-sm">
                      <thead>
                        <tr className="bg-navy text-white">
                          <th className="px-2 py-1.5 text-left text-xs font-semibold">Account</th>
                          <th className="px-2 py-1.5 text-left text-xs font-semibold">Tribe</th>
                          <th className="px-2 py-1.5 text-right text-xs font-semibold">AR</th>
                        </tr>
                      </thead>
                      <tbody>
                        {churnAccounts.map((account, idx) => (
                          <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                            <td className="px-2 py-1.5 text-xs text-gray-700">{account.accountName}</td>
                            <td className="px-2 py-1.5 text-xs text-gray-600">{account.tribe}</td>
                            <td className="px-2 py-1.5 text-xs text-right font-semibold text-navy">
                              {formatAmountInMillions(account.ar)}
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
                    <table className="w-full border-collapse text-sm">
                      <thead>
                        <tr className="bg-navy text-white">
                          <th className="px-2 py-1.5 text-left text-xs font-semibold">Account</th>
                          <th className="px-2 py-1.5 text-left text-xs font-semibold">Tribe</th>
                          <th className="px-2 py-1.5 text-right text-xs font-semibold">AR</th>
                        </tr>
                      </thead>
                      <tbody>
                        {terminationAccounts.map((account, idx) => (
                          <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                            <td className="px-2 py-1.5 text-xs text-gray-700">{account.accountName}</td>
                            <td className="px-2 py-1.5 text-xs text-gray-600">{account.tribe}</td>
                            <td className="px-2 py-1.5 text-xs text-right font-semibold text-navy">
                              {formatAmountInMillions(account.ar)}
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
                    <table className="w-full border-collapse text-sm">
                      <thead>
                        <tr className="bg-navy text-white">
                          <th className="px-2 py-1.5 text-left text-xs font-semibold">Account</th>
                          <th className="px-2 py-1.5 text-left text-xs font-semibold">Tribe</th>
                          <th className="px-2 py-1.5 text-right text-xs font-semibold">AR</th>
                          <th className="px-2 py-1.5 text-right text-xs font-semibold">Days</th>
                        </tr>
                      </thead>
                      <tbody>
                        {disconnectionAccounts.map((account, idx) => (
                          <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                            <td className="px-2 py-1.5 text-xs text-gray-700">{account.accountName}</td>
                            <td className="px-2 py-1.5 text-xs text-gray-600">{account.tribe}</td>
                            <td className="px-2 py-1.5 text-xs text-right font-semibold text-navy">
                              {formatAmountInMillions(account.ar)}
                            </td>
                            <td className="px-2 py-1.5 text-xs text-right text-gray-600">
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
      </div>
    </div>
  )
}
