import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { X, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { mockApi } from '@/api/mockApi'
import { useAuthStore } from '@/store/authStore'
import { useToast } from '@/hooks/useToast'
import type { BillingRequest } from '@/types'

interface RejectRequestModalProps {
  isOpen: boolean
  onClose: () => void
  request: BillingRequest
}

export function RejectRequestModal({
  isOpen,
  onClose,
  request,
}: RejectRequestModalProps) {
  const queryClient = useQueryClient()
  const currentUser = useAuthStore((state) => state.currentUser)
  const { showToast } = useToast()

  const [rejectionReason, setRejectionReason] = useState('')

  const rejectMutation = useMutation({
    mutationFn: () =>
      mockApi.billingRequests.reject(
        request.request_id,
        String(currentUser!.id),
        rejectionReason
      ),
    onSuccess: () => {
      showToast('Request has been rejected', 'success')
      queryClient.invalidateQueries({ queryKey: ['billingRequest', request.request_id] })
      queryClient.invalidateQueries({ queryKey: ['billingRequests'] })
      onClose()
    },
    onError: (error) => {
      showToast(error instanceof Error ? error.message : 'Failed to reject request', 'error')
    },
  })

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0">
          <div>
            <h2 className="text-2xl font-semibold text-navy">Reject Request</h2>
            <p className="text-sm text-gray-500 mt-1">
              {request.request_id} - {request.account_name}
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Warning */}
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-red-900 mb-1">You are about to reject this request</h3>
              <p className="text-sm text-red-700">
                This action will notify the requester and cannot be undone. Please provide a clear reason for rejection.
              </p>
            </div>
          </div>

          {/* Request Summary */}
          <div className="p-4 bg-gray-50 rounded-lg">
            <h3 className="font-semibold text-navy mb-2">Request Summary</h3>
            <div className="space-y-1 text-sm">
              <div>
                <span className="text-gray-600">Type:</span>{' '}
                <span className="font-medium">{request.request_type.replace(/_/g, ' ')}</span>
              </div>
              <div>
                <span className="text-gray-600">Account:</span>{' '}
                <span className="font-medium">{request.faid}</span>
              </div>
              <div>
                <span className="text-gray-600">Requested By:</span>{' '}
                <span className="font-medium">{request.requested_by_name}</span>
              </div>
            </div>
          </div>

          {/* Rejection Reason */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Rejection Reason <span className="text-red-500">*</span>
            </label>
            <textarea
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan"
              rows={6}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Explain why this request cannot be processed..."
              required
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 p-6 border-t border-gray-200 flex-shrink-0">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => rejectMutation.mutate()}
            disabled={rejectMutation.isPending || !rejectionReason.trim()}
            className="bg-red-600 hover:bg-red-700"
          >
            {rejectMutation.isPending ? 'Rejecting...' : 'Reject Request'}
          </Button>
        </div>
      </div>
    </div>
  )
}
