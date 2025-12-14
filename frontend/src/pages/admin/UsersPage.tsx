import { useMemo, useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Avatar } from '@/components/ui/avatar'
import { CreateUserModal } from '@/components/admin/CreateUserModal'
import { UserActivityLog } from '@/components/admin/UserActivityLog'
import { mockApi } from '@/api/mockApi'
import type { UserManagement, UserRole } from '@/types'
import { users } from '@/api/mock/users'
import {
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  MoreVertical,
  Search,
  X,
  Plus,
  Edit,
  Key,
  UserX,
  UserCheck,
  FileText,
  Activity,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'

/**
 * Format role for display
 */
function formatRole(role: UserRole): string {
  const roleLabels: Record<UserRole, string> = {
    ADMIN: 'Admin',
    MANAGEMENT: 'Management',
    SALES_CLUSTER_HEAD: 'Sales Cluster Head',
    COLLECTION_CLUSTER_HEAD: 'Collection Cluster Head',
    COLLECTION_STRATEGY: 'Collection Strategy',
    COLLECTION_STRATEGIST: 'Collection Strategist',
    INDUSTRY_HEAD: 'Industry Head',
    LEAD: 'Collection Lead',
    ACCOUNT_MANAGER: 'Account Manager',
    ANALYST: 'Collection Analyst',
    BILLING_ANALYST: 'Billing Analyst',
  }
  return roleLabels[role] || role
}

/**
 * Format date for display
 */
function formatDate(dateString?: string): string {
  if (!dateString) return 'Never'
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Get unique teams from users
 */
function getUniqueTeams(): Array<{ id: string; name: string }> {
  const teamMap = new Map<string, string>()
  users.forEach((user) => {
    if (user.teamId) {
      const teamId = String(user.teamId)
      if (!teamMap.has(teamId)) {
        // Use team ID as name since we don't have team names in mock data
        teamMap.set(teamId, `Team ${teamId}`)
      }
    }
  })
  return Array.from(teamMap.entries()).map(([id, name]) => ({ id, name }))
}

/**
 * Get manager name for a user
 */
function getManagerName(user: UserManagement): string {
  // In a real app, this would come from the user's manager_id
  // For now, we'll return a placeholder
  return 'N/A'
}

export default function UsersPage() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [activityLogUserId, setActivityLogUserId] = useState<string | null>(null)

  const [filters, setFilters] = useState<{
    search?: string
    role?: UserRole
    teamId?: string
    status?: 'active' | 'inactive' | 'all'
    page?: number
    pageSize?: number
    sortBy?: string
    sortOrder?: 'asc' | 'desc'
  }>({
    page: 1,
    pageSize: 20,
    status: 'all',
  })
  const [search, setSearch] = useState('')
  const [sorting, setSorting] = useState<SortingState>([])
  const [openActionMenu, setOpenActionMenu] = useState<number | null>(null)

  // Get unique teams for filter
  const teams = useMemo(() => getUniqueTeams(), [])

  // Update filters when search changes (debounced)
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search, page: 1 }))
    }, 300)
    return () => clearTimeout(timeoutId)
  }, [search])

  // Fetch users
  const { data, isLoading } = useQuery({
    queryKey: ['users', filters],
    queryFn: () => {
      const apiFilters: {
        role?: UserRole
        teamId?: string
        isActive?: boolean
        search?: string
        page?: number
        pageSize?: number
        sortBy?: string
        sortOrder?: 'asc' | 'desc'
      } = {
        page: filters.page,
        pageSize: filters.pageSize,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
      }

      if (filters.search) {
        apiFilters.search = filters.search
      }
      if (filters.role) {
        apiFilters.role = filters.role
      }
      if (filters.teamId) {
        apiFilters.teamId = filters.teamId
      }
      if (filters.status && filters.status !== 'all') {
        apiFilters.isActive = filters.status === 'active'
      }

      return mockApi.users.getAll(apiFilters)
    },
  })

  // Fetch all users for summary stats
  const { data: allUsersData } = useQuery({
    queryKey: ['users', 'all'],
    queryFn: () => mockApi.users.getAll({ page: 1, pageSize: 10000 }),
  })

  // Calculate summary stats
  const summaryStats = useMemo(() => {
    if (!allUsersData) {
      return {
        total: 0,
        active: 0,
        byRole: {} as Record<UserRole, number>,
      }
    }

    const total = allUsersData.items.length
    const active = allUsersData.items.filter((u) => u.is_active).length
    const byRole: Record<UserRole, number> = {} as Record<UserRole, number>

    allUsersData.items.forEach((user) => {
      byRole[user.role] = (byRole[user.role] || 0) + 1
    })

    return { total, active, byRole }
  }, [allUsersData])

  // Deactivate mutation
  const deactivateMutation = useMutation({
    mutationFn: (userId: string) => mockApi.users.deactivate(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      setOpenActionMenu(null)
    },
  })

  // Reactivate mutation
  const reactivateMutation = useMutation({
    mutationFn: (userId: string) => mockApi.users.reactivate(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      setOpenActionMenu(null)
    },
  })

  // Reset password mutation
  const resetPasswordMutation = useMutation({
    mutationFn: (userId: string) => mockApi.users.resetPassword(userId),
    onSuccess: (data) => {
      alert(data.message)
      setOpenActionMenu(null)
    },
  })

  // Define columns
  const columns = useMemo<ColumnDef<UserManagement>[]>(
    () => [
      {
        id: 'name',
        header: 'Name',
        cell: ({ row }) => {
          const user = row.original
          return (
            <div className="flex items-center gap-3">
              <Avatar name={user.full_name} />
              <span className="font-medium text-navy">{user.full_name}</span>
            </div>
          )
        },
        size: 200,
      },
      {
        id: 'email',
        header: 'Email',
        cell: ({ row }) => (
          <span className="text-sm text-gray-700">{row.original.email}</span>
        ),
        size: 220,
      },
      {
        id: 'role',
        header: 'Role',
        cell: ({ row }) => {
          const role = row.original.role
          return (
            <Badge className="bg-navy text-white">
              {formatRole(role)}
            </Badge>
          )
        },
        size: 160,
      },
      {
        id: 'team',
        header: 'Team',
        cell: ({ row }) => {
          const teamId = row.original.team_id
          if (!teamId) return <span className="text-sm text-gray-400">—</span>
          const team = teams.find((t) => t.id === teamId)
          return (
            <span className="text-sm text-gray-700">
              {team?.name || `Team ${teamId}`}
            </span>
          )
        },
        size: 120,
      },
      {
        id: 'manager',
        header: 'Manager',
        cell: ({ row }) => {
          const managerName = getManagerName(row.original)
          return (
            <span className="text-sm text-gray-700">
              {managerName}
            </span>
          )
        },
        size: 150,
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const isActive = row.original.is_active
          return (
            <Badge
              className={isActive ? 'bg-green text-white' : 'bg-gray-300 text-gray-700'}
            >
              {isActive ? 'Active' : 'Inactive'}
            </Badge>
          )
        },
        size: 100,
      },
      {
        id: 'lastLogin',
        header: 'Last Login',
        cell: ({ row }) => {
          const lastLogin = row.original.last_login_at
          return (
            <span className="text-sm text-gray-600">
              {formatDate(lastLogin)}
            </span>
          )
        },
        size: 160,
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => {
          const user = row.original
          const isOpen = openActionMenu === parseInt(user.user_id)

          return (
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={(e) => {
                  e.stopPropagation()
                  setOpenActionMenu(isOpen ? null : parseInt(user.user_id))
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
                  <div className="absolute right-0 top-0 mt-8 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                    <button
                      className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 first:rounded-t-lg flex items-center gap-2"
                      onClick={() => {
                        // TODO: Open edit modal
                        alert(`Edit user ${user.full_name}`)
                        setOpenActionMenu(null)
                      }}
                    >
                      <Edit className="h-4 w-4" />
                      Edit User
                    </button>
                    <button
                      className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-2"
                      onClick={() => {
                        resetPasswordMutation.mutate(user.user_id)
                      }}
                    >
                      <Key className="h-4 w-4" />
                      Reset Password
                    </button>
                    {user.is_active ? (
                      <button
                        className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-2 text-red"
                        onClick={() => {
                          if (
                            window.confirm(
                              `Deactivate user ${user.full_name}?`
                            )
                          ) {
                            deactivateMutation.mutate(user.user_id)
                          }
                        }}
                      >
                        <UserX className="h-4 w-4" />
                        Deactivate
                      </button>
                    ) : (
                      <button
                        className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-2 text-green"
                        onClick={() => {
                          reactivateMutation.mutate(user.user_id)
                        }}
                      >
                        <UserCheck className="h-4 w-4" />
                        Reactivate
                      </button>
                    )}
                    <button
                      className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 last:rounded-b-lg flex items-center gap-2"
                      onClick={() => {
                        setActivityLogUserId(user.user_id)
                        setOpenActionMenu(null)
                      }}
                    >
                      <FileText className="h-4 w-4" />
                      View Activity Log
                    </button>
                  </div>
                </>
              )}
            </div>
          )
        },
        size: 60,
      },
    ],
    [openActionMenu, teams, deactivateMutation, reactivateMutation, resetPasswordMutation]
  )

  // Create table instance
  const table = useReactTable({
    data: data?.items || [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onSortingChange: setSorting,
    state: {
      sorting,
      pagination: {
        pageIndex: (filters.page || 1) - 1,
        pageSize: filters.pageSize || 20,
      },
    },
    manualPagination: true,
    pageCount: data?.totalPages || 0,
  })

  // Handle filter changes
  const handleFilterChange = (
    key: keyof typeof filters,
    value: string | undefined
  ) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value || undefined,
      page: 1, // Reset to first page on filter change
    }))
  }

  // Handle pagination
  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }))
    table.setPageIndex(newPage - 1)
  }

  // Get all roles for filter
  const allRoles: UserRole[] = [
    'ADMIN',
    'MANAGEMENT',
    'SALES_CLUSTER_HEAD',
    'COLLECTION_CLUSTER_HEAD',
    'COLLECTION_STRATEGY',
    'COLLECTION_STRATEGIST',
    'INDUSTRY_HEAD',
    'LEAD',
    'ACCOUNT_MANAGER',
    'ANALYST',
    'BILLING_ANALYST',
  ]

  return (
    <div className="bg-gray-50 p-6 min-h-full">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-navy mb-2">User Management</h1>
            <p className="text-gray-600">Manage system users and their permissions</p>
          </div>
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => navigate('/admin/users/activity-log-test')}
            >
              <Activity className="h-4 w-4 mr-2" />
              Test Activity Log
            </Button>
            <Button
              className="bg-yellow text-navy hover:bg-yellow/90"
              onClick={() => setIsCreateModalOpen(true)}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add User
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">
                Total Users
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-navy">
                {summaryStats.total}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">
                Active Users
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-navy">
                {summaryStats.active}
              </div>
            </CardContent>
          </Card>

          <Card className="md:col-span-2">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">
                Breakdown by Role
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {Object.entries(summaryStats.byRole).map(([role, count]) => (
                  <Badge
                    key={role}
                    variant="outline"
                    className="bg-navy/10 text-navy border-navy/20"
                  >
                    {formatRole(role as UserRole)}: {count}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filter Bar */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              {/* Search */}
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search by name or email..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-10"
                  />
                  {search && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute right-1 top-1/2 transform -translate-y-1/2 h-7 w-7"
                      onClick={() => {
                        setSearch('')
                        setFilters((prev) => ({
                          ...prev,
                          search: undefined,
                          page: 1,
                        }))
                      }}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>

              {/* Role Filter */}
              <div className="w-full md:w-48">
                <select
                  value={filters.role || ''}
                  onChange={(e) =>
                    handleFilterChange('role', e.target.value || undefined)
                  }
                  className="w-full h-10 px-3 rounded-md border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan focus:border-transparent"
                >
                  <option value="">All Roles</option>
                  {allRoles.map((role) => (
                    <option key={role} value={role}>
                      {formatRole(role)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Team Filter */}
              <div className="w-full md:w-48">
                <select
                  value={filters.teamId || ''}
                  onChange={(e) =>
                    handleFilterChange('teamId', e.target.value || undefined)
                  }
                  className="w-full h-10 px-3 rounded-md border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan focus:border-transparent"
                >
                  <option value="">All Teams</option>
                  {teams.map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status Filter */}
              <div className="w-full md:w-48">
                <select
                  value={filters.status || 'all'}
                  onChange={(e) =>
                    handleFilterChange(
                      'status',
                      e.target.value === 'all' ? undefined : e.target.value
                    )
                  }
                  className="w-full h-10 px-3 rounded-md border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan focus:border-transparent"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Users Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-navy">Users</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-12">
                <p className="text-gray-600">Loading users...</p>
              </div>
            ) : data && data.items.length > 0 ? (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      {table.getHeaderGroups().map((headerGroup) => (
                        <tr
                          key={headerGroup.id}
                          className="border-b border-gray-200"
                        >
                          {headerGroup.headers.map((header) => (
                            <th
                              key={header.id}
                              className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50"
                              style={{ width: header.getSize() }}
                            >
                              {header.isPlaceholder ? null : (
                                <div
                                  className={`flex items-center gap-2 ${
                                    header.column.getCanSort()
                                      ? 'cursor-pointer select-none'
                                      : ''
                                  }`}
                                  onClick={header.column.getToggleSortingHandler()}
                                >
                                  {flexRender(
                                    header.column.columnDef.header,
                                    header.getContext()
                                  )}
                                  {header.column.getCanSort() && (
                                    <span className="text-gray-400">
                                      {header.column.getIsSorted() === 'asc' ? (
                                        <ChevronUp className="h-4 w-4" />
                                      ) : header.column.getIsSorted() ===
                                        'desc' ? (
                                        <ChevronDown className="h-4 w-4" />
                                      ) : (
                                        <ChevronUp className="h-4 w-4 opacity-0" />
                                      )}
                                    </span>
                                  )}
                                </div>
                              )}
                            </th>
                          ))}
                        </tr>
                      ))}
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {table.getRowModel().rows.map((row) => (
                        <tr
                          key={row.id}
                          className="hover:bg-cyan/5 transition-colors"
                        >
                          {row.getVisibleCells().map((cell) => (
                            <td
                              key={cell.id}
                              className="px-4 py-4 whitespace-nowrap text-sm"
                            >
                              {flexRender(
                                cell.column.columnDef.cell,
                                cell.getContext()
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-200">
                  <div className="text-sm text-gray-600">
                    Showing{' '}
                    {((filters.page || 1) - 1) * (filters.pageSize || 20) + 1}{' '}
                    to{' '}
                    {Math.min(
                      (filters.page || 1) * (filters.pageSize || 20),
                      data.total
                    )}{' '}
                    of {data.total} users
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange((filters.page || 1) - 1)}
                      disabled={(filters.page || 1) <= 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Previous
                    </Button>
                    <div className="text-sm text-gray-600">
                      Page {filters.page || 1} of {data.totalPages}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange((filters.page || 1) + 1)}
                      disabled={(filters.page || 1) >= data.totalPages}
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-12">
                <p className="text-gray-600 mb-4">No users found</p>
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('')
                    setFilters({
                      page: 1,
                      pageSize: 20,
                      status: 'all',
                    })
                  }}
                >
                  Clear Filters
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Create User Modal */}
        <CreateUserModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['users'] })
          }}
        />

        {/* Activity Log Modal */}
        {activityLogUserId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => setActivityLogUserId(null)}
            />

            {/* Modal */}
            <div className="relative bg-white rounded-lg shadow-lg w-full max-w-5xl mx-4 max-h-[90vh] overflow-y-auto">
              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200 sticky top-0 bg-white z-10">
                <h2 className="text-2xl font-semibold text-navy">User Activity Log</h2>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setActivityLogUserId(null)}
                  className="h-8 w-8"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Content */}
              <div className="p-6">
                <UserActivityLog userId={activityLogUserId} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

