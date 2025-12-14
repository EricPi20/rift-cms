import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function ReportsPage() {
  return (
    <div className="bg-gray-50 p-6 min-h-full">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-navy mb-2">Reports</h1>
          <p className="text-gray-600">View collection reports and analytics</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Reports & Analytics</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">
              Reports page is under development. This page will show:
            </p>
            <ul className="list-disc list-inside mt-4 space-y-2 text-gray-600">
              <li>Collection performance reports</li>
              <li>Account aging reports</li>
              <li>Team and analyst performance metrics</li>
              <li>Custom report generation</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

