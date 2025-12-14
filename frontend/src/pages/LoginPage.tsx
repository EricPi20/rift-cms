import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { users } from '@/api/mock/users'
import type { UserRole } from '@/types'
import { LogIn, Users } from 'lucide-react'

// Map each role to a demo user (first user found for each role)
const getDemoUserForRole = (role: UserRole) => {
  return users.find((u) => u.role === role)
}

// Role display configuration
const roleConfig: Record<UserRole, { label: string; description: string }> = {
  ADMIN: {
    label: 'Admin',
    description: 'Full system access',
  },
  MANAGEMENT: {
    label: 'Management',
    description: 'Read-only all data',
  },
  SALES_CLUSTER_HEAD: {
    label: 'Sales Cluster Head',
    description: 'Oversees Industry Heads',
  },
  COLLECTION_CLUSTER_HEAD: {
    label: 'Collection Cluster Head',
    description: 'Oversees Collection Leads',
  },
  COLLECTION_STRATEGY: {
    label: 'Collection Strategy',
    description: 'Collection strategy role',
  },
  COLLECTION_STRATEGIST: {
    label: 'Collection Strategist',
    description: 'Uploads collector targets',
  },
  INDUSTRY_HEAD: {
    label: 'Industry Head',
    description: 'Manages Account Managers by industry vertical',
  },
  LEAD: {
    label: 'Collection Lead',
    description: 'Manages Collection Analysts',
  },
  ACCOUNT_MANAGER: {
    label: 'Account Manager',
    description: 'Relationship manager',
  },
  ANALYST: {
    label: 'Collection Analyst',
    description: 'Frontline collector',
  },
  BILLING_ANALYST: {
    label: 'Billing Analyst',
    description: 'Processes billing requests',
  },
  COLLECTION_ASSISTANT: {
    label: 'Collection Assistant',
    description: 'Managed services - assists Collection Analysts',
  },
}

export default function LoginPage() {
  const navigate = useNavigate()
  const setState = useAuthStore.setState

  const handleLogin = (role: UserRole) => {
    const user = getDemoUserForRole(role)
    if (!user) {
      console.error(`No user found for role: ${role}`)
      return
    }

    // Directly set the user in the store - this is synchronous
    setState({ currentUser: user })
    
    // Determine where to navigate
    let path = '/dashboard'
    if (role === 'COLLECTION_STRATEGIST') {
      path = '/targets'
    } else if (role === 'ADMIN') {
      path = '/admin'
    } else if (role === 'COLLECTION_ASSISTANT') {
      path = '/collection-assistant-dashboard'
    }
    
    // Navigate immediately - the state is already set
    navigate(path, { replace: true })
  }

  const roles: UserRole[] = [
    'ADMIN',
    'MANAGEMENT',
    'COLLECTION_STRATEGIST',
    'SALES_CLUSTER_HEAD',
    'COLLECTION_CLUSTER_HEAD',
    'INDUSTRY_HEAD',
    'LEAD',
    'ACCOUNT_MANAGER',
    'ANALYST',
    'BILLING_ANALYST',
    'COLLECTION_ASSISTANT',
  ]

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-6xl">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="bg-navy p-3 rounded-lg">
              <LogIn className="h-8 w-8 text-yellow" />
            </div>
            <h1 className="text-4xl font-bold text-navy">B2B Collection Management System by Rift</h1>
          </div>
          <p className="text-gray-600 text-lg">
            Select a role to log in as a demo user
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
          {roles.map((role) => {
            const user = getDemoUserForRole(role)
            const config = roleConfig[role]

            if (!user) return null

            return (
              <Card
                key={role}
                className="hover:shadow-lg transition-shadow cursor-pointer border-2 hover:border-cyan h-full flex flex-col"
                onClick={() => handleLogin(role)}
              >
                <CardHeader className="flex-shrink-0 pb-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-lg font-semibold text-navy mb-2 leading-tight">
                        {config.label}
                      </CardTitle>
                      <CardDescription className="text-sm min-h-[3rem] leading-relaxed">
                        {config.description}
                      </CardDescription>
                    </div>
                    <Badge variant="secondary" className="ml-2 flex-shrink-0 whitespace-nowrap">
                      {role}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col justify-between pt-0">
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-sm">
                      <Users className="h-4 w-4 text-cyan flex-shrink-0" />
                      <span className="font-medium text-gray-700 truncate">{user.name}</span>
                    </div>
                    <div className="text-sm text-gray-600 truncate">
                      {user.email}
                    </div>
                  </div>
                  <Button
                    className="w-full bg-yellow text-navy hover:bg-yellow/90"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleLogin(role)
                    }}
                  >
                    <LogIn className="h-4 w-4 mr-2" />
                    Login as {config.label}
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>

        <div className="mt-8 text-center text-sm text-gray-500">
          <p>Demo credentials for testing the RIFT B2B Collection System</p>
        </div>
      </div>
    </div>
  )
}

