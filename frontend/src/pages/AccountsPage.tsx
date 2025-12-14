import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function AccountsPage() {
  return (
    <div className="bg-gray-50 p-6 min-h-full">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-navy mb-2">All Accounts</h1>
          <p className="text-gray-600">View and manage all accounts in the system</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Accounts</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">
              All Accounts page is under development. This page will show:
            </p>
            <ul className="list-disc list-inside mt-4 space-y-2 text-gray-600">
              <li>Complete list of all accounts</li>
              <li>Advanced filtering and search</li>
              <li>Bulk operations</li>
              <li>Account statistics and summaries</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

