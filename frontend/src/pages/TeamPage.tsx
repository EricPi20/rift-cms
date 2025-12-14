import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuthStore } from '@/store/authStore'

export default function TeamPage() {
  const currentUser = useAuthStore((state) => state.currentUser)

  return (
    <div className="bg-gray-50 p-6 min-h-full">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-navy mb-2">Team Management</h1>
          <p className="text-gray-600">Manage your team members and their performance</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Team Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">
              Team management page is under development. This page will show:
            </p>
            <ul className="list-disc list-inside mt-4 space-y-2 text-gray-600">
              <li>Team members (Collection Analysts for LEAD role)</li>
              <li>Team performance metrics</li>
              <li>Individual analyst performance</li>
              <li>Team assignments and workload</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

