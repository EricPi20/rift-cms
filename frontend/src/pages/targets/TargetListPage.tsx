import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { mockApi } from '@/api/mockApi'
import { formatCurrency, formatPercent } from '@/lib/formatters'
import type { CollectorTarget, TargetStatus } from '@/types'
import {
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  MoreVertical,
  Edit,
  Trash2,
  Send,
  Filter,
  X,
  Upload,
} from 'lucide-react'

export default function TargetListPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  // Get current month in YYYY-MM format
  const getCurrentMonth = () => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  }

  const [selectedMonth, setSelectedMonth] = useState<string>('')
  const [selectedTeam, setSelectedTeam] = useState<string>('')
  const [selectedStatus, setSelectedStatus] = useState<TargetStatus | ''>('')
  const [sorting, setSorting] = useState<SortingState>([])
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set())

  const { data: targets, isLoading } = useQuery({
    queryKey: ['targets', selectedMonth || 'all'],
    queryFn: () => mockApi.targets.getAll(selectedMonth || undefined),
  })

  const deleteMutation = useMutation({
    mutationFn: (targetId: string) => mockApi.targets.delete(targetId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['targets'] })
      setSelectedRows(new Set())
    },
  })

  const publishMutation = useMutation({
    mutationFn: (targetIds: string[]) => {
      // Publish individual targets
      return Promise.all(
        targetIds.map((id) => {
          const target = targets?.find((t) => t.target_id === id)
          if (target && target.status === 'DRAFT') {
            return mockApi.targets.update(id, { status: 'PUBLISHED' })
          }
          return Promise.resolve()
        })
      )
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['targets'] })
      setSelectedRows(new Set())
    },
  })

  // Get unique teams and statuses for filters
  const teams = useMemo(() => {
    if (!targets) return []
    const uniqueTeams = new Map<string, string>()
    targets.forEach((t) => {
      if (!uniqueTeams.has(t.team_id)) {
        uniqueTeams.set(t.team_id, t.team_name)
      }
    })
    return Array.from(uniqueTeams.entries()).map(([id, name]) => ({ id, name }))
  }, [targets])

  // Filter targets
  const filteredTargets = useMemo(() => {
    if (!targets) return []
    return targets.filter((target) => {
      if (selectedTeam && target.team_id !== selectedTeam) return false
      if (selectedStatus && target.status !== selectedStatus) return false
      return true
    })
  }, [targets, selectedTeam, selectedStatus])

  const columns: ColumnDef<CollectorTarget>[] = [
    {
      id: 'select',
      header: ({ table }) => (
        <input
          type="checkbox"
          checked={table.getIsAllRowsSelected()}
          onChange={(e) => {
            table.toggleAllRowsSelected(e.target.checked)
            if (e.target.checked) {
              setSelectedRows(new Set(filteredTargets.map((t) => t.target_id)))
            } else {
              setSelectedRows(new Set())
            }
          }}
          className="rounded border-gray-300"
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          checked={selectedRows.has(row.original.target_id)}
          onChange={(e) => {
            const newSelected = new Set(selectedRows)
            if (e.target.checked) {
              newSelected.add(row.original.target_id)
            } else {
              newSelected.delete(row.original.target_id)
            }
            setSelectedRows(newSelected)
          }}
          className="rounded border-gray-300"
        />
      ),
      enableSorting: false,
    },
    {
      accessorKey: 'collector_name',
      header: ({ column }) => (
        <button
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          className="flex items-center gap-2 hover:text-cyan"
        >
          Collector Name
          {column.getIsSorted() === 'asc' ? (
            <ChevronUp className="h-4 w-4" />
          ) : column.getIsSorted() === 'desc' ? (
            <ChevronDown className="h-4 w-4" />
          ) : null}
        </button>
      ),
    },
    {
      accessorKey: 'team_name',
      header: 'Team',
    },
    {
      accessorKey: 'collection_target',
      header: ({ column }) => (
        <button
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          className="flex items-center gap-2 hover:text-cyan"
        >
          Collection Target
          {column.getIsSorted() === 'asc' ? (
            <ChevronUp className="h-4 w-4" />
          ) : column.getIsSorted() === 'desc' ? (
            <ChevronDown className="h-4 w-4" />
          ) : null}
        </button>
      ),
      cell: ({ row }) => formatCurrency(row.original.collection_target),
    },
    {
      accessorKey: 'dso_target',
      header: 'DSO Target',
      cell: ({ row }) => `${row.original.dso_target} days`,
    },
    {
      accessorKey: 'contact_rate_target',
      header: 'Contact Rate',
      cell: ({ row }) => formatPercent(row.original.contact_rate_target),
    },
    {
      accessorKey: 'ptp_rate_target',
      header: 'PTP Rate',
      cell: ({ row }) => formatPercent(row.original.ptp_rate_target),
    },
    {
      accessorKey: 'ptp_kept_rate_target',
      header: 'PTP Kept Rate',
      cell: ({ row }) => formatPercent(row.original.ptp_kept_rate_target),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const status = row.original.status
        const variants: Record<TargetStatus, { bg: string; text: string }> = {
          DRAFT: { bg: 'bg-amber', text: 'text-white' },
          PUBLISHED: { bg: 'bg-green', text: 'text-white' },
          LOCKED: { bg: 'bg-gray-600', text: 'text-white' },
        }
        const variant = variants[status]
        return (
          <Badge className={`${variant.bg} ${variant.text}`}>{status}</Badge>
        )
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => {
        const target = row.original
        const canEdit = target.status !== 'LOCKED'
        const canDelete = target.status === 'DRAFT'

        return (
          <div className="flex items-center gap-2">
            {canEdit && (
              <button
                onClick={() => {
                  // In a real app, this would open an edit modal
                  alert(`Edit target ${target.target_id}`)
                }}
                className="p-1 hover:bg-gray-100 rounded"
                title="Edit"
              >
                <Edit className="h-4 w-4 text-cyan" />
              </button>
            )}
            {canDelete && (
              <button
                onClick={() => {
                  if (window.confirm(`Delete target for ${target.collector_name}?`)) {
                    deleteMutation.mutate(target.target_id)
                  }
                }}
                className="p-1 hover:bg-gray-100 rounded"
                title="Delete"
              >
                <Trash2 className="h-4 w-4 text-red" />
              </button>
            )}
          </div>
        )
      },
    },
  ]

  const table = useReactTable({
    data: filteredTargets,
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
        pageSize: 20,
      },
    },
  })

  const handleBulkPublish = () => {
    if (selectedRows.size === 0) {
      alert('Please select targets to publish')
      return
    }

    const draftTargets = Array.from(selectedRows).filter((id) => {
      const target = targets?.find((t) => t.target_id === id)
      return target?.status === 'DRAFT'
    })

    if (draftTargets.length === 0) {
      alert('No draft targets selected')
      return
    }

    if (window.confirm(`Publish ${draftTargets.length} target(s)?`)) {
      publishMutation.mutate(draftTargets)
    }
  }

  const handleBulkDelete = () => {
    if (selectedRows.size === 0) {
      alert('Please select targets to delete')
      return
    }

    const draftTargets = Array.from(selectedRows).filter((id) => {
      const target = targets?.find((t) => t.target_id === id)
      return target?.status === 'DRAFT'
    })

    if (draftTargets.length === 0) {
      alert('Can only delete draft targets')
      return
    }

    if (window.confirm(`Delete ${draftTargets.length} draft target(s)?`)) {
      draftTargets.forEach((id) => deleteMutation.mutate(id))
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <p className="text-gray-600">Loading targets...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-navy mb-2">Target List</h1>
            <p className="text-gray-600">View and manage collection targets</p>
          </div>
          <Button
            onClick={() => navigate('/targets/upload')}
            className="bg-yellow text-navy hover:bg-yellow/90"
          >
            <Upload className="h-4 w-4 mr-2" />
            Upload Targets
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-cyan" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Month</label>
                <Input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  placeholder="All months"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Team</label>
                <select
                  value={selectedTeam}
                  onChange={(e) => setSelectedTeam(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan"
                >
                  <option value="">All Teams</option>
                  {teams.map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value as TargetStatus | '')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan"
                >
                  <option value="">All Statuses</option>
                  <option value="DRAFT">Draft</option>
                  <option value="PUBLISHED">Published</option>
                  <option value="LOCKED">Locked</option>
                </select>
              </div>
            </div>
            {(selectedMonth || selectedTeam || selectedStatus) && (
              <div className="mt-4 flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSelectedMonth('')
                    setSelectedTeam('')
                    setSelectedStatus('')
                  }}
                >
                  <X className="h-4 w-4 mr-2" />
                  Clear Filters
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Bulk Actions */}
        {selectedRows.size > 0 && (
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  {selectedRows.size} target{selectedRows.size !== 1 ? 's' : ''} selected
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    onClick={handleBulkPublish}
                    disabled={publishMutation.isPending}
                    className="bg-green text-white hover:bg-green/90"
                    size="sm"
                  >
                    <Send className="h-4 w-4 mr-2" />
                    Publish Selected
                  </Button>
                  <Button
                    onClick={handleBulkDelete}
                    disabled={deleteMutation.isPending}
                    className="bg-red text-white hover:bg-red/90"
                    size="sm"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Selected
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle>Targets</CardTitle>
            <CardDescription>
              {filteredTargets.length} target{filteredTargets.length !== 1 ? 's' : ''} found
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <tr key={headerGroup.id} className="border-b border-gray-200">
                      {headerGroup.headers.map((header) => (
                        <th
                          key={header.id}
                          className="px-4 py-3 text-left text-sm font-semibold text-gray-700 bg-gray-50"
                        >
                          {header.isPlaceholder
                            ? null
                            : flexRender(header.column.columnDef.header, header.getContext())}
                        </th>
                      ))}
                    </tr>
                  ))}
                </thead>
                <tbody>
                  {table.getRowModel().rows.length === 0 ? (
                    <tr>
                      <td colSpan={columns.length} className="px-4 py-8 text-center text-gray-500">
                        No targets found
                      </td>
                    </tr>
                  ) : (
                    table.getRowModel().rows.map((row) => (
                      <tr
                        key={row.id}
                        onClick={() => {
                          // In a real app, this would open an edit modal
                          alert(`View/edit target ${row.original.target_id}`)
                        }}
                        className="border-b border-gray-200 hover:bg-gray-50 cursor-pointer"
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
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-gray-600">
                Showing {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1} to{' '}
                {Math.min(
                  (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
                  filteredTargets.length
                )}{' '}
                of {filteredTargets.length} targets
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => table.previousPage()}
                  disabled={!table.getCanPreviousPage()}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => table.nextPage()}
                  disabled={!table.getCanNextPage()}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

