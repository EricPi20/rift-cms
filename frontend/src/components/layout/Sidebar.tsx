import { Link, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { useAuthStore } from '@/store/authStore'
import type { UserRole } from '@/types'
import { 
  LayoutDashboard, 
  ListChecks, 
  FileText, 
  MessageSquare,
  Users,
  CheckCircle2,
  Building2,
  UserCog,
  BarChart3,
  FolderKanban,
  Target,
  Upload,
  FileBarChart,
  UserPlus,
  Settings,
  FileSearch,
  Shield,
  ChevronDown,
  ChevronRight,
  Activity,
  Calendar,
  Clock
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface NavItem {
  label: string
  icon: React.ComponentType<{ className?: string }>
  path: string
  roles: UserRole[]
  badge?: number
}

const navItems: NavItem[] = [
  {
    label: 'Portfolio Dashboard',
    icon: BarChart3,
    path: '/portfolio-dashboard',
    roles: ['MANAGEMENT'],
  },
  {
    label: 'Collection Performance',
    icon: Activity,
    path: '/collection-performance-dashboard',
    roles: ['MANAGEMENT'],
  },
  {
    label: 'Billing Operations Dashboard',
    icon: FileBarChart,
    path: '/billing-operations-dashboard',
    roles: ['MANAGEMENT'],
  },
  {
    label: 'Dashboard',
    icon: LayoutDashboard,
    path: '/dashboard',
    roles: ['ADMIN', 'COLLECTION_STRATEGIST', 'SALES_CLUSTER_HEAD', 'COLLECTION_CLUSTER_HEAD', 'INDUSTRY_HEAD', 'LEAD', 'ACCOUNT_MANAGER', 'ANALYST', 'BILLING_ANALYST', 'COLLECTION_ASSISTANT'],
  },
  {
    label: 'Worklist',
    icon: ListChecks,
    path: '/worklist',
    roles: ['ADMIN', 'MANAGEMENT', 'SALES_CLUSTER_HEAD', 'COLLECTION_CLUSTER_HEAD', 'INDUSTRY_HEAD', 'LEAD', 'ACCOUNT_MANAGER', 'ANALYST'],
  },
  {
    label: 'Account Assignments',
    icon: UserPlus,
    path: '/account-assignments',
    roles: ['ANALYST'],
  },
  {
    label: 'My Assistants',
    icon: Users,
    path: '/my-assistants',
    roles: ['ANALYST'],
  },
  {
    label: 'Requests',
    icon: FileText,
    path: '/requests',
    roles: ['ADMIN', 'MANAGEMENT', 'SALES_CLUSTER_HEAD', 'COLLECTION_CLUSTER_HEAD', 'INDUSTRY_HEAD'],
    badge: 3, // TODO: Get from actual data
  },
  {
    label: 'AI Chat',
    icon: MessageSquare,
    path: '/ai-chat',
    roles: ['ADMIN', 'MANAGEMENT', 'COLLECTION_STRATEGIST', 'SALES_CLUSTER_HEAD', 'COLLECTION_CLUSTER_HEAD', 'INDUSTRY_HEAD', 'LEAD', 'ACCOUNT_MANAGER', 'ANALYST', 'COLLECTION_ASSISTANT'],
  },
  {
    label: 'Messages',
    icon: MessageSquare,
    path: '/chat',
    roles: ['ADMIN', 'MANAGEMENT', 'SALES_CLUSTER_HEAD', 'COLLECTION_CLUSTER_HEAD', 'INDUSTRY_HEAD', 'LEAD', 'ACCOUNT_MANAGER', 'ANALYST', 'COLLECTION_ASSISTANT'],
    // TODO: Add unread badge count
  },
  {
    label: 'Time Log',
    icon: Clock,
    path: '/assistant/time-log',
    roles: ['COLLECTION_ASSISTANT'],
  },
  {
    label: 'Team',
    icon: Users,
    path: '/team',
    roles: ['MANAGEMENT', 'SALES_CLUSTER_HEAD', 'COLLECTION_CLUSTER_HEAD', 'INDUSTRY_HEAD', 'LEAD'],
  },
  {
    label: 'Team Time Logs',
    icon: Clock,
    path: '/lead/team-time-logs',
    roles: ['LEAD'],
  },
  {
    label: 'Analyst Assignments',
    icon: UserPlus,
    path: '/lead/analyst-assignments',
    roles: ['LEAD'],
  },
  {
    label: 'Approvals',
    icon: CheckCircle2,
    path: '/approvals',
    roles: ['ADMIN', 'MANAGEMENT', 'SALES_CLUSTER_HEAD', 'COLLECTION_CLUSTER_HEAD', 'INDUSTRY_HEAD', 'LEAD'],
    badge: 5, // TODO: Get from actual data
  },
  {
    label: 'Target Management',
    icon: Target,
    path: '/targets',
    roles: ['ADMIN', 'COLLECTION_STRATEGIST'],
  },
  {
    label: 'Upload Targets',
    icon: Upload,
    path: '/targets/upload',
    roles: ['ADMIN', 'COLLECTION_STRATEGIST'],
  },
  {
    label: 'Target Achievement',
    icon: FileBarChart,
    path: '/targets/achievement',
    roles: ['ADMIN', 'COLLECTION_STRATEGIST'],
  },
  {
    label: 'Billing Requests',
    icon: FolderKanban,
    path: '/billing/requests',
    roles: ['BILLING_ANALYST'],
    badge: 0, // TODO: Get pending count from API
  },
  {
    label: 'My Requests',
    icon: FileText,
    path: '/my-billing-requests',
    roles: ['ACCOUNT_MANAGER', 'ANALYST', 'COLLECTION_ASSISTANT', 'LEAD', 'INDUSTRY_HEAD'],
  },
  {
    label: 'Request Queue',
    icon: FolderKanban,
    path: '/request-queue',
    roles: ['ADMIN'],
  },
  {
    label: 'Cluster Overview',
    icon: Building2,
    path: '/cluster',
    roles: ['MANAGEMENT', 'SALES_CLUSTER_HEAD', 'COLLECTION_CLUSTER_HEAD'],
  },
  {
    label: 'Subordinates',
    icon: Users,
    path: '/subordinates',
    roles: ['MANAGEMENT', 'SALES_CLUSTER_HEAD', 'COLLECTION_CLUSTER_HEAD'],
  },
  {
    label: 'Reports',
    icon: BarChart3,
    path: '/reports',
    roles: ['ADMIN', 'MANAGEMENT'],
  },
  {
    label: 'All Accounts',
    icon: Building2,
    path: '/accounts',
    roles: ['ADMIN', 'MANAGEMENT'],
  },
  {
    label: 'My Assigned Accounts',
    icon: ListChecks,
    path: '/worklist',
    roles: ['COLLECTION_ASSISTANT'],
  },
  {
    label: 'Activities',
    icon: Activity,
    path: '/activities',
    roles: ['COLLECTION_ASSISTANT'],
  },
  {
    label: 'PTPs',
    icon: Calendar,
    path: '/ptps',
    roles: ['COLLECTION_ASSISTANT'],
  },
]

const adminNavItems: NavItem[] = [
  {
    label: 'Dashboard',
    icon: LayoutDashboard,
    path: '/admin',
    roles: ['ADMIN'],
  },
  {
    label: 'Users',
    icon: UserCog,
    path: '/admin/users',
    roles: ['ADMIN'],
  },
  {
    label: 'Teams',
    icon: UserPlus,
    path: '/admin/teams',
    roles: ['ADMIN'],
  },
  {
    label: 'Clusters',
    icon: Building2,
    path: '/admin/clusters',
    roles: ['ADMIN'],
  },
  {
    label: 'Settings',
    icon: Settings,
    path: '/admin/settings',
    roles: ['ADMIN'],
  },
  {
    label: 'Audit Log',
    icon: FileSearch,
    path: '/admin/audit-log',
    roles: ['ADMIN'],
  },
]

interface SidebarProps {
  onClose?: () => void
}

export function Sidebar({ onClose }: SidebarProps) {
  const currentUser = useAuthStore((state) => state.currentUser)
  const location = useLocation()
  const [isAdminSectionOpen, setIsAdminSectionOpen] = useState(() => {
    // Auto-expand if user is on an admin page
    return location.pathname.startsWith('/admin')
  })

  if (!currentUser) {
    return null
  }

  const isAdmin = currentUser.role === 'ADMIN'
  
  // Filter regular nav items - exclude admin-specific items for ADMIN users
  // since they're now in the Administration section
  const visibleItems = navItems.filter((item) => {
    if (!item.roles.includes(currentUser.role)) {
      return false
    }
    // For ADMIN users, exclude items that are admin-specific (they're in adminNavItems)
    if (isAdmin && item.path.startsWith('/admin')) {
      return false
    }
    return true
  })

  const visibleAdminItems = isAdmin 
    ? adminNavItems.filter((item) => item.roles.includes(currentUser.role))
    : []

  // Auto-expand admin section when on admin pages
  useEffect(() => {
    if (isAdmin && location.pathname.startsWith('/admin')) {
      setIsAdminSectionOpen(true)
    }
  }, [location.pathname, isAdmin])

  const renderNavItem = (item: NavItem) => {
    const Icon = item.icon
    
    // For Account Managers, route Dashboard to their specific dashboard
    // For Collection Assistants, route Dashboard to their specific dashboard
    let navPath = item.path
    if (item.path === '/dashboard' && currentUser.role === 'ACCOUNT_MANAGER') {
      navPath = '/account-manager-dashboard'
    } else if (item.path === '/dashboard' && currentUser.role === 'COLLECTION_ASSISTANT') {
      navPath = '/collection-assistant-dashboard'
    }
    
    const isActive = location.pathname === navPath || location.pathname.startsWith(navPath + '/')
    
    return (
      <li key={item.path}>
        <Link
          to={navPath}
          onClick={() => {
            // Close sidebar on mobile when navigating
            if (window.innerWidth < 1024 && onClose) {
              onClose()
            }
          }}
          className={cn(
            'flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors relative',
            'hover:bg-navy/80',
            isActive 
              ? 'bg-navy/60 text-yellow' 
              : 'text-white/90 hover:text-white'
          )}
        >
          {/* Active indicator - yellow left border */}
          {isActive && (
            <span className="absolute left-0 top-0 bottom-0 w-1 bg-yellow rounded-r" />
          )}
          
          <Icon className="h-5 w-5 shrink-0" />
          <span className="flex-1">{item.label}</span>
          
          {item.badge !== undefined && item.badge > 0 && (
            <span className="bg-yellow text-navy text-xs font-semibold px-2 py-0.5 rounded-full min-w-[20px] text-center">
              {item.badge}
            </span>
          )}
        </Link>
      </li>
    )
  }

  return (
    <aside className="w-64 h-full bg-navy text-white flex flex-col shrink-0">
      {/* Logo */}
      <div className="h-16 flex items-center justify-center border-b border-navy/20 px-4">
        <h1 className="text-xl font-bold text-yellow">RIFT</h1>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4">
        <ul className="space-y-1 px-2">
          {visibleItems.map(renderNavItem)}
        </ul>

        {/* Admin Section */}
        {isAdmin && visibleAdminItems.length > 0 && (
          <>
            {/* Divider */}
            <div className="my-2 mx-2 border-t border-navy/30" />
            
            {/* Admin Section Container */}
            <div className="px-2 pb-2">
              <div className="bg-navy/40 rounded-md overflow-hidden">
                {/* Admin Section Header */}
                <button
                  onClick={() => setIsAdminSectionOpen(!isAdminSectionOpen)}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-colors',
                    'hover:bg-navy/60 text-white'
                  )}
                >
                  <Shield className="h-5 w-5 shrink-0" />
                  <span className="flex-1 text-left">Administration</span>
                  {isAdminSectionOpen ? (
                    <ChevronDown className="h-4 w-4 shrink-0" />
                  ) : (
                    <ChevronRight className="h-4 w-4 shrink-0" />
                  )}
                </button>

                {/* Admin Submenu */}
                {isAdminSectionOpen && (
                  <ul className="space-y-0.5 pb-1">
                    {visibleAdminItems.map((item) => {
                      const Icon = item.icon
                      const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/')
                      
                      return (
                        <li key={item.path}>
                          <Link
                            to={item.path}
                            onClick={() => {
                              // Close sidebar on mobile when navigating
                              if (window.innerWidth < 1024 && onClose) {
                                onClose()
                              }
                            }}
                            className={cn(
                              'flex items-center gap-3 px-3 py-2 ml-3 mr-1 rounded-md text-sm font-medium transition-colors relative',
                              'hover:bg-navy/50',
                              isActive 
                                ? 'bg-navy/30 text-yellow' 
                                : 'text-white/80 hover:text-white'
                            )}
                          >
                            {/* Active indicator - yellow left border */}
                            {isActive && (
                              <span className="absolute left-0 top-0 bottom-0 w-1 bg-yellow rounded-r" />
                            )}
                            
                            <Icon className="h-4 w-4 shrink-0" />
                            <span className="flex-1">{item.label}</span>
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            </div>
          </>
        )}
      </nav>

      {/* Footer */}
      <div className="border-t border-navy/20 px-4 py-3">
        <div className="text-xs text-white/60">
          <div className="font-medium text-white/80">{currentUser.name}</div>
          <div className="mt-0.5">{currentUser.role.replace(/_/g, ' ')}</div>
        </div>
      </div>
    </aside>
  )
}

