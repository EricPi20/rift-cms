import { useMemo, useState, useEffect } from 'react'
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
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Avatar } from '@/components/ui/avatar'
import { TeamMembersModal } from '@/components/admin/TeamMembersModal'
import { TeamModal } from '@/components/admin/TeamModal'
import { mockApi } from '@/api/mockApi'
import type { TeamManagement, Segment } from '@/types'
import {
  ChevronUp,
  ChevronDown,
  Search,
  X,
  Plus,
  Edit,
  Users,
  LayoutGrid,
  Table as TableIcon,
} from 'lucide-react'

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
 * Get segment badge color
 */
function getSegmentBadgeColor(segment: Segment): string {
  const segmentColors: Record<Segment, string> = {
    KEY_ACCOUNTS: 'bg-navy text-white',
    EMERGING_VERTICALS: 'bg-cyan text-white',
    GOVERNMENT: 'bg-green text-white',
    OMNI: 'bg-amber text-white',
  }
  return segmentColors[segment] || 'bg-gray-200 text-gray-700'
}

type ViewMode = 'card' | 'table'

export default function TeamsPage() {
  const [viewMode, setViewMode] = useState<ViewMode>('card')
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<{
    search?: string
    segment?: Segment
    status?: 'active' | 'inactive' | 'all'
  }>({
    status: 'all',
  })
  const [sorting, setSorting] = useState<SortingState>([])
  const [selectedTeam, setSelectedTeam] = useState<TeamManagement | null>(null)
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false)
  const [teamToEdit, setTeamToEdit] = useState<TeamManagement | null>(null)

  // Update filters when search changes (debounced)
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search }))
    }, 300)
    return () => clearTimeout(timeoutId)
  }, [search])

  // Fetch teams
  const { data: teams, isLoading } = useQuery({
    queryKey: ['teams'],
    queryFn: () => mockApi.teams.getAll(),
  })

  // Filter teams
  const filteredTeams = useMemo(() => {
    if (!teams) return []

    let filtered = [...teams]

    // Search filter
    if (filters.search) {
      const searchLower = filters.search.toLowerCase()
      filtered = filtered.filter(
        (team) =>
          team.team_name.toLowerCase().includes(searchLower) ||
          team.team_lead_name.toLowerCase().includes(searchLower)
      )
    }

    // Segment filter
    if (filters.segment) {
      filtered = filtered.filter((team) => team.segment_focus === filters.segment)
    }

    // Status filter
    if (filters.status && filters.status !== 'all') {
      filtered = filtered.filter(
        (team) => team.is_active === (filters.status === 'active')
      )
    }

    return filtered
  }, [teams, filters])

  // Define columns for table view
  const columns = useMemo<ColumnDef<TeamManagement>[]>(
    () => [
      {
        id: 'name',
        header: 'Name',
        cell: ({ row }) => (
          <span className="font-medium text-navy">{row.original.team_name}</span>
        ),
        size: 200,
      },
      {
        id: 'lead',
        header: 'Lead',
        cell: ({ row }) => {
          const team = row.original
          return (
            <div className="flex items-center gap-3">
              <Avatar name={team.team_lead_name} />
              <span className="text-sm text-gray-700">{team.team_lead_name}</span>
            </div>
          )
        },
        size: 200,
      },
      {
        id: 'segment',
        header: 'Segment',
        cell: ({ row }) => {
          const segment = row.original.segment_focus
          return (
            <Badge className={getSegmentBadgeColor(segment)}>
              {formatSegment(segment)}
            </Badge>
          )
        },
        size: 150,
      },
      {
        id: 'members',
        header: 'Members',
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-gray-400" />
            <span className="text-sm text-gray-700">{row.original.member_count}</span>
          </div>
        ),
        size: 120,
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
        id: 'actions',
        header: '',
        cell: ({ row }) => {
          const team = row.original
          return (
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation()
                  setTeamToEdit(team)
                  setIsTeamModalOpen(true)
                }}
              >
                <Edit className="h-4 w-4 mr-1" />
                Edit
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation()
                  setSelectedTeam(team)
                }}
              >
                <Users className="h-4 w-4 mr-1" />
                View Members
              </Button>
            </div>
          )
        },
        size: 200,
      },
    ],
    []
  )

  // Create table instance
  const table = useReactTable({
    data: filteredTeams,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onSortingChange: setSorting,
    state: {
      sorting,
    },
  })

  // Handle filter changes
  const handleFilterChange = (
    key: keyof typeof filters,
    value: string | undefined
  ) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value || undefined,
    }))
  }

  // Get all segments for filter
  const allSegments: Segment[] = [
    'KEY_ACCOUNTS',
    'EMERGING_VERTICALS',
    'GOVERNMENT',
    'OMNI',
  ]

  return (
    <div className="bg-gray-50 p-6 min-h-full">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-navy mb-2">Team Management</h1>
            <p className="text-gray-600">Manage collection teams and their members</p>
          </div>
          <Button
            className="bg-yellow text-navy hover:bg-yellow/90"
            onClick={() => {
              setTeamToEdit(null)
              setIsTeamModalOpen(true)
            }}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Team
          </Button>
        </div>

        {/* View Toggle and Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
              {/* View Toggle */}
              <div className="flex items-center gap-2 border border-gray-200 rounded-lg p-1">
                <Button
                  variant={viewMode === 'card' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('card')}
                  className={viewMode === 'card' ? 'bg-navy text-white' : ''}
                >
                  <LayoutGrid className="h-4 w-4 mr-2" />
                  Card View
                </Button>
                <Button
                  variant={viewMode === 'table' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('table')}
                  className={viewMode === 'table' ? 'bg-navy text-white' : ''}
                >
                  <TableIcon className="h-4 w-4 mr-2" />
                  Table View
                </Button>
              </div>

              {/* Filters */}
              <div className="flex flex-col md:flex-row gap-4 flex-1 md:justify-end">
                {/* Search */}
                <div className="flex-1 md:max-w-xs">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search by team name..."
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
                          }))
                        }}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>

                {/* Segment Filter */}
                <div className="w-full md:w-48">
                  <select
                    value={filters.segment || ''}
                    onChange={(e) =>
                      handleFilterChange('segment', e.target.value || undefined)
                    }
                    className="w-full h-10 px-3 rounded-md border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan focus:border-transparent"
                  >
                    <option value="">All Segments</option>
                    {allSegments.map((segment) => (
                      <option key={segment} value={segment}>
                        {formatSegment(segment)}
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
            </div>
          </CardContent>
        </Card>

        {/* Content */}
        {isLoading ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-12">
                <p className="text-gray-600">Loading teams...</p>
              </div>
            </CardContent>
          </Card>
        ) : filteredTeams.length > 0 ? (
          viewMode === 'card' ? (
            /* Card View */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredTeams.map((team) => (
                <Card key={team.team_id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-navy mb-2">{team.team_name}</CardTitle>
                        <Badge className={getSegmentBadgeColor(team.segment_focus)}>
                          {formatSegment(team.segment_focus)}
                        </Badge>
                      </div>
                      <Badge
                        className={
                          team.is_active
                            ? 'bg-green text-white'
                            : 'bg-gray-300 text-gray-700'
                        }
                      >
                        {team.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {/* Team Lead */}
                      <div className="flex items-center gap-3">
                        <Avatar name={team.team_lead_name} />
                        <div>
                          <div className="text-sm text-gray-600">Team Lead</div>
                          <div className="font-medium text-navy">{team.team_lead_name}</div>
                        </div>
                      </div>

                      {/* Member Count */}
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Users className="h-4 w-4" />
                        <span>{team.member_count} member{team.member_count !== 1 ? 's' : ''}</span>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 pt-2 border-t border-gray-200">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => {
                            setTeamToEdit(team)
                            setIsTeamModalOpen(true)
                          }}
                        >
                          <Edit className="h-4 w-4 mr-1" />
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => {
                            setSelectedTeam(team)
                          }}
                        >
                          <Users className="h-4 w-4 mr-1" />
                          View Members
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            /* Table View */
            <Card>
              <CardHeader>
                <CardTitle className="text-navy">Teams</CardTitle>
              </CardHeader>
              <CardContent>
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
                                      ) : header.column.getIsSorted() === 'desc' ? (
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
              </CardContent>
            </Card>
          )
        ) : (
          /* Empty State */
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-12">
                <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 mb-4">No teams created yet</p>
                <Button
                  className="bg-yellow text-navy hover:bg-yellow/90"
                  onClick={() => {
                    setTeamToEdit(null)
                    setIsTeamModalOpen(true)
                  }}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create Team
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Team Members Modal */}
      {selectedTeam && (
        <TeamMembersModal
          isOpen={!!selectedTeam}
          onClose={() => setSelectedTeam(null)}
          team={selectedTeam}
        />
      )}

      {/* Team Create/Edit Modal */}
      <TeamModal
        isOpen={isTeamModalOpen}
        onClose={() => {
          setIsTeamModalOpen(false)
          setTeamToEdit(null)
        }}
        team={teamToEdit || undefined}
        onSuccess={() => {
          // Modal will close itself on success
        }}
      />
    </div>
  )
}

