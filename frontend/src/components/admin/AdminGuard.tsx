import { useNavigate } from 'react-router-dom'
import { Lock } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

interface AdminGuardProps {
  children: React.ReactNode
}

export function AdminGuard({ children }: AdminGuardProps) {
  const currentUser = useAuthStore((state) => state.currentUser)
  const navigate = useNavigate()

  if (!currentUser) {
    return null // Will be handled by ProtectedRoute
  }

  if (currentUser.role !== 'ADMIN') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="flex flex-col items-center justify-center text-center p-8 space-y-4">
            <div className="rounded-full bg-red-100 p-4">
              <Lock className="h-12 w-12 text-red-600" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-semibold text-gray-900">
                Access Denied
              </h2>
              <p className="text-gray-600">
                You don't have permission to access this area
              </p>
              <p className="text-sm text-gray-500">
                This section is restricted to administrators only
              </p>
            </div>
            <Button
              onClick={() => navigate('/dashboard')}
              className="mt-4"
            >
              Go to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return <>{children}</>
}

