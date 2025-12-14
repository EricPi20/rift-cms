import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  flexRender,
  type ColumnDef,
} from '@tanstack/react-table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { mockApi } from '@/api/mockApi'
import { formatCurrency } from '@/lib/formatters'
import type { PTP, PTPStatus } from '@/types'
import { MoreVertical, FileX, Trash2 } from 'lucide-react'
import { UpdatePTPStatusModal } from './UpdatePTPStatusModal'
import { DeletePTPModal } from './DeletePTPModal'
import { useAuthStore } from '@/store/authStore'

interface PTPListProps {
  faid?: string
  collectorId?: string
}

type FilterTab = 'all' | 'pending' | 'due-today' | 'kept' | 'broken'

/**
 * Format date for display
 */
function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

/**
 * Get status badge color
 */
function getStatusBadgeColor(status: PTPStatus): string {
  const colors: Record<PTPStatus, string> = {
    KEPT: 'bg-green text-white',
    PENDING: 'bg-yellow text-white',
    BROKEN: 'bg-red text-white',
    PARTIAL: 'bg-cyan text-white',
  }
  return colors[status] || 'bg-gray-200 text-gray-700'
}

/**
 * Get break probability color
 */
function getBreakProbabilityColor(probability: number): string {
  if (probability >= 70) return 'text-red'
  if (probability >= 50) return 'text-amber'
  return 'text-gray-600'
}

