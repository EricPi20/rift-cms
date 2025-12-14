import { useEffect, useState, ReactNode } from 'react'
import { useNavigate, useLocation, Link, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import {
  LayoutDashboard,
  Users,
  UsersRound,
  Building2,
  Settings,
  FileSearch,
  ArrowLeft,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface AdminLayoutProps {
  children?: ReactNode
}

interface AdminNavItem {
  label: string
  path: string
  icon: React.ComponentType<{ className?: string }>
}

const adminNavItems: AdminNavItem[] = [
  {
    label: 'Dashboard',
    path: '/admin',
    icon: LayoutDashboard,
  },
  {
    label: 'Users',
    path: '/admin/users',
    icon: Users,
  },
  {
    label: 'Teams',
    path: '/admin/teams',
    icon: UsersRound,
  },
  {
    label: 'Clusters',
    path: '/admin/clusters',
    icon: Building2,
  },
  {
    label: 'Settings',
    path: '/admin/settings',
    icon: Settings,
  },
  {
    label: 'Audit Log',
    path: '/admin/audit-log',
    icon: FileSearch,
  },
]

// Map paths to section titles
const sectionTitles: Record<string, string> = {
  '/admin': 'Dashboard',
  '/admin/users': 'Users',
  '/admin/teams': 'Teams',
  '/admin/clusters': 'Clusters',
  '/admin/settings': 'Settings',
  '/admin/audit-log': 'Audit Log',
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const currentUser = useAuthStore((state) => state.currentUser)
  const [showAccessDenied, setShowAccessDenied] = useState(false)

  // Check if user is ADMIN
  useEffect(() => {
    if (!currentUser) {
      navigate('/login', { replace: true })
      return
    }

    if (currentUser.role !== 'ADMIN') {
      setShowAccessDenied(true)
      // Show message briefly, then redirect
      const timer = setTimeout(() => {
        navigate('/dashboard', { replace: true })
      }, 2000)
      return () => clearTimeout(timer)
    }
  }, [currentUser, navigate])

  // If not authenticated or not ADMIN, show access denied or redirect
  if (!currentUser) {
    return null
  }

  if (currentUser.role !== 'ADMIN') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h1>
          <p className="text-gray-600 mb-4">
            You do not have permission to access the Admin section.
          </p>
          {showAccessDenied && (
            <p className="text-sm text-gray-500">Redirecting to dashboard...</p>
          )}
        </div>
      </div>
    )
  }

  // Get current section title
  const currentPath = location.pathname
  const sectionTitle = sectionTitles[currentPath] || 'Admin'

  // Determine active tab based on current path
  const activeTab = adminNavItems.find(
    (item) => currentPath === item.path || currentPath.startsWith(item.path + '/')
  )?.path || '/admin'

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Admin Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Left side: Back to main app link */}
            <div className="flex items-center gap-4">
              <Link to="/dashboard">
                <Button variant="ghost" size="sm" className="gap-2">
                  <ArrowLeft className="h-4 w-4" />
                  Back to Main App
                </Button>
              </Link>
              
              {/* Breadcrumbs */}
              <Breadcrumb>
                <BreadcrumbList>
                  <BreadcrumbItem>
                    <BreadcrumbLink asChild>
                      <Link to="/admin" className="hover:text-foreground">Admin</Link>
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbPage>{sectionTitle}</BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
            </div>

            {/* Right side: Section title */}
            <div>
              <h1 className="text-xl font-semibold text-navy">{sectionTitle}</h1>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Tabs value={activeTab} onValueChange={(value) => navigate(value)}>
            <TabsList className="bg-transparent h-auto p-0 border-b border-gray-200 rounded-none w-full justify-start">
              {adminNavItems.map((item) => {
                const Icon = item.icon
                
                return (
                  <TabsTrigger
                    key={item.path}
                    value={item.path}
                    className="gap-2 rounded-none border-b-2 border-transparent data-[state=active]:border-cyan data-[state=active]:bg-transparent data-[state=active]:text-cyan data-[state=active]:shadow-none text-gray-600 hover:text-gray-900"
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </TabsTrigger>
                )
              })}
            </TabsList>
          </Tabs>
        </div>
      </div>

      {/* Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {children || <Outlet />}
      </div>
    </div>
  )
}

