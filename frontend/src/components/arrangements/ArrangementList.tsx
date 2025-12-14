import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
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
import { mockApi } from '@/api/mockApi'
import { useAuthStore } from '@/store/authStore'
import { formatCurrency } from '@/lib/formatters'
import type { PaymentArrangement, ArrangementStatus, ArrangementType } from '@/types'
import { MoreVertical, FileX, Eye, Send, X, Plus } from 'lucide-react'
import { CreateArrangementModal } from './CreateArrangementModal'

interface ArrangementListProps {
  faid?: string
  status?: ArrangementStatus
  accountName?: string
}

/**
 * Get status badge styling
 */
function getStatusBadgeStyle(status: ArrangementStatus): string {
  const styles: Record<ArrangementStatus, string> = {
    DRAFT: 'bg-gray-200 text-gray-700',
    PENDING_ENDORSEMENT: 'bg-amber text-white',
    PENDING_APPROVAL: 'bg-yellow text-white',
    ACTIVE: 'bg-green text-white',
    COMPLETED: 'bg-cyan text-white',
    DEFAULTED: 'bg-red text-white',
    CANCELLED: 'bg-gray-200 text-gray-700 line-through',
  }
  return styles[status] || 'bg-gray-200 text-gray-700'
}

/**
 * Get arrangement type badge styling
 */
function getTypeBadgeStyle(type: ArrangementType): string {
  const styles: Record<ArrangementType, string> = {
    DISCOUNT: 'bg-green/10 text-green border-green/20',
    INSTALLMENT: 'bg-cyan/10 text-cyan border-cyan/20',
    RESTRUCTURE: 'bg-navy/10 text-navy border-navy/20',
    SETTLEMENT: 'bg-amber/10 text-amber border-amber/20',
  }
  return styles[type] || 'bg-gray-100 text-gray-700'
}

