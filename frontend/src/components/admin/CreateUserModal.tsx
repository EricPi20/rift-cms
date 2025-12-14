import { useState, useEffect, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { mockApi } from '@/api/mockApi'
import { users } from '@/api/mock/users'
import type { UserRole, UserCreateInput } from '@/types'

interface CreateUserModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

// Role descriptions
const roleDescriptions: Record<UserRole, string> = {
  ADMIN: 'Full system access',
  MANAGEMENT: 'Read-only all data',
  SALES_CLUSTER_HEAD: 'Oversees Industry Heads',
  COLLECTION_CLUSTER_HEAD: 'Oversees Collection Leads',
  COLLECTION_STRATEGIST: 'Uploads collector targets',
  INDUSTRY_HEAD: 'Manages Account Managers by industry',
  LEAD: 'Manages Collection Analysts',
  ACCOUNT_MANAGER: 'Relationship manager for accounts',
  ANALYST: 'Frontline collector',
  BILLING_ANALYST: 'Processes billing requests',
}

// Role labels
const roleLabels: Record<UserRole, string> = {
  ADMIN: 'Admin',
  MANAGEMENT: 'Management',
  SALES_CLUSTER_HEAD: 'Sales Cluster Head',
  COLLECTION_CLUSTER_HEAD: 'Collection Cluster Head',
  COLLECTION_STRATEGIST: 'Collection Strategist',
  INDUSTRY_HEAD: 'Industry Head',
  LEAD: 'Collection Lead',
  ACCOUNT_MANAGER: 'Account Manager',
  ANALYST: 'Collection Analyst',
  BILLING_ANALYST: 'Billing Analyst',
}

// All roles
const allRoles: UserRole[] = [
  'ADMIN',
  'MANAGEMENT',
  'SALES_CLUSTER_HEAD',
  'COLLECTION_CLUSTER_HEAD',
  'COLLECTION_STRATEGIST',
  'INDUSTRY_HEAD',
  'LEAD',
  'ACCOUNT_MANAGER',
  'ANALYST',
  'BILLING_ANALYST',
]

/**
 * Get unique teams from users
 */
function getUniqueTeams(): Array<{ id: string; name: string }> {
  const teamMap = new Map<string, string>()
  users.forEach((user) => {
    if (user.teamId) {
      const teamId = String(user.teamId)
      if (!teamMap.has(teamId)) {
        teamMap.set(teamId, `Team ${teamId}`)
      }
    }
  })
  return Array.from(teamMap.entries()).map(([id, name]) => ({ id, name }))
}

/**
 * Get unique clusters from users
 */
function getUniqueClusters(): Array<{ id: string; name: string }> {
  const clusterMap = new Map<string, string>()
  users.forEach((user) => {
    if (user.clusterId) {
      const clusterId = String(user.clusterId)
      if (!clusterMap.has(clusterId)) {
        clusterMap.set(clusterId, `Cluster ${clusterId}`)
      }
    }
  })
  return Array.from(clusterMap.entries()).map(([id, name]) => ({ id, name }))
}

export function CreateUserModal({ isOpen, onClose, onSuccess }: CreateUserModalProps) {
  const queryClient = useQueryClient()

  const [formData, setFormData] = useState<{
    full_name: string
    email: string
    password: string
    confirmPassword: string
    role: UserRole | ''
    team_id: string
    manager_id: string
    cluster_id: string
  }>({
    full_name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: '',
    team_id: '',
    manager_id: '',
    cluster_id: '',
  })

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Get teams and clusters
  const teams = useMemo(() => getUniqueTeams(), [])
  const clusters = useMemo(() => getUniqueClusters(), [])

  // Fetch all users to check email uniqueness
  const { data: allUsers } = useQuery({
    queryKey: ['users', 'all'],
    queryFn: () => mockApi.users.getAll({ page: 1, pageSize: 10000 }),
    enabled: isOpen,
  })

  // Get managers based on selected role
  const { data: managersData } = useQuery({
    queryKey: ['users', 'managers', formData.role],
    queryFn: () => {
      if (!formData.role) return Promise.resolve([])
      
      // Determine which manager role to fetch based on selected role
      let managerRole: UserRole | null = null
      
      if (formData.role === 'ANALYST') {
        managerRole = 'LEAD'
      } else if (formData.role === 'LEAD') {
        managerRole = 'COLLECTION_CLUSTER_HEAD'
      } else if (formData.role === 'ACCOUNT_MANAGER') {
        managerRole = 'INDUSTRY_HEAD'
      } else if (formData.role === 'INDUSTRY_HEAD') {
        managerRole = 'SALES_CLUSTER_HEAD'
      } else if (formData.role === 'COLLECTION_STRATEGIST') {
        managerRole = 'COLLECTION_CLUSTER_HEAD'
      }
      
      if (!managerRole) return Promise.resolve([])
      
      return mockApi.users.getByRole(managerRole)
    },
    enabled: isOpen && !!formData.role && ['ANALYST', 'LEAD', 'ACCOUNT_MANAGER', 'INDUSTRY_HEAD', 'COLLECTION_STRATEGIST'].includes(formData.role),
  })

  // Reset form when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setFormData({
        full_name: '',
        email: '',
        password: '',
        confirmPassword: '',
        role: '',
        team_id: '',
        manager_id: '',
        cluster_id: '',
      })
      setErrors({})
    }
  }, [isOpen])

  // Create user mutation
  const createUserMutation = useMutation({
    mutationFn: (input: UserCreateInput) => mockApi.users.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      onSuccess()
      onClose()
      // Show success message
      alert('User created successfully!')
    },
    onError: (error: Error) => {
      alert(error.message || 'Failed to create user. Please try again.')
    },
  })

  // Validate form
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    // Full name
    if (!formData.full_name.trim()) {
      newErrors.full_name = 'Full name is required'
    }

    // Email
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email format'
    } else if (allUsers?.items.some((u) => u.email === formData.email)) {
      newErrors.email = 'Email already exists'
    }

    // Password
    if (!formData.password) {
      newErrors.password = 'Password is required'
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters'
    }

    // Confirm password
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm password'
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match'
    }

    // Role
    if (!formData.role) {
      newErrors.role = 'Role is required'
    }

    // Conditional validations based on role
    if (formData.role === 'ANALYST') {
      if (!formData.team_id) {
        newErrors.team_id = 'Team is required for Analyst'
      }
      if (!formData.manager_id) {
        newErrors.manager_id = 'Manager is required for Analyst'
      }
    } else if (formData.role === 'LEAD') {
      if (!formData.manager_id) {
        newErrors.manager_id = 'Manager is required for Lead'
      }
    } else if (formData.role === 'ACCOUNT_MANAGER') {
      if (!formData.manager_id) {
        newErrors.manager_id = 'Manager is required for Account Manager'
      }
    } else if (formData.role === 'INDUSTRY_HEAD') {
      if (!formData.manager_id) {
        newErrors.manager_id = 'Manager is required for Industry Head'
      }
    } else if (formData.role === 'COLLECTION_STRATEGIST') {
      if (!formData.manager_id) {
        newErrors.manager_id = 'Manager is required for Collection Strategist'
      }
    } else if (formData.role === 'SALES_CLUSTER_HEAD' || formData.role === 'COLLECTION_CLUSTER_HEAD') {
      if (!formData.cluster_id) {
        newErrors.cluster_id = 'Cluster is required'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    setIsSubmitting(true)

    try {
      const input: UserCreateInput = {
        email: formData.email.trim(),
        full_name: formData.full_name.trim(),
        role: formData.role as UserRole,
        password: formData.password,
        team_id: formData.team_id || undefined,
        manager_id: formData.manager_id || undefined,
        cluster_id: formData.cluster_id || undefined,
      }

      await createUserMutation.mutateAsync(input)
    } catch (error) {
      // Error is handled by mutation onError
    } finally {
      setIsSubmitting(false)
    }
  }

  // Handle input change
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
      // Reset dependent fields when role changes
      ...(name === 'role' && {
        team_id: '',
        manager_id: '',
        cluster_id: '',
      }),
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

  if (!isOpen) return null

  // Determine which organizational fields to show
  const showTeamField = formData.role === 'ANALYST' || formData.role === 'LEAD'
  const showManagerField =
    formData.role === 'ANALYST' ||
    formData.role === 'LEAD' ||
    formData.role === 'ACCOUNT_MANAGER' ||
    formData.role === 'INDUSTRY_HEAD' ||
    formData.role === 'COLLECTION_STRATEGIST'
  const showClusterField =
    formData.role === 'SALES_CLUSTER_HEAD' ||
    formData.role === 'COLLECTION_CLUSTER_HEAD'

  const managers = managersData || []

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-lg w-full max-w-3xl mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 sticky top-0 bg-white z-10">
          <h2 className="text-2xl font-semibold text-navy">Create New User</h2>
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
          {/* Section 1: Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg text-navy">Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Full Name */}
              <div>
                <label
                  htmlFor="full_name"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Full Name <span className="text-red-500">*</span>
                </label>
                <Input
                  id="full_name"
                  name="full_name"
                  type="text"
                  value={formData.full_name}
                  onChange={handleChange}
                  className={errors.full_name ? 'border-red-500' : ''}
                />
                {errors.full_name && (
                  <p className="text-sm text-red-500 mt-1">{errors.full_name}</p>
                )}
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Email <span className="text-red-500">*</span>
                </label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  className={errors.email ? 'border-red-500' : ''}
                />
                {errors.email && (
                  <p className="text-sm text-red-500 mt-1">{errors.email}</p>
                )}
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Password <span className="text-red-500">*</span>
                </label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleChange}
                  className={errors.password ? 'border-red-500' : ''}
                />
                {errors.password && (
                  <p className="text-sm text-red-500 mt-1">{errors.password}</p>
                )}
                <p className="text-xs text-gray-500 mt-1">
                  Minimum 8 characters
                </p>
              </div>

              {/* Confirm Password */}
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Confirm Password <span className="text-red-500">*</span>
                </label>
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className={errors.confirmPassword ? 'border-red-500' : ''}
                />
                {errors.confirmPassword && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.confirmPassword}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Section 2: Role Assignment */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg text-navy">Role Assignment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Role */}
              <div>
                <label
                  htmlFor="role"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Role <span className="text-red-500">*</span>
                </label>
                <select
                  id="role"
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  className={`flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan focus-visible:ring-offset-2 ${
                    errors.role ? 'border-red-500' : ''
                  }`}
                >
                  <option value="">Select a role</option>
                  {allRoles.map((role) => (
                    <option key={role} value={role}>
                      {roleLabels[role]}
                    </option>
                  ))}
                </select>
                {errors.role && (
                  <p className="text-sm text-red-500 mt-1">{errors.role}</p>
                )}
              </div>

              {/* Role Description */}
              {formData.role && (
                <div className="bg-cyan/10 border border-cyan/20 rounded-md p-3">
                  <p className="text-sm text-gray-700">
                    <span className="font-medium">{roleLabels[formData.role as UserRole]}:</span>{' '}
                    {roleDescriptions[formData.role as UserRole]}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Section 3: Organizational Assignment */}
          {(showTeamField || showManagerField || showClusterField) && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg text-navy">
                  Organizational Assignment
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Team Field */}
                {showTeamField && (
                  <div>
                    <label
                      htmlFor="team_id"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Team{' '}
                      {formData.role === 'ANALYST' && (
                        <span className="text-red-500">*</span>
                      )}
                    </label>
                    <select
                      id="team_id"
                      name="team_id"
                      value={formData.team_id}
                      onChange={handleChange}
                      className={`flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan focus-visible:ring-offset-2 ${
                        errors.team_id ? 'border-red-500' : ''
                      }`}
                    >
                      <option value="">Select a team</option>
                      {teams.map((team) => (
                        <option key={team.id} value={team.id}>
                          {team.name}
                        </option>
                      ))}
                    </select>
                    {errors.team_id && (
                      <p className="text-sm text-red-500 mt-1">{errors.team_id}</p>
                    )}
                  </div>
                )}

                {/* Manager Field */}
                {showManagerField && (
                  <div>
                    <label
                      htmlFor="manager_id"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Manager <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="manager_id"
                      name="manager_id"
                      value={formData.manager_id}
                      onChange={handleChange}
                      disabled={managers.length === 0}
                      className={`flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                        errors.manager_id ? 'border-red-500' : ''
                      }`}
                    >
                      <option value="">
                        {managers.length === 0
                          ? 'Loading managers...'
                          : 'Select a manager'}
                      </option>
                      {managers.map((manager) => (
                        <option key={manager.user_id} value={manager.user_id}>
                          {manager.full_name} ({roleLabels[manager.role]})
                        </option>
                      ))}
                    </select>
                    {errors.manager_id && (
                      <p className="text-sm text-red-500 mt-1">
                        {errors.manager_id}
                      </p>
                    )}
                  </div>
                )}

                {/* Cluster Field */}
                {showClusterField && (
                  <div>
                    <label
                      htmlFor="cluster_id"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Cluster <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="cluster_id"
                      name="cluster_id"
                      value={formData.cluster_id}
                      onChange={handleChange}
                      className={`flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan focus-visible:ring-offset-2 ${
                        errors.cluster_id ? 'border-red-500' : ''
                      }`}
                    >
                      <option value="">Select a cluster</option>
                      {clusters.map((cluster) => (
                        <option key={cluster.id} value={cluster.id}>
                          {cluster.name}
                        </option>
                      ))}
                    </select>
                    {errors.cluster_id && (
                      <p className="text-sm text-red-500 mt-1">
                        {errors.cluster_id}
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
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
              {isSubmitting ? 'Creating...' : 'Create User'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

