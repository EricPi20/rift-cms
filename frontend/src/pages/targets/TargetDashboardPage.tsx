import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { mockApi } from '@/api/mockApi'
import { formatCurrency, formatNumber } from '@/lib/formatters'
import type { CollectorTarget, TargetStatus } from '@/types'
import {
  Upload,
  Download,
  Send,
  Lock,
  Calendar,
  Users,
  FileText,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'

export default function TargetDashboardPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  
  // Get current month in YYYY-MM format
  const getCurrentMonth = () => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  }

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth())

  const { data: targets, isLoading } = useQuery({
    queryKey: ['targets', selectedMonth],
    queryFn: () => mockApi.targets.getAll(selectedMonth),
  })

  const publishMutation = useMutation({
    mutationFn: (month: string) => mockApi.targets.publish(month),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['targets', selectedMonth] })
    },
  })

  const lockMutation = useMutation({
    mutationFn: (month: string) => mockApi.targets.lock(month),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['targets', selectedMonth] })
    },
  })

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <p className="text-gray-600">Loading dashboard...</p>
          </div>
        </div>
      </div>
    )
  }

  const targetsList = targets || []

  // Calculate summary metrics
  const totalCollectors = new Set(targetsList.map((t) => t.collector_id)).size
  const draftCount = targetsList.filter((t) => t.status === 'DRAFT').length
  const publishedCount = targetsList.filter((t) => t.status === 'PUBLISHED').length
  const lockedCount = targetsList.filter((t) => t.status === 'LOCKED').length

  // Get all analysts (collectors) from users
  const allAnalysts = targetsList.length > 0 
    ? targetsList.map((t) => ({ id: t.collector_id, name: t.collector_name }))
    : []
  const collectorsWithTargets = new Set(targetsList.map((t) => t.collector_id)).size
  // Mock: assume there are more analysts than those with targets
  const missingTargets = Math.max(0, 15 - collectorsWithTargets) // Mock number

  // Group targets by team
  const targetsByTeam = targetsList.reduce((acc, target) => {
    if (!acc[target.team_id]) {
      acc[target.team_id] = {
        team_id: target.team_id,
        team_name: target.team_name,
        targets: [],
      }
    }
    acc[target.team_id].targets.push(target)
    return acc
  }, {} as Record<string, { team_id: string; team_name: string; targets: CollectorTarget[] }>)

  const handlePublish = () => {
    if (window.confirm(`Publish all draft targets for ${selectedMonth}?`)) {
      publishMutation.mutate(selectedMonth)
    }
  }

  const handleLock = () => {
    if (window.confirm(`Lock all targets for ${selectedMonth}? This will prevent further edits.`)) {
      lockMutation.mutate(selectedMonth)
    }
  }

  const handleDownloadTemplate = async () => {
    const template = await mockApi.targets.getTemplate()
    const blob = new Blob([template], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'target_upload_template.csv'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-navy mb-2">Target Management Dashboard</h1>
            <p className="text-gray-600">Overview of collection targets and status</p>
          </div>
        </div>

        {/* Section 1: Month Selector */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-cyan" />
              Select Month
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <Input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-48"
              />
            </div>
          </CardContent>
        </Card>

        {/* Section 2: Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <Users className="h-4 w-4 text-cyan" />
                Collectors with Targets
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-navy">{totalCollectors}</div>
              <div className="text-sm text-gray-600 mt-1">Active targets</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <FileText className="h-4 w-4 text-amber" />
                Draft Targets
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-navy">{draftCount}</div>
              <div className="text-sm text-gray-600 mt-1">Pending publication</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green" />
                Published Targets
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-navy">{publishedCount}</div>
              <div className="text-sm text-gray-600 mt-1">Active targets</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-red" />
                Missing Targets
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-navy">{missingTargets}</div>
              <div className="text-sm text-gray-600 mt-1">Collectors without targets</div>
            </CardContent>
          </Card>
        </div>

        {/* Section 3: Target Status by Team */}
        <Card>
          <CardHeader>
            <CardTitle>Target Status by Team</CardTitle>
            <CardDescription>Overview of target status across teams</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Object.values(targetsByTeam).map((team) => {
                const teamDraft = team.targets.filter((t) => t.status === 'DRAFT').length
                const teamPublished = team.targets.filter((t) => t.status === 'PUBLISHED').length
                const teamLocked = team.targets.filter((t) => t.status === 'LOCKED').length

                return (
                  <div
                    key={team.team_id}
                    className="p-4 border border-gray-200 rounded-lg hover:border-cyan transition-all"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <div className="font-semibold text-navy">{team.team_name}</div>
                        <div className="text-sm text-gray-600">
                          {team.targets.length} target{team.targets.length !== 1 ? 's' : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {teamDraft > 0 && (
                          <Badge variant="default" className="bg-amber text-white">
                            {teamDraft} Draft
                          </Badge>
                        )}
                        {teamPublished > 0 && (
                          <Badge variant="default" className="bg-green text-white">
                            {teamPublished} Published
                          </Badge>
                        )}
                        {teamLocked > 0 && (
                          <Badge variant="default" className="bg-gray-600 text-white">
                            {teamLocked} Locked
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
              {Object.keys(targetsByTeam).length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <Users className="h-12 w-12 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm">No targets found for this month</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Section 4: Quick Action Buttons */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common target management tasks</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Button
                onClick={() => navigate('/targets/upload')}
                className="bg-yellow text-navy hover:bg-yellow/90"
              >
                <Upload className="h-4 w-4 mr-2" />
                Upload Targets
              </Button>

              <Button
                onClick={handleDownloadTemplate}
                variant="outline"
                className="border-cyan text-cyan hover:bg-cyan/10"
              >
                <Download className="h-4 w-4 mr-2" />
                Download Template
              </Button>

              <Button
                onClick={handlePublish}
                disabled={draftCount === 0 || publishMutation.isPending}
                className="bg-green text-white hover:bg-green/90 disabled:opacity-50"
              >
                <Send className="h-4 w-4 mr-2" />
                {publishMutation.isPending ? 'Publishing...' : 'Publish All Drafts'}
              </Button>

              <Button
                onClick={handleLock}
                disabled={lockedCount === targetsList.length || lockMutation.isPending}
                className="bg-gray-600 text-white hover:bg-gray-700 disabled:opacity-50"
              >
                <Lock className="h-4 w-4 mr-2" />
                {lockMutation.isPending ? 'Locking...' : 'Lock Month'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

