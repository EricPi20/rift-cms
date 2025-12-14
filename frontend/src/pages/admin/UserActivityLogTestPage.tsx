import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { UserActivityLog } from '@/components/admin/UserActivityLog'
import { users } from '@/api/mock/users'
import { ArrowLeft, User } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export default function UserActivityLogTestPage() {
  const navigate = useNavigate()
  const [selectedUserId, setSelectedUserId] = useState<string>('12') // Default to an ANALYST user

  // Get users for the dropdown
  const testUsers = users.filter((u) => 
    ['ANALYST', 'ACCOUNT_MANAGER', 'LEAD', 'INDUSTRY_HEAD', 'ADMIN', 'BILLING_ANALYST'].includes(u.role)
  )

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              onClick={() => navigate('/admin/users')}
              className="h-10"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Users
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-navy">User Activity Log Test</h1>
              <p className="text-gray-600 mt-1">
                Test the UserActivityLog component with different users
              </p>
            </div>
          </div>
        </div>

        {/* User Selector */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg text-navy">Select User to View Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4 items-end">
              <div className="flex-1 min-w-[300px]">
                <label htmlFor="userId" className="block text-sm font-medium text-gray-700 mb-1">
                  User
                </label>
                <select
                  id="userId"
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  {testUsers.map((user) => (
                    <option key={user.id} value={String(user.id)}>
                      {user.name} ({user.email}) - {user.role}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex-1 min-w-[200px]">
                <label htmlFor="userIdInput" className="block text-sm font-medium text-gray-700 mb-1">
                  Or Enter User ID
                </label>
                <Input
                  id="userIdInput"
                  type="text"
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  placeholder="Enter user ID"
                />
              </div>
            </div>

            {/* User Info */}
            {selectedUserId && (
              <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                {(() => {
                  const user = users.find((u) => String(u.id) === selectedUserId)
                  if (!user) {
                    return (
                      <div className="text-red-600">
                        User with ID {selectedUserId} not found. Available IDs: {users.map(u => u.id).join(', ')}
                      </div>
                    )
                  }
                  return (
                    <div className="flex items-center gap-3">
                      <div className="bg-navy p-2 rounded-full">
                        <User className="h-5 w-5 text-yellow" />
                      </div>
                      <div>
                        <p className="font-semibold text-navy">{user.name}</p>
                        <p className="text-sm text-gray-600">{user.email}</p>
                        <p className="text-xs text-gray-500 mt-1">Role: {user.role}</p>
                      </div>
                    </div>
                  )
                })()}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Activity Log */}
        {selectedUserId && (
          <UserActivityLog userId={selectedUserId} />
        )}

        {/* Quick Test Buttons */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg text-navy">Quick Test Users</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {testUsers.slice(0, 6).map((user) => (
                <Button
                  key={user.id}
                  variant="outline"
                  onClick={() => setSelectedUserId(String(user.id))}
                  className={selectedUserId === String(user.id) ? 'bg-yellow text-navy' : ''}
                >
                  {user.name} ({user.role})
                </Button>
              ))}
            </div>
            <p className="text-sm text-gray-500 mt-4">
              <strong>Tip:</strong> Different roles generate different types of activities:
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li><strong>ANALYST:</strong> Collection activities, PTPs, arrangements, requests</li>
                <li><strong>ACCOUNT_MANAGER:</strong> Score updates, account activities</li>
                <li><strong>LEAD/INDUSTRY_HEAD:</strong> Arrangement approvals</li>
                <li><strong>BILLING_ANALYST:</strong> Request resolutions</li>
                <li><strong>ADMIN:</strong> Role changes, system activities</li>
              </ul>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

