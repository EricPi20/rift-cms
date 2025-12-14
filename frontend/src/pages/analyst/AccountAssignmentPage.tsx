import { useMemo, useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import { useNavigate } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { mockApi } from '@/api/mockApi'
import { useAuthStore } from '@/store/authStore'
import { formatCurrency, formatDate } from '@/lib/formatters'
import type { AccountAssignment, Segment, UserManagement } from '@/types'
import {
  Upload,
  Download,
  Users,
  User,
  AlertCircle,
  MoreVertical,
  Search,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  X,
  CheckCircle2,
  UserPlus,
  UserMinus,
  Eye,
} from 'lucide-react'
import { UploadAssignmentsModal } from '@/components/analyst/UploadAssignmentsModal'
import { QuickAssignModal } from '@/components/analyst/QuickAssignModal'
import { ReassignModal } from '@/components/analyst/ReassignModal'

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
 * Get current month in YYYY-MM format
 */
function getCurrentMonth(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export default function AccountAssignmentPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const currentUser = useAuthStore((state) => state.currentUser)

  // Early return if user is not authenticated or not an ANALYST
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <p className="text-gray-600">Please log in to view account assignments</p>
          </div>
        </div>
      </div>
    )
  }

  if (currentUser.role !== 'ANALYST') {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <p className="text-gray-600">This page is only accessible to Collection Analysts</p>
          </div>
        </div>
      </div>
    )
  }

  const analystId = String(currentUser.id)
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth())
  const [search, setSearch] = useState('')
  const [sorting, setSorting] = useState<SortingState>([])
  const [selectedFaids, setSelectedFaids] = useState<Set<string>>(new Set())
  const [assignedToFilter, setAssignedToFilter] = useState<string>('')
  const [segmentFilter, setSegmentFilter] = useState<Segment | ''>('')
  const [riskTierFilter, setRiskTierFilter] = useState<string>('')
  const [openActionMenu, setOpenActionMenu] = useState<string | null>(null)
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false)
  const [isQuickAssignModalOpen, setIsQuickAssignModalOpen] = useState(false)
  const [reassignAssignment, setReassignAssignment] = useState<AccountAssignment | null>(null)

  // Fetch assignments data
  const { data: assignments, isLoading } = useQuery({
    queryKey: ['accountAssignments', analystId, selectedMonth],
    queryFn: () => mockApi.accountAssignments.getByAnalyst(analystId, selectedMonth),
  })

  // Fetch summary stats
  const { data: summary } = useQuery({
    queryKey: ['accountAssignmentsSummary', analystId, selectedMonth],
    queryFn: () => mockApi.accountAssignments.getSummary(analystId, selectedMonth),
  })

  // Fetch assistants assigned to this analyst
  const { data: assistantAssignments } = useQuery({
    queryKey: ['collectionAssistants', analystId, selectedMonth],
    queryFn: () => mockApi.collectionAssistants.getByAnalyst(analystId, selectedMonth),
  })

  // Fetch all assistants for dropdown
  const { data: allAssistants } = useQuery({
    queryKey: ['collectionAssistants', 'all'],
    queryFn: () => mockApi.collectionAssistants.getAll(),
  })

  // Group assignments by assistant
  const assignmentsByAssistant = useMemo(() => {
    if (!assignments) return new Map<string, AccountAssignment[]>()
    
    const map = new Map<string, AccountAssignment[]>()
    assignments.forEach((assignment) => {
      if (assignment.assigned_to_role === 'COLLECTION_ASSISTANT') {
        const existing = map.get(assignment.assigned_to) || []
        existing.push(assignment)
        map.set(assignment.assigned_to, existing)
      } else if (assignment.assigned_to_role === 'ANALYST' && assignment.assigned_to === analystId) {
        const existing = map.get('SELF') || []
        existing.push(assignment)
        map.set('SELF', existing)
      } else {
        const existing = map.get('UNASSIGNED') || []
        existing.push(assignment)
        map.set('UNASSIGNED', existing)
      }
    })
    return map
  }, [assignments, analystId])

  // Get assistant info
  const getAssistantInfo = (assistantId: string): UserManagement | undefined => {
    return allAssistants?.find(a => a.user_id === assistantId)
  }

  // Filtered and sorted data
  const filteredData = useMemo(() => {
    if (!assignments) return []
    
    let filtered = [...assignments]

    // Search filter
    if (search) {
      const searchLower = search.toLowerCase()
      filtered = filtered.filter(
        (a) =>
          a.faid.toLowerCase().includes(searchLower) ||
          a.account_name.toLowerCase().includes(searchLower)
      )
    }

    // Assigned to filter
    if (assignedToFilter) {
      if (assignedToFilter === 'SELF') {
        filtered = filtered.filter(
          (a) => a.assigned_to_role === 'ANALYST' && a.assigned_to === analystId
        )
      } else if (assignedToFilter === 'UNASSIGNED') {
        filtered = filtered.filter(
          (a) => a.assigned_to_role === 'ANALYST' && a.assigned_to !== analystId
        )
      } else {
        filtered = filtered.filter(
          (a) => a.assigned_to === assignedToFilter && a.assigned_to_role === 'COLLECTION_ASSISTANT'
        )
      }
    }

    // Segment filter
    if (segmentFilter) {
      filtered = filtered.filter((a) => a.segment === segmentFilter)
    }

    return filtered
  }, [assignments, search, assignedToFilter, segmentFilter, analystId])

  // Define columns
  const columns = useMemo<ColumnDef<AccountAssignment>[]>(() => [
    {
      id: 'select',
      header: () => {
        const allSelected = filteredData.length > 0 && selectedFaids.size === filteredData.length
        const someSelected = selectedFaids.size > 0 && selectedFaids.size < filteredData.length
        return (
          <input
            type="checkbox"
            checked={allSelected}
            ref={(el) => {
              if (el) el.indeterminate = someSelected
            }}
            onChange={(e) => {
              if (e.target.checked) {
                setSelectedFaids(new Set(filteredData.map(a => a.faid)))
              } else {
                setSelectedFaids(new Set())
              }
            }}
            className="h-4 w-4 rounded border-gray-300 text-yellow focus:ring-yellow cursor-pointer"
            onClick={(e) => e.stopPropagation()}
          />
        )
      },
      cell: ({ row }) => {
        const assignment = row.original
        return (
          <input
            type="checkbox"
            checked={selectedFaids.has(assignment.faid)}
            onChange={(e) => {
              e.stopPropagation()
              const newSelected = new Set(selectedFaids)
              if (e.target.checked) {
                newSelected.add(assignment.faid)
              } else {
                newSelected.delete(assignment.faid)
              }
              setSelectedFaids(newSelected)
            }}
            className="h-4 w-4 rounded border-gray-300 text-yellow focus:ring-yellow cursor-pointer"
            onClick={(e) => e.stopPropagation()}
          />
        )
      },
      size: 50,
    },
    {
      id: 'faid',
      header: ({ column }) => {
        return (
          <button
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="flex items-center gap-2 hover:text-navy"
          >
            FAID
            <ArrowUpDown className="h-4 w-4" />
          </button>
        )
      },
      accessorFn: (row) => row.faid,
      cell: ({ row }) => (
        <span className="font-mono text-sm">{row.original.faid}</span>
      ),
      size: 120,
    },
    {
      id: 'account_name',
      header: ({ column }) => {
        return (
          <button
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="flex items-center gap-2 hover:text-navy"
          >
            Account Name
            <ArrowUpDown className="h-4 w-4" />
          </button>
        )
      },
      accessorFn: (row) => row.account_name,
      cell: ({ row }) => (
        <span className="font-medium">{row.original.account_name}</span>
      ),
    },
    {
      id: 'corporation',
      header: 'Corporation',
      accessorFn: (row) => row.corp_id,
      cell: ({ row }) => (
        <span className="text-sm text-gray-600">{row.original.corp_id}</span>
      ),
      size: 120,
    },
    {
      id: 'segment',
      header: 'Segment',
      accessorFn: (row) => row.segment,
      cell: ({ row }) => (
        <Badge variant="outline" className="text-xs">
          {formatSegment(row.original.segment)}
        </Badge>
      ),
      size: 120,
    },
    {
      id: 'total_overdue',
      header: ({ column }) => {
        return (
          <button
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="flex items-center gap-2 hover:text-navy"
          >
            Total Overdue
            <ArrowUpDown className="h-4 w-4" />
          </button>
        )
      },
      accessorFn: (row) => row.total_overdue,
      cell: ({ row }) => (
        <span className="font-medium">{formatCurrency(row.original.total_overdue)}</span>
      ),
      size: 140,
    },
    {
      id: 'assigned_to',
      header: 'Assigned To',
      accessorFn: (row) => row.assigned_to_name,
      cell: ({ row }) => {
        const assignment = row.original
        const isSelf = assignment.assigned_to_role === 'ANALYST' && assignment.assigned_to === analystId
        return (
          <div className="flex items-center gap-2">
            <span className="text-sm">{assignment.assigned_to_name}</span>
            <Badge
              variant={assignment.assigned_to_role === 'ANALYST' ? 'default' : 'secondary'}
              className="text-xs"
            >
              {assignment.assigned_to_role === 'ANALYST' ? 'Analyst' : 'Assistant'}
            </Badge>
          </div>
        )
      },
      size: 180,
    },
    {
      id: 'assignment_date',
      header: 'Assignment Date',
      accessorFn: (row) => row.created_at,
      cell: ({ row }) => (
        <span className="text-sm text-gray-600">{formatDate(row.original.created_at)}</span>
      ),
      size: 140,
    },
    {
      id: 'last_activity',
      header: 'Last Activity',
      accessorFn: (row) => row.updated_at,
      cell: ({ row }) => (
        <span className="text-sm text-gray-600">{formatDate(row.original.updated_at)}</span>
      ),
      size: 140,
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => {
        const assignment = row.original
        const isOpen = openActionMenu === assignment.faid

        return (
          <div className="relative">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={(e) => {
                e.stopPropagation()
                setOpenActionMenu(isOpen ? null : assignment.faid)
              }}
            >
              <MoreVertical className="h-4 w-4" />
            </Button>

            {isOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setOpenActionMenu(null)}
                />
                <div className="absolute right-0 top-full mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-xl z-[100]">
                  <button
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 first:rounded-t-lg flex items-center gap-2"
                    onClick={() => {
                      setSelectedFaids(new Set([assignment.faid]))
                      setIsQuickAssignModalOpen(true)
                      setOpenActionMenu(null)
                    }}
                  >
                    <UserPlus className="h-4 w-4" />
                    Assign to Assistant
                  </button>
                  <button
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-2"
                    onClick={() => {
                      setReassignAssignment(assignment)
                      setOpenActionMenu(null)
                    }}
                  >
                    <Users className="h-4 w-4" />
                    Reassign
                  </button>
                  <button
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-2"
                    onClick={async () => {
                      await mockApi.accountAssignments.assignToSelf(assignment.faid, analystId, selectedMonth)
                      queryClient.invalidateQueries({ queryKey: ['accountAssignments'] })
                      setOpenActionMenu(null)
                    }}
                  >
                    <User className="h-4 w-4" />
                    Assign to Self
                  </button>
                  <button
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-2"
                    onClick={async () => {
                      if (window.confirm(`Remove assignment for ${assignment.account_name}?`)) {
                        await mockApi.accountAssignments.removeAssignment(assignment.account_assignment_id)
                        queryClient.invalidateQueries({ queryKey: ['accountAssignments'] })
                      }
                      setOpenActionMenu(null)
                    }}
                  >
                    <UserMinus className="h-4 w-4" />
                    Remove Assignment
                  </button>
                  <button
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 last:rounded-b-lg flex items-center gap-2"
                    onClick={() => {
                      navigate(`/accounts/${assignment.faid}`)
                      setOpenActionMenu(null)
                    }}
                  >
                    <Eye className="h-4 w-4" />
                    View Account
                  </button>
                </div>
              </>
            )}
          </div>
        )
      },
      size: 60,
    },
  ], [filteredData, selectedFaids, openActionMenu, analystId, selectedMonth, navigate, queryClient])

  // Create table instance
  const table = useReactTable({
    data: filteredData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onSortingChange: setSorting,
    state: {
      sorting,
    },
    initialState: {
      pagination: {
        pageSize: 50,
      },
    },
  })

  // Get unique segments for filter
  const uniqueSegments = useMemo(() => {
    if (!assignments) return []
    const segments = new Set(assignments.map(a => a.segment))
    return Array.from(segments) as Segment[]
  }, [assignments])

  // Get assistants for filter dropdown
  const assistantsForFilter = useMemo(() => {
    if (!allAssistants || !assignments) return []
    const assignedAssistantIds = new Set(
      assignments
        .filter(a => a.assigned_to_role === 'COLLECTION_ASSISTANT')
        .map(a => a.assigned_to)
    )
    return allAssistants.filter(a => assignedAssistantIds.has(a.user_id))
  }, [allAssistants, assignments])

  // Handle bulk assign
  const handleBulkAssign = () => {
    if (selectedFaids.size === 0) {
      alert('Please select at least one account')
      return
    }
    setIsQuickAssignModalOpen(true)
  }

  // Handle download template
  const handleDownloadTemplate = async () => {
    try {
      const template = await mockApi.accountAssignments.downloadTemplate(analystId, selectedMonth)
      const blob = new Blob([template], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `account_assignments_${selectedMonth}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
    } catch (error) {
      alert('Failed to download template. Please try again.')
    }
  }

  // Handle export current assignments
  const handleExportAssignments = () => {
    if (!assignments || assignments.length === 0) {
      alert('No assignments to export')
      return
    }

    const headers = ['FAID', 'Account Name', 'Segment', 'Total Overdue', 'Current Assigned To', 'Assistant Email', 'Notes']
    const rows = assignments.map(a => [
      a.faid,
      a.account_name,
      formatSegment(a.segment),
      a.total_overdue.toString(),
      a.assigned_to_name,
      a.assigned_to_role === 'COLLECTION_ASSISTANT' ? getAssistantInfo(a.assigned_to)?.email || '' : '',
      a.notes || '',
    ])

    const csv = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `current_assignments_${selectedMonth}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <p className="text-gray-600">Loading assignments...</p>
          </div>
        </div>
      </div>
    )
  }

  const summaryData = summary || {
    total_accounts: 0,
    assigned_to_assistants: 0,
    assigned_to_self: 0,
    unassigned: 0,
    total_overdue: 0,
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Section 1 - Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-navy mb-2">Account Assignments</h1>
            <p className="text-gray-600">Manage account assignments to Collection Assistants</p>
          </div>
          <div className="flex items-center gap-4">
            <Input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-48"
            />
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Total Accounts</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-navy">{summaryData.total_accounts}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Assigned</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-cyan">{summaryData.assigned_to_assistants}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Unassigned</CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${summaryData.unassigned > 0 ? 'text-red' : 'text-gray-600'}`}>
                {summaryData.unassigned}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Self-Handled</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green">{summaryData.assigned_to_self}</div>
            </CardContent>
          </Card>
        </div>

        {/* Section 2 - Action Bar */}
        <Card>
          <CardHeader>
            <CardTitle>Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3 flex-wrap">
              <Button
                onClick={() => setIsUploadModalOpen(true)}
                className="bg-yellow text-navy hover:bg-yellow/90"
              >
                <Upload className="h-4 w-4 mr-2" />
                Upload Assignments
              </Button>
              <Button
                onClick={handleDownloadTemplate}
                variant="outline"
              >
                <Download className="h-4 w-4 mr-2" />
                Download Template
              </Button>
              <Button
                onClick={handleBulkAssign}
                variant="outline"
                disabled={selectedFaids.size === 0}
              >
                <UserPlus className="h-4 w-4 mr-2" />
                Bulk Assign ({selectedFaids.size})
              </Button>
              <Button
                onClick={handleExportAssignments}
                variant="outline"
              >
                <Download className="h-4 w-4 mr-2" />
                Export Current Assignments
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Section 3 - Assignment Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Cards for each assistant */}
          {Array.from(assignmentsByAssistant.entries())
            .filter(([key]) => key !== 'SELF' && key !== 'UNASSIGNED')
            .map(([assistantId, assistantAssignments]) => {
              const assistant = getAssistantInfo(assistantId)
              if (!assistant) return null

              const totalAR = assistantAssignments.reduce((sum, a) => sum + a.total_overdue, 0)
              const topAccounts = assistantAssignments.slice(0, 3)

              return (
                <Card key={assistantId}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-cyan/20 flex items-center justify-center">
                          <User className="h-5 w-5 text-cyan" />
                        </div>
                        <div>
                          <CardTitle className="text-base">{assistant.full_name}</CardTitle>
                          <p className="text-xs text-gray-500">{assistant.email}</p>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <div className="text-2xl font-bold text-navy">{assistantAssignments.length}</div>
                      <div className="text-xs text-gray-600">Accounts assigned</div>
                    </div>
                    <div>
                      <div className="text-lg font-semibold text-cyan">{formatCurrency(totalAR)}</div>
                      <div className="text-xs text-gray-600">Total AR</div>
                    </div>
                    <div>
                      <div className="text-xs font-medium text-gray-700 mb-1">Top Accounts:</div>
                      <div className="space-y-1">
                        {topAccounts.map((a) => (
                          <div key={a.faid} className="text-xs text-gray-600 truncate">
                            {a.account_name}
                          </div>
                        ))}
                        {assistantAssignments.length > 3 && (
                          <div className="text-xs text-gray-500">
                            +{assistantAssignments.length - 3} more
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setAssignedToFilter(assistantId)
                        }}
                        className="flex-1"
                      >
                        View All
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          // Filter to show only unassigned, then open quick assign
                          setAssignedToFilter('UNASSIGNED')
                          setIsQuickAssignModalOpen(true)
                        }}
                        className="flex-1 bg-yellow text-navy hover:bg-yellow/90"
                      >
                        Add Accounts
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )
            })}

          {/* Self card */}
          {assignmentsByAssistant.has('SELF') && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-green/20 flex items-center justify-center">
                    <User className="h-5 w-5 text-green" />
                  </div>
                  <div>
                    <CardTitle className="text-base">Handled by Me</CardTitle>
                    <p className="text-xs text-gray-500">Self-assigned accounts</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <div className="text-2xl font-bold text-navy">
                    {assignmentsByAssistant.get('SELF')?.length || 0}
                  </div>
                  <div className="text-xs text-gray-600">Accounts</div>
                </div>
                <div>
                  <div className="text-lg font-semibold text-green">
                    {formatCurrency(
                      assignmentsByAssistant.get('SELF')?.reduce((sum, a) => sum + a.total_overdue, 0) || 0
                    )}
                  </div>
                  <div className="text-xs text-gray-600">Total AR</div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setAssignedToFilter('SELF')}
                  className="w-full"
                >
                  View All
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Unassigned card */}
          {assignmentsByAssistant.has('UNASSIGNED') && (
            <Card className={assignmentsByAssistant.get('UNASSIGNED')?.length ? 'border-red/50' : ''}>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-red/20 flex items-center justify-center">
                    <AlertCircle className="h-5 w-5 text-red" />
                  </div>
                  <div>
                    <CardTitle className="text-base">Unassigned Accounts</CardTitle>
                    <p className="text-xs text-gray-500">Not assigned to any assistant</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <div className={`text-2xl font-bold ${assignmentsByAssistant.get('UNASSIGNED')?.length ? 'text-red' : 'text-gray-600'}`}>
                    {assignmentsByAssistant.get('UNASSIGNED')?.length || 0}
                  </div>
                  <div className="text-xs text-gray-600">Accounts</div>
                </div>
                <div>
                  <div className="text-lg font-semibold text-gray-700">
                    {formatCurrency(
                      assignmentsByAssistant.get('UNASSIGNED')?.reduce((sum, a) => sum + a.total_overdue, 0) || 0
                    )}
                  </div>
                  <div className="text-xs text-gray-600">Total AR</div>
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    setAssignedToFilter('UNASSIGNED')
                    setIsQuickAssignModalOpen(true)
                  }}
                  className="w-full bg-yellow text-navy hover:bg-yellow/90"
                >
                  Assign Now
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Section 4 - Account Assignments Table */}
        <Card>
          <CardHeader>
            <CardTitle>Account Assignments</CardTitle>
          </CardHeader>
          <CardContent>
            {/* Filters */}
            <div className="mb-4 flex items-center gap-4 flex-wrap">
              <div className="flex-1 min-w-[200px]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search by FAID or Account Name..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <select
                value={assignedToFilter}
                onChange={(e) => setAssignedToFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-cyan text-sm min-w-[180px] font-medium"
              >
                <option value="">All Assignments</option>
                <option value="SELF">Self</option>
                {assistantsForFilter.map((a) => (
                  <option key={a.user_id} value={a.user_id}>
                    {a.full_name}
                  </option>
                ))}
                <option value="UNASSIGNED">Unassigned</option>
              </select>
              <select
                value={segmentFilter}
                onChange={(e) => setSegmentFilter(e.target.value as Segment | '')}
                className="px-3 py-2 border border-gray-300 rounded-md bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-cyan text-sm min-w-[160px] font-medium"
              >
                <option value="">All Segments</option>
                {uniqueSegments.map((s) => (
                  <option key={s} value={s}>
                    {formatSegment(s)}
                  </option>
                ))}
              </select>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <tr key={headerGroup.id} className="border-b border-gray-200">
                      {headerGroup.headers.map((header) => (
                        <th
                          key={header.id}
                          className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider"
                          style={{ width: header.getSize() !== 150 ? header.getSize() : undefined }}
                        >
                          {header.isPlaceholder
                            ? null
                            : flexRender(header.column.columnDef.header, header.getContext())}
                        </th>
                      ))}
                    </tr>
                  ))}
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {table.getRowModel().rows.length === 0 ? (
                    <tr>
                      <td colSpan={columns.length} className="px-4 py-8 text-center text-gray-500">
                        No assignments found
                      </td>
                    </tr>
                  ) : (
                    table.getRowModel().rows.map((row) => (
                      <tr
                        key={row.id}
                        className="hover:bg-gray-50 cursor-pointer"
                        onClick={() => navigate(`/accounts/${row.original.faid}`)}
                      >
                        {row.getVisibleCells().map((cell) => (
                          <td key={cell.id} className="px-4 py-3 text-sm">
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="mt-4 flex items-center justify-between">
              <div className="text-sm text-gray-600">
                Showing {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1} to{' '}
                {Math.min(
                  (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
                  filteredData.length
                )}{' '}
                of {filteredData.length} assignments
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => table.previousPage()}
                  disabled={!table.getCanPreviousPage()}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm text-gray-600">
                  Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => table.nextPage()}
                  disabled={!table.getCanNextPage()}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Modals */}
      <UploadAssignmentsModal
        isOpen={isUploadModalOpen}
        onClose={() => {
          setIsUploadModalOpen(false)
          queryClient.invalidateQueries({ queryKey: ['accountAssignments'] })
        }}
        month={selectedMonth}
        analystId={analystId}
      />

      <QuickAssignModal
        isOpen={isQuickAssignModalOpen}
        onClose={() => {
          setIsQuickAssignModalOpen(false)
          setSelectedFaids(new Set())
          queryClient.invalidateQueries({ queryKey: ['accountAssignments'] })
        }}
        selectedFaids={Array.from(selectedFaids)}
        month={selectedMonth}
        analystId={analystId}
      />

      {reassignAssignment && (
        <ReassignModal
          isOpen={!!reassignAssignment}
          onClose={() => {
            setReassignAssignment(null)
            queryClient.invalidateQueries({ queryKey: ['accountAssignments'] })
          }}
          accountAssignment={reassignAssignment}
          analystId={analystId}
          month={selectedMonth}
        />
      )}
    </div>
  )
}
