import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { mockApi } from '@/api/mockApi'
import type { ClusterManagement, ClusterCreateInput, ClusterUpdateInput, ClusterType } from '@/types'

interface ClusterModalProps {
  isOpen: boolean
  onClose: () => void
  cluster?: ClusterManagement
  onSuccess: () => void
}

export function ClusterModal({ isOpen, onClose, cluster, onSuccess }: ClusterModalProps) {
  const queryClient = useQueryClient()
  const isEditMode = !!cluster

  const [formData, setFormData] = useState({
    cluster_name: '',
    cluster_type: '' as ClusterType | '',
    cluster_head_id: '',
    is_active: true,
  })

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fetch available cluster heads based on cluster type
  const { data: availableHeads } = useQuery({
    queryKey: ['clusters', 'available-heads', formData.cluster_type],
    queryFn: () => mockApi.clusters.getAvailableHeads(formData.cluster_type as ClusterType),
    enabled: isOpen && !!formData.cluster_type && !isEditMode,
  })

  // In edit mode, fetch all cluster heads of the same type (including current one)
  const { data: allHeads } = useQuery({
    queryKey: ['users', 'role', cluster?.cluster_type === 'SALES' ? 'SALES_CLUSTER_HEAD' : 'COLLECTION_CLUSTER_HEAD'],
    queryFn: () => {
      if (!cluster?.cluster_type) return Promise.resolve([])
      const role = cluster.cluster_type === 'SALES' ? 'SALES_CLUSTER_HEAD' : 'COLLECTION_CLUSTER_HEAD'
      return mockApi.users.getByRole(role)
    },
    enabled: isOpen && isEditMode && !!cluster?.cluster_type,
  })

  // Initialize form data
  useEffect(() => {
    if (isOpen) {
      if (isEditMode && cluster) {
        // Use cluster prop directly for immediate initialization
        setFormData({
          cluster_name: cluster.cluster_name,
          cluster_type: cluster.cluster_type,
          cluster_head_id: cluster.cluster_head_id,
          is_active: cluster.is_active,
        })
      } else {
        setFormData({
          cluster_name: '',
          cluster_type: '' as ClusterType | '',
          cluster_head_id: '',
          is_active: true,
        })
      }
      setErrors({})
    }
  }, [isOpen, isEditMode, cluster])

  // Get heads for dropdown
  const headsForDropdown = (() => {
    if (isEditMode) {
      // In edit mode, show all heads of the same type
      // Include available heads (not assigned) plus current head
      if (!allHeads) return []
      
      const currentHeadId = cluster?.cluster_head_id
      const available = allHeads.filter(h => !h.cluster_id || h.user_id === currentHeadId)
      
      return available
    } else {
      // In create mode, only show available heads
      return availableHeads || []
    }
  })()

  // Create cluster mutation
  const createMutation = useMutation({
    mutationFn: (input: ClusterCreateInput) => mockApi.clusters.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clusters'] })
      onSuccess()
      onClose()
      alert('Cluster created successfully!')
    },
    onError: (error: Error) => {
      alert(error.message || 'Failed to create cluster. Please try again.')
    },
  })

  // Update cluster mutation
  const updateMutation = useMutation({
    mutationFn: ({ clusterId, input }: { clusterId: string; input: ClusterUpdateInput }) =>
      mockApi.clusters.update(clusterId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clusters'] })
      onSuccess()
      onClose()
      alert('Cluster updated successfully!')
    },
    onError: (error: Error) => {
      alert(error.message || 'Failed to update cluster. Please try again.')
    },
  })

  // Validate form
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    // Cluster name validation
    if (!formData.cluster_name.trim()) {
      newErrors.cluster_name = 'Cluster name is required'
    }

    // Cluster type validation
    if (!formData.cluster_type) {
      newErrors.cluster_type = 'Cluster type is required'
    }

    // Cluster head validation
    if (!formData.cluster_head_id) {
      newErrors.cluster_head_id = 'Cluster head is required'
    } else if (formData.cluster_type) {
      // Validate that selected head matches cluster type
      const selectedHead = headsForDropdown.find(h => h.user_id === formData.cluster_head_id)
      if (selectedHead) {
        const expectedRole =
          formData.cluster_type === 'SALES'
            ? 'SALES_CLUSTER_HEAD'
            : 'COLLECTION_CLUSTER_HEAD'
        if (selectedHead.role !== expectedRole) {
          newErrors.cluster_head_id = `Selected user must be a ${expectedRole}`
        }
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    setIsSubmitting(true)

    try {
      if (isEditMode && cluster) {
        await updateMutation.mutateAsync({
          clusterId: cluster.cluster_id,
          input: {
            cluster_name: formData.cluster_name.trim(),
            cluster_head_id: formData.cluster_head_id,
            is_active: formData.is_active,
          },
        })
      } else {
        await createMutation.mutateAsync({
          cluster_name: formData.cluster_name.trim(),
          cluster_type: formData.cluster_type as ClusterType,
          cluster_head_id: formData.cluster_head_id,
        })
      }
    } catch (error) {
      // Error handling is done in mutation onError
      console.error('Error saving cluster:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
      // Reset cluster head when cluster type changes
      ...(name === 'cluster_type' && { cluster_head_id: '' }),
    }))
    // Clear error for this field
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev }
        delete newErrors[name]
        return newErrors
      })
    }
  }

  const handleRadioChange = (value: ClusterType) => {
    setFormData((prev) => ({
      ...prev,
      cluster_type: value,
      cluster_head_id: '', // Reset cluster head when type changes
    }))
    if (errors.cluster_type) {
      setErrors((prev) => {
        const newErrors = { ...prev }
        delete newErrors.cluster_type
        return newErrors
      })
    }
  }

  const handleToggleActive = (checked: boolean) => {
    setFormData((prev) => ({
      ...prev,
      is_active: checked,
    }))
  }

  // #region agent log
  if (!isOpen) {
    fetch('http://127.0.0.1:7242/ingest/7db04c9e-6359-404b-a9b0-69440812acb3',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ClusterModal.tsx:244',message:'ClusterModal early return - isOpen is false',data:{isOpen,isEditMode},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'E'})}).catch(()=>{});
    return null;
  }
  fetch('http://127.0.0.1:7242/ingest/7db04c9e-6359-404b-a9b0-69440812acb3',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ClusterModal.tsx:247',message:'ClusterModal rendering',data:{isOpen,isEditMode,clusterId:cluster?.cluster_id},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'E'})}).catch(()=>{});
  // #endregion

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-lg w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 sticky top-0 bg-white z-10">
          <h2 className="text-2xl font-semibold text-navy">
            {isEditMode ? 'Edit Cluster' : 'Create New Cluster'}
          </h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Cluster Name */}
          <div>
            <label
              htmlFor="cluster_name"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Cluster Name <span className="text-red-500">*</span>
            </label>
            <Input
              id="cluster_name"
              name="cluster_name"
              value={formData.cluster_name}
              onChange={handleChange}
              placeholder="Enter cluster name"
              className={errors.cluster_name ? 'border-red-500' : ''}
            />
            {errors.cluster_name && (
              <p className="text-sm text-red-500 mt-1">{errors.cluster_name}</p>
            )}
          </div>

          {/* Cluster Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Cluster Type <span className="text-red-500">*</span>
            </label>
            <div className="space-y-3">
              <label className="flex items-start gap-3 p-3 border rounded-md cursor-pointer hover:bg-gray-50">
                <input
                  type="radio"
                  name="cluster_type"
                  value="SALES"
                  checked={formData.cluster_type === 'SALES'}
                  onChange={() => handleRadioChange('SALES')}
                  disabled={isEditMode}
                  className="mt-1"
                />
                <div className="flex-1">
                  <div className="font-medium text-navy">Sales Cluster</div>
                  <div className="text-sm text-gray-600 mt-1">
                    Contains Industry Heads who manage Account Managers
                  </div>
                </div>
              </label>
              <label className="flex items-start gap-3 p-3 border rounded-md cursor-pointer hover:bg-gray-50">
                <input
                  type="radio"
                  name="cluster_type"
                  value="COLLECTION"
                  checked={formData.cluster_type === 'COLLECTION'}
                  onChange={() => handleRadioChange('COLLECTION')}
                  disabled={isEditMode}
                  className="mt-1"
                />
                <div className="flex-1">
                  <div className="font-medium text-navy">Collection Cluster</div>
                  <div className="text-sm text-gray-600 mt-1">
                    Contains Leads who manage Collection Analysts
                  </div>
                </div>
              </label>
            </div>
            {errors.cluster_type && (
              <p className="text-sm text-red-500 mt-1">{errors.cluster_type}</p>
            )}
          </div>

          {/* Cluster Head */}
          <div>
            <label
              htmlFor="cluster_head_id"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Cluster Head <span className="text-red-500">*</span>
            </label>
            <select
              id="cluster_head_id"
              name="cluster_head_id"
              value={formData.cluster_head_id}
              onChange={handleChange}
              disabled={!formData.cluster_type}
              className={`flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                errors.cluster_head_id ? 'border-red-500' : ''
              }`}
            >
              <option value="">
                {!formData.cluster_type
                  ? 'Select cluster type first'
                  : headsForDropdown.length === 0
                  ? 'No available cluster heads'
                  : 'Select a cluster head'}
              </option>
              {headsForDropdown.map((head) => (
                <option key={head.user_id} value={head.user_id}>
                  {head.full_name} ({head.email})
                </option>
              ))}
            </select>
            {errors.cluster_head_id && (
              <p className="text-sm text-red-500 mt-1">{errors.cluster_head_id}</p>
            )}
            {formData.cluster_type && headsForDropdown.length === 0 && (
              <p className="text-sm text-amber-600 mt-1">
                No available cluster heads. All {formData.cluster_type === 'SALES' ? 'SALES_CLUSTER_HEAD' : 'COLLECTION_CLUSTER_HEAD'} users are already assigned to clusters.
              </p>
            )}
          </div>

          {/* Status Toggle (Edit Mode Only) */}
          {isEditMode && (
            <div>
              <label className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">Status</span>
                <div className="flex items-center gap-2">
                  <span className={`text-sm ${formData.is_active ? 'text-green-600' : 'text-gray-500'}`}>
                    {formData.is_active ? 'Active' : 'Inactive'}
                  </span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.is_active}
                      onChange={(e) => handleToggleActive(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-cyan rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
                  </label>
                </div>
              </label>
            </div>
          )}

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-yellow text-navy hover:bg-yellow/90"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? isEditMode
                  ? 'Updating...'
                  : 'Creating...'
                : isEditMode
                ? 'Update Cluster'
                : 'Create Cluster'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

