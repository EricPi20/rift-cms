import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CreateArrangementForm } from './CreateArrangementForm'

interface CreateArrangementModalProps {
  isOpen: boolean
  onClose: () => void
  faid: string
  accountName: string
  selectedFaids?: Set<string>
  allCorporationAccounts?: Array<{ faid: string; accountName: string }>
}

export function CreateArrangementModal({
  isOpen,
  onClose,
  faid,
  accountName,
  selectedFaids,
  allCorporationAccounts,
}: CreateArrangementModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-lg w-full max-w-6xl mx-4 max-h-[95vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0">
          <h2 className="text-2xl font-semibold text-navy">Create Payment Arrangement</h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Form Content - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6">
          <CreateArrangementForm
            faid={faid}
            accountName={accountName}
            selectedFaids={selectedFaids}
            allCorporationAccounts={allCorporationAccounts}
            onSuccess={onClose}
            onCancel={onClose}
          />
        </div>
      </div>
    </div>
  )
}