export function PTPList({ faid, collectorId }: PTPListProps) {
  const currentUser = useAuthStore((state) => state.currentUser)
  const isAnalyst = currentUser?.role === 'ANALYST'
  
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all')
  const [selectedPTP, setSelectedPTP] = useState<PTP | null>(null)
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false)
  const [ptpToDelete, setPtpToDelete] = useState<PTP | null>(null)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)

  // Fetch PTPs based on props and filter
  const { data: ptps, isLoading } = useQuery({
    queryKey: ['ptps', faid, collectorId, activeFilter],
    queryFn: async () => {
      let allPtps: PTP[] = []

      // Fetch based on props
      if (faid) {
        allPtps = await mockApi.ptps.getByAccount(faid)
      } else if (collectorId) {
        allPtps = await mockApi.ptps.getByCollector(collectorId)
      } else {
        // For "all", we need to combine different methods
        // Since there's no getAll, we'll combine getPending and getDueToday
        // and filter for KEPT/BROKEN from those results
        const [pending, dueToday] = await Promise.all([
          mockApi.ptps.getPending(),
          mockApi.ptps.getDueToday(),
        ])
        
        // Combine and deduplicate by ptp_id
        const ptpMap = new Map<string, PTP>()
        ;[...pending, ...dueToday].forEach((ptp) => {
          ptpMap.set(ptp.ptp_id, ptp)
        })
        allPtps = Array.from(ptpMap.values())
      }

      // Apply filter
      if (activeFilter === 'pending') {
        return allPtps.filter((ptp) => ptp.status === 'PENDING')
      } else if (activeFilter === 'due-today') {
        const today = new Date().toISOString().split('T')[0]
        return allPtps.filter(
          (ptp) => ptp.promised_date === today && ptp.status === 'PENDING'
        )
      } else if (activeFilter === 'kept') {
        return allPtps.filter((ptp) => ptp.status === 'KEPT')
      } else if (activeFilter === 'broken') {
        return allPtps.filter((ptp) => ptp.status === 'BROKEN')
      }

      return allPtps
    },
  })

  // Fetch account names for all unique FAIDs
  const uniqueFaids = useMemo(() => {
    if (!ptps) return []
    return Array.from(new Set(ptps.map((ptp) => ptp.faid)))
  }, [ptps])

  const { data: accountNames } = useQuery({
    queryKey: ['accountNames', uniqueFaids],
    queryFn: async () => {
      const names: Record<string, string> = {}
      await Promise.all(
        uniqueFaids.map(async (faid) => {
          const account = await mockApi.accounts.getById(faid)
          names[faid] = account?.accountName || faid
        })
      )
      return names
    },
    enabled: uniqueFaids.length > 0,
  })

  // Define columns
  const columns = useMemo<ColumnDef<PTP>[]>(
    () => [
      {
        accessorKey: 'ptp_id',
        header: 'PTP ID',
        cell: ({ row }) => (
          <span className="font-semibold text-navy">#{row.original.ptp_id}</span>
        ),
        size: 100,
      },
      {
        accessorKey: 'faid',
        header: 'Account Name',
        cell: ({ row }) => {
          const accountName = accountNames?.[row.original.faid] || row.original.faid
          return (
            <div className="flex flex-col">
              <span className="font-medium text-gray-900">{accountName}</span>
              <span className="text-sm text-gray-500">FAID: {row.original.faid}</span>
            </div>
          )
        },
        size: 200,
      },
      {
        accessorKey: 'promised_amount',
        header: 'Promised Amount',
        cell: ({ row }) => (
          <span className="font-semibold text-navy">
            {formatCurrency(row.original.promised_amount)}
          </span>
        ),
        size: 150,
      },
      {
        accessorKey: 'promised_date',
        header: 'Promised Date',
        cell: ({ row }) => (
          <span className="text-sm text-gray-700">
            {formatDate(row.original.promised_date)}
          </span>
        ),
        size: 130,
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const status = row.original.status
          return (
            <Badge className={getStatusBadgeColor(status)}>
              {status}
            </Badge>
          )
        },
        size: 120,
      },
      {
        accessorKey: 'break_probability',
        header: 'Break Probability',
        cell: ({ row }) => {
          const ptp = row.original
          if (ptp.status !== 'PENDING') {
            return <span className="text-sm text-gray-400">—</span>
          }
          return (
            <span
              className={`text-sm font-medium ${getBreakProbabilityColor(
                ptp.break_probability
              )}`}
            >
              {ptp.break_probability}%
            </span>
          )
        },
        size: 130,
      },
      {
        accessorKey: 'actual_amount',
        header: 'Actual Amount',
        cell: ({ row }) => {
          const actualAmount = row.original.actual_amount
          if (!actualAmount) {
            return <span className="text-sm text-gray-400">—</span>
          }
          return (
            <span className="font-semibold text-green">
              {formatCurrency(actualAmount)}
            </span>
          )
        },
        size: 150,
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => {
          return (
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={(e) => {
                  e.stopPropagation()
                  setSelectedPTP(row.original)
                  setIsUpdateModalOpen(true)
                }}
                title="Update Status"
              >
                <MoreVertical className="h-4 w-4" />
              </Button>
              {isAnalyst && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                  onClick={(e) => {
                    e.stopPropagation()
                    setPtpToDelete(row.original)
                    setIsDeleteModalOpen(true)
                  }}
                  title="Delete PTP"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          )
        },
        size: isAnalyst ? 120 : 80,
      },
    ],
    [accountNames, isAnalyst]
  )

  // Create table instance
  const table = useReactTable({
    data: ptps || [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Promises to Pay</CardTitle>
      </CardHeader>
      <CardContent>
        {/* Filter Tabs */}
        <div className="mb-6">
          <Tabs value={activeFilter} onValueChange={(v) => setActiveFilter(v as FilterTab)}>
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="pending">Pending</TabsTrigger>
              <TabsTrigger value="due-today">Due Today</TabsTrigger>
              <TabsTrigger value="kept">Kept</TabsTrigger>
              <TabsTrigger value="broken">Broken</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Table */}
        {isLoading ? (
          <div className="text-center py-12 text-gray-500">
            <p>Loading PTPs...</p>
          </div>
        ) : !ptps || ptps.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <FileX className="h-12 w-12 mx-auto mb-3 text-gray-400" />
            <p className="text-lg font-medium text-gray-700 mb-1">No PTPs found</p>
            <p className="text-sm text-gray-500">
              {activeFilter !== 'all'
                ? `No ${activeFilter.replace('-', ' ')} PTPs match your criteria.`
                : 'There are no promises to pay to display.'}
            </p>
          </div>
        ) : (
          <div className="rounded-md border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <th
                        key={header.id}
                        className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider"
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
                {table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-gray-50 transition-colors cursor-pointer"
                    onClick={() => {
                      setSelectedPTP(row.original)
                      setIsUpdateModalOpen(true)
                    }}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className="px-4 py-3 text-sm"
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>

      {/* Update PTP Status Modal */}
      {selectedPTP && (
        <UpdatePTPStatusModal
          isOpen={isUpdateModalOpen}
          onClose={() => {
            setIsUpdateModalOpen(false)
            setSelectedPTP(null)
          }}
          ptp={selectedPTP}
        />
      )}

      {/* Delete PTP Modal */}
      {ptpToDelete && (
        <DeletePTPModal
          isOpen={isDeleteModalOpen}
          onClose={() => {
            setIsDeleteModalOpen(false)
            setPtpToDelete(null)
          }}
          ptp={ptpToDelete}
        />
      )}
    </Card>
  )
}