export function ArrangementList({ faid, status, accountName }: ArrangementListProps) {
  const queryClient = useQueryClient()
  const currentUser = useAuthStore((state) => state.currentUser)
  const canCreatePTPOrArrangement = currentUser?.role === 'ANALYST'
  const [openActionMenu, setOpenActionMenu] = useState<string | null>(null)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)

  // Fetch account name if not provided
  const { data: account } = useQuery({
    queryKey: ['account', faid],
    queryFn: async () => {
      if (!faid) return null
      return await mockApi.accounts.getById(faid)
    },
    enabled: !!faid && !accountName,
  })

  const displayAccountName = accountName || account?.accountName || faid || 'Account'

  // Fetch arrangements with filters
  const { data: arrangements, isLoading } = useQuery({
    queryKey: ['arrangements', faid, status],
    queryFn: async () => {
      return await mockApi.arrangements.getAll({ faid, status })
    },
  })

  // Fetch account names for all unique FAIDs (including those in faids array)
  const uniqueFaids = useMemo(() => {
    if (!arrangements) return []
    const faidsSet = new Set<string>()
    arrangements.forEach((arr) => {
      // Add primary FAID
      faidsSet.add(arr.faid)
      // Add FAIDs from the faids array if present
      if (arr.faids && arr.faids.length > 0) {
        arr.faids.forEach((faid) => faidsSet.add(faid))
      }
    })
    return Array.from(faidsSet)
  }, [arrangements])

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

  // Fetch installments for all arrangements to calculate progress
  const { data: installmentsMap } = useQuery({
    queryKey: ['arrangementInstallments', arrangements?.map((a) => a.arrangement_id)],
    queryFn: async () => {
      if (!arrangements) return {}
      const map: Record<string, { paid: number; total: number }> = {}
      await Promise.all(
        arrangements.map(async (arr) => {
          const installments = await mockApi.arrangements.getInstallments(arr.arrangement_id)
          const paid = installments.filter((inst) => inst.status === 'PAID').length
          map[arr.arrangement_id] = {
            paid,
            total: installments.length || arr.num_installments,
          }
        })
      )
      return map
    },
    enabled: !!arrangements && arrangements.length > 0,
  })

  // Submit for approval mutation
  const submitMutation = useMutation({
    mutationFn: (arrangementId: string) => mockApi.arrangements.submit(arrangementId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['arrangements'] })
      setOpenActionMenu(null)
    },
  })

  // Cancel arrangement mutation
  const cancelMutation = useMutation({
    mutationFn: (arrangementId: string) => mockApi.arrangements.cancel(arrangementId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['arrangements'] })
      setOpenActionMenu(null)
    },
  })

  // Define columns
  const columns = useMemo<ColumnDef<PaymentArrangement>[]>(
    () => [
      {
        accessorKey: 'arrangement_id',
        header: 'Arrangement ID',
        cell: ({ row }) => (
          <span className="font-semibold text-navy">#{row.original.arrangement_id}</span>
        ),
        size: 150,
      },
      {
        accessorKey: 'faid',
        header: 'Account Name',
        cell: ({ row }) => {
          const arrangement = row.original
          // Get list of FAIDs (use faids array if available, otherwise fallback to single faid)
          const faidsList = arrangement.faids && arrangement.faids.length > 0 
            ? arrangement.faids 
            : [arrangement.faid]
          
          if (faidsList.length === 1) {
            // Single FAID - show as before
            const accountName = accountNames?.[arrangement.faid] || arrangement.faid
            return (
              <div className="flex flex-col">
                <span className="font-medium text-gray-900">{accountName}</span>
                <span className="text-sm text-gray-500">FAID: {arrangement.faid}</span>
              </div>
            )
          } else {
            // Multiple FAIDs - show count and list
            return (
              <div className="flex flex-col">
                <span className="font-medium text-gray-900">
                  {faidsList.length} Account{faidsList.length > 1 ? 's' : ''}
                </span>
                <div className="text-xs text-gray-500 mt-1 space-y-0.5">
                  {faidsList.slice(0, 2).map((faid) => (
                    <div key={faid} className="font-mono">
                      {accountNames?.[faid] || faid}
                    </div>
                  ))}
                  {faidsList.length > 2 && (
                    <div className="text-gray-400 italic">
                      +{faidsList.length - 2} more
                    </div>
                  )}
                </div>
              </div>
            )
          }
        },
        size: 200,
      },
      {
        accessorKey: 'arrangement_type',
        header: 'Type',
        cell: ({ row }) => {
          const type = row.original.arrangement_type
          return (
            <Badge variant="outline" className={getTypeBadgeStyle(type)}>
              {type}
            </Badge>
          )
        },
        size: 130,
      },
      {
        accessorKey: 'total_amount',
        header: 'Total Amount',
        cell: ({ row }) => {
          const arrangement = row.original
          return (
            <div className="flex flex-col">
              <span className="font-semibold text-navy">
                {formatCurrency(arrangement.total_amount)}
              </span>
              {arrangement.discount_amount && arrangement.discount_amount > 0 && (
                <span className="text-xs text-green font-medium">
                  Discount: {formatCurrency(arrangement.discount_amount)}
                </span>
              )}
            </div>
          )
        },
        size: 150,
      },
      {
        accessorKey: 'monthly_amount',
        header: 'Monthly Amount',
        cell: ({ row }) => (
          <span className="text-sm text-gray-700">
            {formatCurrency(row.original.monthly_amount)}
          </span>
        ),
        size: 150,
      },
      {
        id: 'term',
        header: 'Term',
        cell: ({ row }) => {
          const numInstallments = row.original.num_installments
          return (
            <span className="text-sm text-gray-700">
              {numInstallments} {numInstallments === 1 ? 'month' : 'months'}
            </span>
          )
        },
        size: 120,
      },
      {
        id: 'progress',
        header: 'Progress',
        cell: ({ row }) => {
          const arrangementId = row.original.arrangement_id
          const progress = installmentsMap?.[arrangementId]
          if (!progress) {
            return <span className="text-sm text-gray-400">—</span>
          }
          return (
            <span className="text-sm text-gray-700">
              {progress.paid} / {progress.total}
            </span>
          )
        },
        size: 100,
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const status = row.original.status
          return (
            <Badge className={getStatusBadgeStyle(status)}>
              {status.replace('_', ' ')}
            </Badge>
          )
        },
        size: 150,
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => {
          const arrangement = row.original
          const isOpen = openActionMenu === arrangement.arrangement_id
          const canSubmit = arrangement.status === 'DRAFT'
          const canCancel = arrangement.status === 'DRAFT' || arrangement.status === 'PENDING_ENDORSEMENT' || arrangement.status === 'PENDING_APPROVAL'

          return (
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={(e) => {
                  e.stopPropagation()
                  setOpenActionMenu(isOpen ? null : arrangement.arrangement_id)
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
                        // TODO: Navigate to arrangement details page
                        console.log('View details for:', arrangement.arrangement_id)
                        setOpenActionMenu(null)
                      }}
                    >
                      <Eye className="h-4 w-4" />
                      View Details
                    </button>
                    {canSubmit && (
                      <button
                        className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-2 ${
                          !canCancel ? 'last:rounded-b-lg' : ''
                        }`}
                        onClick={(e) => {
                          e.stopPropagation()
                          if (window.confirm(`Submit arrangement ${arrangement.arrangement_id} for approval?`)) {
                            submitMutation.mutate(arrangement.arrangement_id)
                          }
                        }}
                      >
                        <Send className="h-4 w-4" />
                        Submit for Approval
                      </button>
                    )}
                    {canCancel && (
                      <button
                        className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 last:rounded-b-lg flex items-center gap-2 text-red"
                        onClick={(e) => {
                          e.stopPropagation()
                          if (window.confirm(`Cancel arrangement ${arrangement.arrangement_id}?`)) {
                            cancelMutation.mutate(arrangement.arrangement_id)
                          }
                        }}
                      >
                        <X className="h-4 w-4" />
                        Cancel
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          )
        },
        size: 80,
      },
    ],
    [accountNames, installmentsMap, openActionMenu, submitMutation, cancelMutation]
  )

  // Create table instance
  const table = useReactTable({
    data: arrangements || [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  })

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Payment Arrangements</CardTitle>
            {faid && canCreatePTPOrArrangement && (
              <Button
                onClick={() => setIsCreateModalOpen(true)}
                className="bg-cyan hover:bg-cyan/90 text-white"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Arrangement
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
        {/* Table */}
        {isLoading ? (
          <div className="text-center py-12 text-gray-500">
            <p>Loading arrangements...</p>
          </div>
        ) : !arrangements || arrangements.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <FileX className="h-12 w-12 mx-auto mb-3 text-gray-400" />
            <p className="text-lg font-medium text-gray-700 mb-1">No arrangements found</p>
            <p className="text-sm text-gray-500">
              {faid || status
                ? 'No arrangements match your filter criteria.'
                : 'There are no payment arrangements to display.'}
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
                    className="hover:bg-gray-50 transition-colors"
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
    </Card>

      {/* Create Arrangement Modal */}
      {faid && (
        <CreateArrangementModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          faid={faid}
          accountName={displayAccountName}
        />
      )}
    </>
  )
}

