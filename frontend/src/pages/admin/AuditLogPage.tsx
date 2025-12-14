import { useState, useMemo, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { mockApi } from '@/api/mockApi'
import { users } from '@/api/mock/users'
import type { AuditLog, AuditActionType, EntityType } from '@/api/mock/auditLogs'
import {
  FileText,
  Download,
  ChevronDown,
  ChevronUp,
  Calendar,
  X,
  ChevronRight,
} from 'lucide-react'

// Action type labels
const actionLabels: Record<AuditActionType, string> = {
  USER_LOGIN: 'User Login',
  USER_LOGOUT: 'User Logout',
  USER_CREATED: 'User Created',
  USER_UPDATED: 'User Updated',
  USER_DEACTIVATED: 'User Deactivated',
  TEAM_CREATED: 'Team Created',
  TEAM_UPDATED: 'Team Updated',
  CLUSTER_CREATED: 'Cluster Created',
  CLUSTER_UPDATED: 'Cluster Updated',
  PTP_CREATED: 'PTP Created',
  PTP_STATUS_CHANGED: 'PTP Status Changed',
  ARRANGEMENT_CREATED: 'Arrangement Created',
  ARRANGEMENT_APPROVED: 'Arrangement Approved',
  ARRANGEMENT_REJECTED: 'Arrangement Rejected',
  SCORE_UPDATED: 'Score Updated',
  TARGET_UPLOADED: 'Target Uploaded',
  REQUEST_CREATED: 'Request Created',
  REQUEST_COMPLETED: 'Request Completed',
}

// Entity type options
const entityTypes: EntityType[] = ['User', 'Team', 'Cluster', 'Account', 'PTP', 'Arrangement', 'Score', 'Target', 'Request']

// Action type options
const actionTypes: AuditActionType[] = [
  'USER_LOGIN',
  'USER_LOGOUT',
  'USER_CREATED',
  'USER_UPDATED',
  'USER_DEACTIVATED',
  'TEAM_CREATED',
  'TEAM_UPDATED',
  'CLUSTER_CREATED',
  'CLUSTER_UPDATED',
  'PTP_CREATED',
  'PTP_STATUS_CHANGED',
  'ARRANGEMENT_CREATED',
  'ARRANGEMENT_APPROVED',
  'ARRANGEMENT_REJECTED',
  'SCORE_UPDATED',
  'TARGET_UPLOADED',
  'REQUEST_CREATED',
  'REQUEST_COMPLETED',
]

// Format timestamp
function formatTimestamp(timestamp: string): string {
  const date = new Date(timestamp)
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

// Format value for display
function formatValue(value: any): string {
  if (value === null || value === undefined) return 'N/A'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (typeof value === 'object') return JSON.stringify(value, null, 2)
  return String(value)
}

export default function AuditLogPage() {
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())
  const [sorting, setSorting] = useState<SortingState>([])
  const [filters, setFilters] = useState<{
    dateFrom?: string
    dateTo?: string
    userId?: string
    action?: AuditActionType
    entityType?: EntityType
    page?: number
    pageSize?: number
  }>({
    page: 1,
    pageSize: 20,
  })

  // Set default date range (last 30 days)
  useEffect(() => {
    const toDate = new Date()
    const fromDate = new Date()
    fromDate.setDate(fromDate.getDate() - 30)

    setFilters((prev) => ({
      ...prev,
      dateFrom: fromDate.toISOString().split('T')[0],
      dateTo: toDate.toISOString().split('T')[0],
    }))
  }, [])

  // Get sort parameters from table state
  const sortBy = sorting[0]?.id
  const sortOrder = sorting[0]?.desc ? 'desc' : 'asc'

  // Fetch audit logs
  const { data, isLoading } = useQuery({
    queryKey: ['auditLogs', filters, sortBy, sortOrder],
    queryFn: () =>
      mockApi.auditLogs.getAll({
        ...filters,
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'asc' | 'desc',
      }),
  })

  // Toggle row expansion
  const toggleRow = (logId: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev)
      if (next.has(logId)) {
        next.delete(logId)
      } else {
        next.add(logId)
      }
      return next
    })
  }

  // Handle filter changes
  const handleFilterChange = (key: keyof typeof filters, value: string | undefined) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value || undefined,
      page: 1, // Reset to first page on filter change
    }))
  }

  // Clear all filters
  const clearFilters = () => {
    const toDate = new Date()
    const fromDate = new Date()
    fromDate.setDate(fromDate.getDate() - 30)

    setFilters({
      dateFrom: fromDate.toISOString().split('T')[0],
      dateTo: toDate.toISOString().split('T')[0],
      page: 1,
      pageSize: 20,
    })
  }

  // Export to CSV
  const handleExport = () => {
    if (!data) return

    const headers = ['Timestamp', 'User', 'Action', 'Entity Type', 'Entity ID', 'IP Address']
    const rows = data.items.map((log) => [
      formatTimestamp(log.timestamp),
      log.userName,
      actionLabels[log.action],
      log.entityType,
      log.entityId,
      log.ipAddress,
    ])

    const csvContent = [headers, ...rows].map((row) => row.join(',')).join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `audit-log-${new Date().toISOString().split('T')[0]}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
  }

  // Define columns
  const columns = useMemo<ColumnDef<AuditLog>[]>(
    () => [
      {
        id: 'expand',
        header: '',
        cell: ({ row }) => {
          const isExpanded = expandedRows.has(row.original.id)
          return (
            <button
              onClick={() => toggleRow(row.original.id)}
              className="p-1 hover:bg-gray-100 rounded"
            >
              {isExpanded ? (
                <ChevronDown className="h-4 w-4 text-gray-600" />
              ) : (
                <ChevronRight className="h-4 w-4 text-gray-600" />
              )}
            </button>
          )
        },
        size: 40,
      },
      {
        accessorKey: 'timestamp',
        header: ({ column }) => (
          <button
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="flex items-center gap-2 hover:text-cyan"
          >
            Timestamp
            {column.getIsSorted() === 'asc' ? (
              <ChevronUp className="h-4 w-4" />
            ) : column.getIsSorted() === 'desc' ? (
              <ChevronDown className="h-4 w-4" />
            ) : null}
          </button>
        ),
        cell: ({ row }) => (
          <span className="text-sm text-gray-700">{formatTimestamp(row.original.timestamp)}</span>
        ),
      },
      {
        accessorKey: 'userName',
        header: ({ column }) => (
          <button
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="flex items-center gap-2 hover:text-cyan"
          >
            User
            {column.getIsSorted() === 'asc' ? (
              <ChevronUp className="h-4 w-4" />
            ) : column.getIsSorted() === 'desc' ? (
              <ChevronDown className="h-4 w-4" />
            ) : null}
          </button>
        ),
        cell: ({ row }) => (
          <span className="text-sm text-gray-700 font-medium">{row.original.userName}</span>
        ),
      },
      {
        accessorKey: 'action',
        header: 'Action',
        cell: ({ row }) => (
          <Badge variant="outline" className="bg-cyan/10 text-cyan border-cyan/20">
            {actionLabels[row.original.action]}
          </Badge>
        ),
      },
      {
        accessorKey: 'entityType',
        header: 'Entity Type',
        cell: ({ row }) => (
          <span className="text-sm text-gray-700">{row.original.entityType}</span>
        ),
      },
      {
        accessorKey: 'entityId',
        header: 'Entity ID',
        cell: ({ row }) => (
          <span className="text-sm text-gray-600 font-mono">{row.original.entityId}</span>
        ),
      },
      {
        accessorKey: 'ipAddress',
        header: 'IP Address',
        cell: ({ row }) => (
          <span className="text-sm text-gray-600 font-mono">{row.original.ipAddress}</span>
        ),
      },
    ],
    [expandedRows]
  )

  // Create table instance
  const table = useReactTable({
    data: data?.items || [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onSortingChange: setSorting,
    state: {
      sorting,
    },
  })

  // Get unique users for filter
  const uniqueUsers = useMemo(() => {
    const userMap = new Map<number, string>()
    users.forEach((user) => {
      userMap.set(user.id, user.name)
    })
    return Array.from(userMap.entries()).map(([id, name]) => ({ id, name }))
  }, [])

  return (
    <div className="p-6 space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <FileText className="h-6 w-6 text-navy" />
          <h1 className="text-2xl font-bold text-navy">Audit Log</h1>
        </div>
        <Button
          onClick={handleExport}
          disabled={!data || data.items.length === 0}
          className="bg-yellow text-navy hover:bg-yellow/90"
        >
          <Download className="h-4 w-4 mr-2" />
          Export
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-navy text-lg font-semibold">Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Date From */}
            <div>
              <label htmlFor="dateFrom" className="block text-sm font-medium text-gray-700 mb-1">
                From Date
              </label>
              <Input
                id="dateFrom"
                type="date"
                value={filters.dateFrom || ''}
                onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
              />
            </div>

            {/* Date To */}
            <div>
              <label htmlFor="dateTo" className="block text-sm font-medium text-gray-700 mb-1">
                To Date
              </label>
              <Input
                id="dateTo"
                type="date"
                value={filters.dateTo || ''}
                onChange={(e) => handleFilterChange('dateTo', e.target.value)}
              />
            </div>

            {/* User Filter */}
            <div>
              <label htmlFor="userId" className="block text-sm font-medium text-gray-700 mb-1">
                User
              </label>
              <select
                id="userId"
                value={filters.userId || ''}
                onChange={(e) => handleFilterChange('userId', e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan focus-visible:ring-offset-2"
              >
                <option value="">All Users</option>
                {uniqueUsers.map((user) => (
                  <option key={user.id} value={String(user.id)}>
                    {user.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Action Type Filter */}
            <div>
              <label htmlFor="action" className="block text-sm font-medium text-gray-700 mb-1">
                Action Type
              </label>
              <select
                id="action"
                value={filters.action || ''}
                onChange={(e) => handleFilterChange('action', e.target.value as AuditActionType)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan focus-visible:ring-offset-2"
              >
                <option value="">All Actions</option>
                {actionTypes.map((action) => (
                  <option key={action} value={action}>
                    {actionLabels[action]}
                  </option>
                ))}
              </select>
            </div>

            {/* Entity Type Filter */}
            <div>
              <label htmlFor="entityType" className="block text-sm font-medium text-gray-700 mb-1">
                Entity Type
              </label>
              <select
                id="entityType"
                value={filters.entityType || ''}
                onChange={(e) => handleFilterChange('entityType', e.target.value as EntityType)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan focus-visible:ring-offset-2"
              >
                <option value="">All Entities</option>
                {entityTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Filter Actions */}
          <div className="flex gap-2 mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                const toDate = new Date()
                const fromDate = new Date()
                fromDate.setDate(fromDate.getDate() - 30)
                setFilters((prev) => ({
                  ...prev,
                  dateFrom: fromDate.toISOString().split('T')[0],
                  dateTo: toDate.toISOString().split('T')[0],
                }))
              }}
              className="h-10"
            >
              <Calendar className="h-4 w-4 mr-2" />
              Last 30 Days
            </Button>
            {(filters.userId || filters.action || filters.entityType) && (
              <Button
                type="button"
                variant="outline"
                onClick={clearFilters}
                className="h-10"
              >
                <X className="h-4 w-4 mr-2" />
                Clear Filters
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Audit Log Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-navy text-lg font-semibold">
            Audit Log Entries {data && `(${data.total})`}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-gray-600">Loading audit logs...</div>
          ) : !data || data.items.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 font-medium">No audit log entries found</p>
              <p className="text-sm text-gray-500 mt-2">
                Try adjusting your filters to see more results
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <tr key={headerGroup.id} className="border-b border-gray-200">
                      {headerGroup.headers.map((header) => (
                        <th
                          key={header.id}
                          className="px-4 py-3 text-left text-sm font-semibold text-gray-700 bg-gray-50"
                          style={{ width: header.getSize() }}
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
                  {table.getRowModel().rows.map((row) => {
                    const log = row.original
                    const isExpanded = expandedRows.has(log.id)
                    return (
                      <>
                        <tr
                          key={row.id}
                          className="hover:bg-gray-50 cursor-pointer transition-colors"
                          onClick={() => toggleRow(log.id)}
                        >
                          {row.getVisibleCells().map((cell) => (
                            <td key={cell.id} className="px-4 py-3 text-sm">
                              {flexRender(cell.column.columnDef.cell, cell.getContext())}
                            </td>
                          ))}
                        </tr>
                        {isExpanded && (
                          <tr key={`${row.id}-expanded`}>
                            <td colSpan={columns.length} className="px-4 py-4 bg-gray-50">
                              <div className="space-y-4">
                                {/* Changes Section */}
                                {log.changes && log.changes.length > 0 && (
                                  <div>
                                    <h4 className="text-sm font-semibold text-gray-700 mb-2">
                                      Changes:
                                    </h4>
                                    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                                      <table className="w-full text-sm">
                                        <thead className="bg-gray-100">
                                          <tr>
                                            <th className="px-3 py-2 text-left font-medium text-gray-700">
                                              Field
                                            </th>
                                            <th className="px-3 py-2 text-left font-medium text-gray-700">
                                              Old Value
                                            </th>
                                            <th className="px-3 py-2 text-left font-medium text-gray-700">
                                              New Value
                                            </th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-200">
                                          {log.changes.map((change, idx) => (
                                            <tr key={idx}>
                                              <td className="px-3 py-2 font-medium text-gray-700">
                                                {change.field}
                                              </td>
                                              <td className="px-3 py-2 text-gray-600">
                                                <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                                                  {formatValue(change.oldValue)}
                                                </code>
                                              </td>
                                              <td className="px-3 py-2 text-gray-600">
                                                <code className="text-xs bg-cyan/10 text-cyan px-2 py-1 rounded">
                                                  {formatValue(change.newValue)}
                                                </code>
                                              </td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  </div>
                                )}

                                {/* Details Section */}
                                {log.details && Object.keys(log.details).length > 0 && (
                                  <div>
                                    <h4 className="text-sm font-semibold text-gray-700 mb-2">
                                      Additional Details:
                                    </h4>
                                    <div className="bg-white border border-gray-200 rounded-lg p-3">
                                      <pre className="text-xs text-gray-600 whitespace-pre-wrap">
                                        {JSON.stringify(log.details, null, 2)}
                                      </pre>
                                    </div>
                                  </div>
                                )}

                                {(!log.changes || log.changes.length === 0) &&
                                  (!log.details || Object.keys(log.details).length === 0) && (
                                    <p className="text-sm text-gray-500 italic">
                                      No additional details available
                                    </p>
                                  )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    )
                  })}
                </tbody>
              </table>

              {/* Pagination */}
              {data && data.totalPages > 1 && (
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200">
                  <div className="text-sm text-gray-600">
                    Showing {((filters.page || 1) - 1) * (filters.pageSize || 20) + 1} to{' '}
                    {Math.min((filters.page || 1) * (filters.pageSize || 20), data.total)} of{' '}
                    {data.total} entries
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          page: Math.max(1, (prev.page || 1) - 1),
                        }))
                      }
                      disabled={(filters.page || 1) === 1}
                    >
                      Previous
                    </Button>
                    <span className="flex items-center px-3 text-sm text-gray-700">
                      Page {filters.page || 1} of {data.totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          page: Math.min(data.totalPages, (prev.page || 1) + 1),
                        }))
                      }
                      disabled={(filters.page || 1) === data.totalPages}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

