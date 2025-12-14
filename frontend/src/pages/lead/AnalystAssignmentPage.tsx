import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/store/authStore'
import { mockApi } from '@/api/mockApi'
import type { AnalystAccountManagerAssignment, User } from '@/types'
import { UserPlus, Edit, Calendar } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { AssignAccountManagersModal } from '@/components/lead/AssignAccountManagersModal'
import { useToast } from '@/hooks/useToast'

export default function AnalystAssignmentPage() {
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })
  const [selectedAnalyst, setSelectedAnalyst] = useState<{
    id: string
    name: string
  } | null>(null)
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false)
  const { currentUser } = useAuthStore()

  const userId = currentUser ? String(currentUser.id) : ''

  // Fetch analysts in the team (for LEAD role)
  const { data: analysts = [] } = useQuery({
    queryKey: ['teamAnalysts', userId],
    queryFn: async () => {
      // In a real app, this would fetch analysts in the LEAD's team
      // For now, we'll get from mock users
      const { users } = await import('@/api/mock/users')
      return users.filter(
        (u) => u.role === 'ANALYST' && u.teamId === currentUser?.teamId && u.isActive
      )
    },
    enabled: !!userId && !!currentUser?.teamId,
  })

  // Fetch all assignments for the month
  const { data: allAssignments = [] } = useQuery({
    queryKey: ['analystAssignments', selectedMonth],
    queryFn: async () => {
      // Get all assignments for analysts in the team
      const assignments: AnalystAccountManagerAssignment[] = []
      for (const analyst of analysts) {
        const analystAssignments = await mockApi.analystAssignments.getAccountManagersByAnalyst(
          String(analyst.id),
          selectedMonth
        )
        assignments.push(...analystAssignments)
      }
      return assignments
    },
    enabled: analysts.length > 0,
  })

  // Group assignments by analyst
  const assignmentsByAnalyst = analysts.map((analyst) => {
    const analystAssignments = allAssignments.filter(
      (a) => a.analyst_id === String(analyst.id)
    )
    return {
      analyst,
      assignments: analystAssignments,
    }
  })

  // Calculate stats
  const totalAnalysts = analysts.length
  const totalAMsAssigned = new Set(allAssignments.map((a) => a.account_manager_id)).size
  const analystsWithAssignments = assignmentsByAnalyst.filter(
    (a) => a.assignments.length > 0
  ).length

  const handleOpenAssignModal = (analyst: User) => {
    setSelectedAnalyst({ id: String(analyst.id), name: analyst.name })
    setIsAssignModalOpen(true)
  }

  const handleCloseAssignModal = () => {
    setIsAssignModalOpen(false)
    setSelectedAnalyst(null)
  }

  // Generate month options (last 12 months)
  const monthOptions = Array.from({ length: 12 }, (_, i) => {
    const date = new Date()
    date.setMonth(date.getMonth() - i)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    return `${year}-${month}`
  })

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analyst-Account Manager Assignments</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage assignments of Collection Analysts to Account Managers
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-gray-500" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
            >
              {monthOptions.map((month) => (
                <option key={month} value={month}>
                  {new Date(month + '-01').toLocaleDateString('en-US', {
                    month: 'long',
                    year: 'numeric',
                  })}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Total Analysts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{totalAnalysts}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">
              Account Managers Covered
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{totalAMsAssigned}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Analysts Assigned</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{analystsWithAssignments}</div>
            <div className="text-xs text-gray-500 mt-1">
              {totalAnalysts > 0
                ? `${Math.round((analystsWithAssignments / totalAnalysts) * 100)}% coverage`
                : 'N/A'}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Assignment Matrix */}
      <Card>
        <CardHeader>
          <CardTitle>Assignment Matrix</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-semibold text-gray-900">Analyst</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-900">
                    Account Managers Assigned
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-900">Count</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-900">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {assignmentsByAnalyst.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-gray-500">
                      No analysts found in your team
                    </td>
                  </tr>
                ) : (
                  assignmentsByAnalyst.map(({ analyst, assignments }) => (
                    <tr key={analyst.id} className="hover:bg-gray-50">
                      <td className="py-4 px-4">
                        <div className="font-medium text-gray-900">{analyst.name}</div>
                        <div className="text-sm text-gray-500">{analyst.email}</div>
                      </td>
                      <td className="py-4 px-4">
                        {assignments.length === 0 ? (
                          <span className="text-sm text-gray-400">No assignments</span>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {assignments.map((assignment) => (
                              <Badge
                                key={assignment.assignment_id}
                                variant="secondary"
                                className="text-xs"
                              >
                                {assignment.account_manager_name}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <Badge variant="outline" className="text-sm">
                          {assignments.length}
                        </Badge>
                      </td>
                      <td className="py-4 px-4 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenAssignModal(analyst)}
                          className="gap-2"
                        >
                          {assignments.length === 0 ? (
                            <>
                              <UserPlus className="h-4 w-4" />
                              Assign
                            </>
                          ) : (
                            <>
                              <Edit className="h-4 w-4" />
                              Edit
                            </>
                          )}
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Assign Modal */}
      {selectedAnalyst && (
        <AssignAccountManagersModal
          isOpen={isAssignModalOpen}
          onClose={handleCloseAssignModal}
          analystId={selectedAnalyst.id}
          analystName={selectedAnalyst.name}
          month={selectedMonth}
        />
      )}
    </div>
  )
}
