import { useState } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CreateArrangementForm } from './CreateArrangementForm'
import type { PaymentArrangement } from '@/types'

interface EditArrangementModalProps {
  isOpen: boolean
  onClose: () => void
  arrangement: PaymentArrangement
  faid: string
  accountName: string
}

export function EditArrangementModal({
  isOpen,
  onClose,
  arrangement,
  faid,
  accountName,
}: EditArrangementModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-xl w-full max-w-6xl mx-4 max-h-[90vh] overflow-hidden z-50 flex flex-col">
        <div className="flex items-center justify-between p-6 border-b border-gray-200 shrink-0">
          <h2 className="text-xl font-semibold text-navy">Edit Payment Arrangement</h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <EditArrangementForm
            arrangement={arrangement}
            faid={faid}
            accountName={accountName}
            onSuccess={onClose}
            onCancel={onClose}
          />
        </div>
      </div>
    </div>
  )
}

interface EditArrangementFormProps {
  arrangement: PaymentArrangement
  faid: string
  accountName: string
  onSuccess?: () => void
  onCancel?: () => void
}

function EditArrangementForm({
  arrangement,
  faid,
  accountName,
  onSuccess,
  onCancel,
}: EditArrangementFormProps) {
  // Pre-populate form with existing arrangement data
  const initialFormData = {
    arrangement_type: arrangement.arrangement_type,
    total_amount: arrangement.total_amount.toString(),
    notes: arrangement.approval_notes || '',
    down_payment: arrangement.down_payment.toString(),
    num_installments: arrangement.num_installments.toString(),
    start_date: arrangement.start_date,
    original_amount: arrangement.original_amount?.toString() || (arrangement.arrangement_type === 'DISCOUNT' ? arrangement.total_amount.toString() : ''),
    discount_percentage: arrangement.discount_percentage?.toString() || '',
    discount_amount: arrangement.discount_amount?.toString() || '',
    payment_due_date: arrangement.payment_due_date || arrangement.end_date,
    discount_tier: arrangement.discount_tier || '',
    eligibility_criteria: arrangement.eligibility_criteria || '',
    validity_period: arrangement.validity_period || '',
    conditions: arrangement.conditions || '',
  }

  return (
    <CreateArrangementForm
      faid={faid}
      accountName={accountName}
      onSuccess={onSuccess}
      onCancel={onCancel}
      initialData={initialFormData}
      arrangementId={arrangement.arrangement_id}
    />
  )
}

