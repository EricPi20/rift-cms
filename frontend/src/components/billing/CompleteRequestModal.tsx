import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { mockApi } from '@/api/mockApi'
import { useAuthStore } from '@/store/authStore'
import { useToast } from '@/hooks/useToast'
import { AttachmentUpload } from '@/components/common/AttachmentUpload'
import type { BillingRequest } from '@/types'

interface CompleteRequestModalProps {
  isOpen: boolean
  onClose: () => void
  request: BillingRequest
}

export function CompleteRequestModal({
  isOpen,
  onClose,
  request,
}: CompleteRequestModalProps) {
  const queryClient = useQueryClient()
  const currentUser = useAuthStore((state) => state.currentUser)
  const { showToast } = useToast()

  const [resolutionNotes, setResolutionNotes] = useState('')
  const [proofAttachments, setProofAttachments] = useState<File[]>([])

  const completeMutation = useMutation({
    mutationFn: async () => {
      // Upload proof attachments if any
      const uploadedAttachments = []
      for (const file of proofAttachments) {
        const attachment = {
          attachment_id: `ATT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          file_name: file.name,
          file_type: file.type.startsWith('image/') ? ('IMAGE' as const) : ('PDF' as const),
          file_size: file.size,
          file_url: URL.createObjectURL(file),
          uploaded_by: String(currentUser!.id),
          uploaded_at: new Date().toISOString(),
        }
        uploadedAttachments.push(attachment)
        // Add to request attachments
        await mockApi.billingRequests.addAttachment(request.request_id, attachment)
      }

      return mockApi.billingRequests.resolve(
        request.request_id,
        String(currentUser!.id),
        resolutionNotes
      )
    },
    onSuccess: () => {
      showToast('Request marked as completed', 'success')
      queryClient.invalidateQueries({ queryKey: ['billingRequest', request.request_id] })
      queryClient.invalidateQueries({ queryKey: ['billingRequests', 'active'] })
      queryClient.invalidateQueries({ queryKey: ['billingRequests', 'archived'] })
      queryClient.invalidateQueries({ queryKey: ['billingRequests'] })
      onClose()
    },
    onError: (error) => {
      showToast(error instanceof Error ? error.message : 'Failed to complete request', 'error')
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
            <h2 className="text-2xl font-semibold text-navy">Complete Request</h2>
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
            </div>
          </div>

          {/* Resolution Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Resolution Notes <span className="text-red-500">*</span>
            </label>
            <textarea
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan"
              rows={6}
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              placeholder="Describe the actions taken to complete this request..."
              required
            />
          </div>

          {/* Proof Attachments */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Attach Proof (Optional)
            </label>
            <p className="text-xs text-gray-500 mb-3">
              Upload screenshots or documents as proof of completion (e.g., updated email confirmation, payment posting screenshot)
            </p>
            <AttachmentUpload
              attachments={proofAttachments}
              onChange={setProofAttachments}
              maxFiles={3}
              maxSizeMB={10}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 p-6 border-t border-gray-200 flex-shrink-0">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => completeMutation.mutate()}
            disabled={completeMutation.isPending || !resolutionNotes.trim()}
            className="bg-green-600 hover:bg-green-700"
          >
            {completeMutation.isPending ? 'Completing...' : 'Complete Request'}
          </Button>
        </div>
      </div>
    </div>
  )
}
