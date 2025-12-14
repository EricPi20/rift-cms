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
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { AccountHistoryModal } from '@/components/accounts/AccountHistoryModal'
import { mockApi } from '@/api/mockApi'
import { useAuthStore } from '@/store/authStore'
import { formatCurrency } from '@/lib/formatters'
import type { Account, AccountFilters, Segment, Product } from '@/types'
import { 
  ChevronLeft, 
  ChevronRight, 
  ChevronUp, 
  ChevronDown,
  MoreVertical,
  Search,
  X,
  ArrowUpDown,
  Star,
  Info,
  XCircle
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
 * Format product for display
 */
function formatProduct(product: Product): string {
  return product.charAt(0) + product.slice(1).toLowerCase()
}

export default function WorklistPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const currentUser = useAuthStore((state) => state.currentUser)
  const canCreatePTPOrArrangement = currentUser?.role === 'ANALYST'
  
  // Early return if user is not authenticated (shouldn't happen due to ProtectedRoute, but defensive)
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <p className="text-gray-600">Please log in to view your worklist</p>
          </div>
        </div>
      </div>
    )
  }
  
  // Get analyst ID, team ID, and corporation ID from URL params
  const analystIdFromUrl = searchParams.get('analyst')
  const analystId = analystIdFromUrl ? parseInt(analystIdFromUrl, 10) : undefined
  const teamIdFromUrl = searchParams.get('team')
  const teamId = teamIdFromUrl ? parseInt(teamIdFromUrl, 10) : undefined
  const corporationIdFromUrl = searchParams.get('corporation')
  const corporationId = corporationIdFromUrl ? parseInt(corporationIdFromUrl, 10) : undefined
  
  // For ANALYST users, if no analyst ID is specified in URL, default to their own ID
  const defaultAssignedAnalystId = 
    analystId !== undefined 
      ? analystId 
      : (currentUser?.role === 'ANALYST' ? currentUser.id : undefined)
  
  const [filters, setFilters] = useState<AccountFilters>({
    page: 1,
    pageSize: 20,
    sortBy: 'priorityScore',
    sortOrder: 'desc',
    assignedAnalystId: defaultAssignedAnalystId,
    teamId: teamId,
    corporationId: corporationId,
  })
  const [search, setSearch] = useState('')
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'priorityScore', desc: true }
  ])
  const [openActionMenu, setOpenActionMenu] = useState<string | null>(null)
  const [selectedFaid, setSelectedFaid] = useState<string | null>(null)
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false)
  const [selectedFaids, setSelectedFaids] = useState<Set<string>>(new Set())
  const [isRequestUpdateModalOpen, setIsRequestUpdateModalOpen] = useState(false)
  const [requestUpdateMessage, setRequestUpdateMessage] = useState('')
  
  const queryClient = useQueryClient()
  const isLead = currentUser?.role === 'LEAD'

  // Update filters when search changes (debounced)
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setFilters(prev => ({ ...prev, search, page: 1 }))
    }, 300)
    return () => clearTimeout(timeoutId)
  }, [search])

  // Update filters when analyst ID, team ID, or corporation ID from URL changes
  useEffect(() => {
    setFilters(prev => {
      // For ANALYST users, if no analyst ID is specified in URL, default to their own ID
      const effectiveAnalystId = 
        analystId !== undefined 
          ? analystId 
          : (currentUser?.role === 'ANALYST' ? currentUser.id : undefined)
      
      // Only update if values have actually changed to avoid unnecessary re-renders
      if (
        prev.assignedAnalystId !== effectiveAnalystId ||
        prev.teamId !== teamId ||
        prev.corporationId !== corporationId
      ) {
        return {
          ...prev,
          assignedAnalystId: effectiveAnalystId,
          teamId: teamId,
          corporationId: corporationId,
          page: 1
        }
      }
      return prev
    })
  }, [analystId, teamId, corporationId, currentUser])

  // Fetch accounts
  const { data, isLoading, error } = useQuery({
    queryKey: ['worklist', filters, currentUser?.id],
    queryFn: async () => {
      if (!currentUser) throw new Error('User not authenticated')
      console.log('WorklistPage: Fetching accounts with filters:', {
        currentUser: { id: currentUser.id, role: currentUser.role },
        filters
      })
      const result = await mockApi.accounts.getAll(currentUser, filters)
      console.log('WorklistPage: Received accounts:', {
        total: result.total,
        itemsCount: result.items.length,
        page: result.page,
        totalPages: result.totalPages
      })
      return result
    },
    enabled: !!currentUser,
  })


  // Prioritize accounts mutation (for LEAD)
  const prioritizeAccountsMutation = useMutation({
    mutationFn: async (faids: string[]) => {
      if (!currentUser?.id) throw new Error('User not authenticated')
      
      // Get accounts and their assigned analysts
      const accountsToPrioritize = data?.items.filter(acc => faids.includes(acc.faid)) || []
      
      // Group by analyst to create requests
      const requestsByAnalyst = new Map<number, string[]>()
      for (const acc of accountsToPrioritize) {
        if (acc.assignedAnalystId) {
          const existing = requestsByAnalyst.get(acc.assignedAnalystId) || []
          existing.push(acc.faid)
          requestsByAnalyst.set(acc.assignedAnalystId, existing)
        }
      }

      // Create a request for each analyst
      const createdRequests = []
      for (const [analystId, faidsForAnalyst] of requestsByAnalyst.entries()) {
        const account = accountsToPrioritize.find(acc => acc.assignedAnalystId === analystId)
        const request = await mockApi.requests.create({
          type: 'PRIORITIZE_ACCOUNT',
          status: 'PENDING',
          requestedById: currentUser.id,
          assignedToId: analystId,
          accountId: account?.id,
          subject: `Prioritize Account${faidsForAnalyst.length === 1 ? '' : 's'}: ${faidsForAnalyst.join(', ')}`,
          description: `Please prioritize and focus on the following account(s): ${faidsForAnalyst.join(', ')}`,
          priority: 'HIGH',
        })
        createdRequests.push(request)
      }

      // Also boost priority score
      await mockApi.accounts.prioritizeAccounts(faids, currentUser.id)

      return { success: true, requests: createdRequests }
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['requests'] })
      queryClient.invalidateQueries({ queryKey: ['worklist'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      alert(`Successfully created ${data.requests.length} prioritize task(s) for collection analysts`)
      setSelectedFaids(new Set())
    },
    onError: (error: Error) => {
      alert(error.message || 'Failed to prioritize accounts. Please try again.')
    },
  })

  // Request updates mutation (for LEAD)
  const requestUpdatesMutation = useMutation({
    mutationFn: async ({ faids, message }: { faids: string[]; message?: string }) => {
      if (!currentUser?.id) throw new Error('User not authenticated')
      
      // Get accounts and their assigned analysts
      const accountsToRequest = data?.items.filter(acc => faids.includes(acc.faid)) || []
      
      // Group by analyst to create requests
      const requestsByAnalyst = new Map<number, string[]>()
      for (const acc of accountsToRequest) {
        if (acc.assignedAnalystId) {
          const existing = requestsByAnalyst.get(acc.assignedAnalystId) || []
          existing.push(acc.faid)
          requestsByAnalyst.set(acc.assignedAnalystId, existing)
        }
      }

      // Create a request for each analyst
      const createdRequests = []
      for (const [analystId, faidsForAnalyst] of requestsByAnalyst.entries()) {
        const account = accountsToRequest.find(acc => acc.assignedAnalystId === analystId)
        const request = await mockApi.requests.create({
          type: 'REQUEST_INFO',
          status: 'PENDING',
          requestedById: currentUser.id,
          assignedToId: analystId,
          accountId: account?.id,
          subject: `Update Request for ${faidsForAnalyst.length === 1 ? `FAID ${faidsForAnalyst[0]}` : `${faidsForAnalyst.length} FAIDs`}`,
          description: message || `Please provide an update on the following account(s): ${faidsForAnalyst.join(', ')}`,
          priority: 'MEDIUM',
        })
        createdRequests.push(request)
      }

      return { success: true, requests: createdRequests }
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['requests'] })
      alert(`Successfully created ${data.requests.length} update request(s) for collection analysts`)
      setIsRequestUpdateModalOpen(false)
      setRequestUpdateMessage('')
      setSelectedFaids(new Set())
    },
    onError: (error: Error) => {
      alert(error.message || 'Failed to request updates. Please try again.')
    },
  })

  // Define columns
  const columns = useMemo<ColumnDef<Account>[]>(() => [
    {
      id: 'select',
      header: () => {
        const itemsLength = data?.items.length || 0
        const allSelected = itemsLength > 0 && selectedFaids.size === itemsLength
        const someSelected = selectedFaids.size > 0 && selectedFaids.size < itemsLength
        return (
          <input
            type="checkbox"
            checked={allSelected}
            ref={(el) => {
              if (el) el.indeterminate = someSelected
            }}
            onChange={(e) => {
              if (e.target.checked) {
                const allFaids = new Set(data?.items.map(acc => acc.faid) || [])
                setSelectedFaids(allFaids)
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
        const account = row.original
        return (
          <input
            type="checkbox"
            checked={selectedFaids.has(account.faid)}
            onChange={(e) => {
              e.stopPropagation()
              const newSelected = new Set(selectedFaids)
              if (e.target.checked) {
                newSelected.add(account.faid)
              } else {
                newSelected.delete(account.faid)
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
      id: 'rank',
      header: 'Rank',
      cell: ({ row, table }) => {
        const pageIndex = table.getState().pagination.pageIndex
        const pageSize = table.getState().pagination.pageSize
        return (pageIndex * pageSize) + row.index + 1
      },
      size: 60,
    },
    {
      id: 'corporation',
      header: ({ column }) => {
        return (
          <button
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="flex items-center gap-2 hover:text-navy"
          >
            Company
            <ArrowUpDown className="h-4 w-4" />
          </button>
        )
      },
      accessorFn: (row) => row.corporation?.name || 'N/A',
      sortingFn: (rowA, rowB) => {
        const a = rowA.original.corporation?.name || 'N/A'
        const b = rowB.original.corporation?.name || 'N/A'
        return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
      },
      cell: ({ row }) => {
        const corporation = row.original.corporation
        return (
          <span className="text-sm text-gray-700 font-medium">
            {corporation?.name || 'N/A'}
          </span>
        )
      },
      size: 200,
    },
    {
      id: 'account',
      header: ({ column }) => {
        return (
          <button
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="flex items-center gap-2 hover:text-navy"
          >
            Account
            <ArrowUpDown className="h-4 w-4" />
          </button>
        )
      },
      accessorFn: (row) => row.faid,
      sortingFn: (rowA, rowB) => {
        const a = rowA.original.faid
        const b = rowB.original.faid
        return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
      },
      cell: ({ row }) => {
        const account = row.original
        return (
          <button
            onClick={(e) => {
              e.stopPropagation()
              setSelectedFaid(account.faid)
              setIsHistoryModalOpen(true)
            }}
            className="font-semibold text-cyan hover:text-cyan/80 hover:underline cursor-pointer"
          >
            {account.faid}
          </button>
        )
      },
      size: 120,
    },
    {
      id: 'overdueAmount',
      header: ({ column }) => {
        return (
          <button
            onClick={() => column.toggleSorting(false)}
            className="flex items-center gap-2 hover:text-navy"
          >
            Past Due Amount
            <ArrowUpDown className="h-4 w-4" />
          </button>
        )
      },
      accessorFn: (row) => row.overdueAmount,
      sortingFn: (rowA, rowB) => {
        return rowB.original.overdueAmount - rowA.original.overdueAmount
      },
      cell: ({ row }) => {
        return (
          <span className="font-semibold text-navy">
            {formatCurrency(row.original.overdueAmount)}
          </span>
        )
      },
      size: 150,
    },
    {
      id: 'segment',
      header: 'Segment',
      cell: ({ row }) => {
        const segment = row.original.corporation?.segment
        if (!segment) return <span className="text-sm text-gray-400">N/A</span>
        
        // Text background colors for segments
        const segmentTextBg: Record<Segment, string> = {
          KEY_ACCOUNTS: 'bg-yellow-100',
          EMERGING_VERTICALS: 'bg-orange-100',
          GOVERNMENT: 'bg-red-100',
          OMNI: 'bg-red-100',
        }
        
        return (
          <Badge variant="outline" className="bg-transparent border border-gray-300">
            <span className={`${segmentTextBg[segment] || 'bg-gray-100'} text-black px-1 rounded`}>
              {formatSegment(segment)}
            </span>
          </Badge>
        )
      },
      size: 140,
    },
    {
      id: 'product',
      header: ({ column }) => {
        return (
          <button
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="flex items-center gap-2 hover:text-navy"
          >
            Product
            <ArrowUpDown className="h-4 w-4" />
          </button>
        )
      },
      accessorFn: (row) => row.accountType,
      sortingFn: (rowA, rowB) => {
        const a = formatProduct(rowA.original.accountType)
        const b = formatProduct(rowB.original.accountType)
        return a.localeCompare(b)
      },
      cell: ({ row }) => {
        const accountType = row.original.accountType
        // Product badges have no color - just gray
        return (
          <Badge className="bg-gray-100 border border-gray-300">
            <span className="text-gray-700">
              {formatProduct(accountType)}
            </span>
          </Badge>
        )
      },
      size: 120,
    },
    {
      id: 'dpd',
      header: ({ column }) => {
        return (
          <button
            onClick={() => column.toggleSorting(false)}
            className="flex items-center gap-2 hover:text-navy"
          >
            DPD
            <ArrowUpDown className="h-4 w-4" />
          </button>
        )
      },
      accessorFn: (row) => row.daysPastDue,
      sortingFn: (rowA, rowB) => {
        return rowB.original.daysPastDue - rowA.original.daysPastDue
      },
      cell: ({ row }) => {
        const dpd = row.original.daysPastDue
        // DPD text is always black
        return (
          <span className="font-medium text-black">
            {dpd} days
          </span>
        )
      },
      size: 100,
    },
    {
      id: 'risk',
      header: ({ column }) => {
        return (
          <button
            onClick={() => column.toggleSorting(false)}
            className="flex items-center gap-2 hover:text-navy"
          >
            Risk
            <ArrowUpDown className="h-4 w-4" />
          </button>
        )
      },
      accessorFn: (row) => {
        const order = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 }
        return order[row.riskTier] || 0
      },
      sortingFn: (rowA, rowB) => {
        const order = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 }
        return (order[rowB.original.riskTier] || 0) - (order[rowA.original.riskTier] || 0)
      },
      cell: ({ row }) => {
        const riskTier = row.original.riskTier
        const loar = row.original.loarCategory
        
        // If risk is CRITICAL and LOAR is LOAR_2_YEAR, use light red background
        if (riskTier === 'CRITICAL' && loar === 'LOAR_2_YEAR') {
          return (
            <span className="inline-flex items-center rounded-full border border-red-300 px-2.5 py-0.5 text-xs font-semibold text-black" style={{ backgroundColor: '#FEE2E2' }}>
              {riskTier}
            </span>
          )
        }
        
        // CRITICAL gets light red background, HIGH gets lighter orange, others get yellow
        if (riskTier === 'CRITICAL') {
          return (
            <span className="inline-flex items-center rounded-full border border-red-300 bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-black">
              {riskTier}
            </span>
          )
        }
        
        if (riskTier === 'HIGH') {
          return (
            <span className="inline-flex items-center rounded-full border border-orange-300 bg-orange-200 px-2.5 py-0.5 text-xs font-semibold text-black">
              {riskTier}
            </span>
          )
        }
        
        return (
          <span className="inline-flex items-center rounded-full border border-yellow-300 bg-yellow-100 px-2.5 py-0.5 text-xs font-semibold text-black">
            {riskTier}
          </span>
        )
      },
      size: 100,
    },
    {
      id: 'loar',
      header: ({ column }) => {
        return (
          <button
            onClick={() => column.toggleSorting(false)}
            className="flex items-center gap-2 hover:text-navy"
          >
            LOAR
            <ArrowUpDown className="h-4 w-4" />
          </button>
        )
      },
      accessorFn: (row) => {
        const order = { LOAR_2_YEAR: 3, LOAR_1_YEAR: 2, CURRENT: 1 }
        return order[row.loarCategory] || 0
      },
      sortingFn: (rowA, rowB) => {
        const order = { LOAR_2_YEAR: 3, LOAR_1_YEAR: 2, CURRENT: 1 }
        return (order[rowB.original.loarCategory] || 0) - (order[rowA.original.loarCategory] || 0)
      },
      cell: ({ row }) => {
        const loar = row.original.loarCategory
        const riskTier = row.original.riskTier
        
        if (loar === 'CURRENT') {
          return <span className="text-sm text-gray-400">—</span>
        }
        
        // If risk is CRITICAL and LOAR is LOAR_2_YEAR, use light red background
        if (loar === 'LOAR_2_YEAR' && riskTier === 'CRITICAL') {
          return (
            <span className="inline-flex items-center rounded-full border border-red-300 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-black" style={{ backgroundColor: '#FEE2E2' }}>
              LOAR 2-Year
            </span>
          )
        }
        
        // LOAR 2-Year (non-CRITICAL) gets gray background
        if (loar === 'LOAR_2_YEAR') {
          return (
            <span className="inline-flex items-center rounded-full border border-gray-300 bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-black">
              LOAR 2-Year
            </span>
          )
        }
        
        return (
          <span className="inline-flex items-center rounded-full border border-orange-300 bg-orange-200 px-2.5 py-0.5 text-xs font-semibold text-black">
            LOAR 1-Year
          </span>
        )
      },
      size: 120,
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => {
        const account = row.original
        const isOpen = openActionMenu === account.faid

        return (
          <div className="relative">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={(e) => {
                e.stopPropagation()
                e.preventDefault()
                console.log('Actions button clicked for:', account.faid, 'Current open:', openActionMenu)
                setOpenActionMenu(isOpen ? null : account.faid)
              }}
            >
              <MoreVertical className="h-4 w-4" />
            </Button>

            {isOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={(e) => {
                    e.stopPropagation()
                    setOpenActionMenu(null)
                  }}
                />
                <div className="absolute right-0 top-full mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-xl z-[100]">
                  <button
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 first:rounded-t-lg flex items-center gap-2"
                    onClick={(e) => {
                      e.stopPropagation()
                      navigate(`/accounts/${account.faid}`)
                      setOpenActionMenu(null)
                    }}
                  >
                    View Details
                  </button>
                  <button
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-2"
                    onClick={(e) => {
                      e.stopPropagation()
                      navigate(`/accounts/${account.faid}?tab=activities`)
                      setOpenActionMenu(null)
                    }}
                  >
                    Add Activity
                  </button>
                  {canCreatePTPOrArrangement && (
                    <button
                      className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-2"
                      onClick={(e) => {
                        e.stopPropagation()
                        navigate(`/accounts/${account.faid}?tab=ptps`)
                        setOpenActionMenu(null)
                      }}
                    >
                      Create PTP
                    </button>
                  )}
                  <button
                    className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-2 ${canCreatePTPOrArrangement ? '' : 'last:rounded-b-lg'}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      navigate(`/accounts/${account.faid}?tab=history`)
                      setOpenActionMenu(null)
                    }}
                  >
                    View History
                  </button>
                </div>
              </>
            )}
          </div>
        )
      },
      size: 60,
    },
  ], [openActionMenu, navigate, selectedFaids, data])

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
  const handleFilterChange = (key: keyof AccountFilters, value: string | undefined) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined,
      page: 1, // Reset to first page on filter change
    }))
  }

  // Handle pagination
  const handlePageChange = (newPage: number) => {
    setFilters(prev => ({ ...prev, page: newPage }))
    table.setPageIndex(newPage - 1)
  }

  // Handle row click
  const handleRowClick = (account: Account) => {
    navigate(`/accounts/${account.faid}`)
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-navy mb-2">Worklist</h1>
          <p className="text-gray-600">Manage and prioritize your assigned accounts</p>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              {/* Search */}
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search by FAID, account name, or account number..."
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
                        setFilters(prev => ({ ...prev, search: undefined, page: 1 }))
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
                  onChange={(e) => handleFilterChange('segment', e.target.value || undefined)}
                  className="w-full h-10 px-3 rounded-md border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan focus:border-transparent"
                >
                  <option value="">All Segments</option>
                  <option value="KEY_ACCOUNTS">Key Accounts</option>
                  <option value="EMERGING_VERTICALS">Emerging Verticals</option>
                  <option value="GOVERNMENT">Government</option>
                  <option value="OMNI">Omni</option>
                </select>
              </div>

              {/* Risk Tier Filter */}
              <div className="w-full md:w-48">
                <select
                  value={filters.riskTier || ''}
                  onChange={(e) => handleFilterChange('riskTier', e.target.value || undefined)}
                  className="w-full h-10 px-3 rounded-md border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan focus:border-transparent"
                >
                  <option value="">All Risk Tiers</option>
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="CRITICAL">Critical</option>
                </select>
              </div>

              {/* LOAR Status Filter */}
              <div className="w-full md:w-48">
                <select
                  value={filters.loarCategory || ''}
                  onChange={(e) => handleFilterChange('loarCategory', e.target.value || undefined)}
                  className="w-full h-10 px-3 rounded-md border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan focus:border-transparent"
                >
                  <option value="">All LOAR Status</option>
                  <option value="CURRENT">Current</option>
                  <option value="LOAR_1_YEAR">LOAR 1-Year</option>
                  <option value="LOAR_2_YEAR">LOAR 2-Year</option>
                </select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-navy">Accounts</CardTitle>
              {selectedFaids.size > 0 && (
                <div className="flex items-center gap-3">
                  <span className="text-sm text-gray-600">
                    {selectedFaids.size} {selectedFaids.size === 1 ? 'FAID' : 'FAIDs'} selected
                  </span>
                  {isLead && (
                    <>
                      <Button
                        onClick={() => {
                          const faidsArray = Array.from(selectedFaids)
                          if (faidsArray.length > 0) {
                            prioritizeAccountsMutation.mutate(faidsArray)
                          }
                        }}
                        variant="default"
                        className="bg-yellow hover:bg-yellow/90 text-navy"
                        disabled={selectedFaids.size === 0 || prioritizeAccountsMutation.isPending}
                      >
                        <Star className="h-4 w-4 mr-2" />
                        Prioritize Accounts {selectedFaids.size > 0 && `(${selectedFaids.size})`}
                      </Button>
                      <Button
                        onClick={() => setIsRequestUpdateModalOpen(true)}
                        variant="default"
                        className="bg-cyan hover:bg-cyan/90 text-white"
                        disabled={selectedFaids.size === 0}
                      >
                        <Info className="h-4 w-4 mr-2" />
                        Request Updates {selectedFaids.size > 0 && `(${selectedFaids.size})`}
                      </Button>
                    </>
                  )}
                  <Button
                    onClick={() => setSelectedFaids(new Set())}
                    variant="ghost"
                    size="sm"
                    className="text-gray-600 hover:text-gray-900"
                  >
                    Clear Selection
                  </Button>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {error ? (
              <div className="text-center py-12">
                <p className="text-red-600">Error loading accounts: {error instanceof Error ? error.message : 'Unknown error'}</p>
              </div>
            ) : isLoading ? (
              <div className="text-center py-12">
                <p className="text-gray-600">Loading accounts...</p>
              </div>
            ) : data && data.items && data.items.length > 0 ? (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      {table.getHeaderGroups().map((headerGroup) => (
                        <tr key={headerGroup.id} className="border-b border-gray-200">
                          {headerGroup.headers.map((header) => (
                            <th
                              key={header.id}
                              className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-50"
                              style={{ width: header.getSize() }}
                            >
                              {header.isPlaceholder ? null : (
                                <div
                                  className={`flex items-center gap-2 ${
                                    header.column.getCanSort() ? 'cursor-pointer select-none' : ''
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
                          onClick={() => handleRowClick(row.original)}
                          className="hover:bg-cyan/5 cursor-pointer transition-colors"
                        >
                          {row.getVisibleCells().map((cell) => (
                            <td
                              key={cell.id}
                              className="px-4 py-4 whitespace-nowrap text-sm"
                              style={cell.column.id === 'actions' ? { position: 'relative', overflow: 'visible' } : undefined}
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
                    Showing {((filters.page || 1) - 1) * (filters.pageSize || 20) + 1} to{' '}
                    {Math.min((filters.page || 1) * (filters.pageSize || 20), data.total)} of{' '}
                    {data.total} accounts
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
              <div className="text-center py-12 text-gray-500">
                <p className="text-gray-600 mb-2">No accounts found</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Account History Modal */}
        {selectedFaid && (
          <AccountHistoryModal
            isOpen={isHistoryModalOpen}
            onClose={() => {
              setIsHistoryModalOpen(false)
              setSelectedFaid(null)
            }}
            faid={selectedFaid}
          />
        )}

        {/* Request Update Modal */}
        {isRequestUpdateModalOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="relative bg-white rounded-lg shadow-lg w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200 sticky top-0 bg-white z-10">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-cyan/10 rounded-full">
                    <Info className="h-5 w-5 text-cyan" />
                  </div>
                  <h2 className="text-2xl font-semibold text-navy">Request Updates from Analysts</h2>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsRequestUpdateModalOpen(false)}
                  className="h-8 w-8"
                  disabled={requestUpdatesMutation.isPending}
                >
                  <XCircle className="h-4 w-4" />
                </Button>
              </div>

              {/* Content */}
              <div className="p-6 space-y-6">
                <div>
                  <p className="text-sm text-gray-600 mb-4">
                    You are requesting updates for the following {selectedFaids.size} account(s):
                  </p>
                  <div className="bg-gray-50 rounded-lg p-4 mb-4">
                    <ul className="list-disc list-inside space-y-1">
                      {Array.from(selectedFaids).map((faid) => {
                        const acc = data?.items.find(a => a.faid === faid)
                        return (
                          <li key={faid} className="text-sm text-gray-700">
                            <span className="font-semibold">{faid}</span>
                            {acc && (
                              <> - {acc.accountName} {acc.assignedAnalystId && `(Assigned to Analyst)`}</>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Message (Optional)
                  </label>
                  <textarea
                    id="updateMessage"
                    rows={4}
                    value={requestUpdateMessage}
                    onChange={(e) => setRequestUpdateMessage(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan focus:border-transparent"
                    placeholder="Add any specific information you need from the analysts..."
                  />
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setIsRequestUpdateModalOpen(false)
                      setRequestUpdateMessage('')
                    }}
                    disabled={requestUpdatesMutation.isPending}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={() => {
                      const faidsArray = Array.from(selectedFaids)
                      requestUpdatesMutation.mutate({ faids: faidsArray, message: requestUpdateMessage || undefined })
                    }}
                    className="bg-cyan hover:bg-cyan/90 text-white"
                    disabled={requestUpdatesMutation.isPending || selectedFaids.size === 0}
                  >
                    {requestUpdatesMutation.isPending ? 'Sending...' : 'Send Request'}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

