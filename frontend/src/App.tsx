import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import LoginPage from '@/pages/LoginPage'
import DashboardPage from '@/pages/DashboardPage'
import WorklistPage from '@/pages/WorklistPage'
import AccountDetailPage from '@/pages/AccountDetailPage'
import TargetDashboardPage from '@/pages/targets/TargetDashboardPage'
import TargetListPage from '@/pages/targets/TargetListPage'
import TargetUploadPage from '@/pages/targets/TargetUploadPage'
import TargetAchievementPage from '@/pages/targets/TargetAchievementPage'
import AdminDashboardPage from '@/pages/admin/AdminDashboardPage'
import UsersPage from '@/pages/admin/UsersPage'
import UserActivityLogTestPage from '@/pages/admin/UserActivityLogTestPage'
import TeamsPage from '@/pages/admin/TeamsPage'
import ClustersPage from '@/pages/admin/ClustersPage'
import SettingsPage from '@/pages/admin/SettingsPage'
import AuditLogPage from '@/pages/admin/AuditLogPage'
import ApprovalsPage from '@/pages/ApprovalsPage'
import TeamPage from '@/pages/TeamPage'
import ClusterPage from '@/pages/ClusterPage'
import SubordinatesPage from '@/pages/SubordinatesPage'
import RequestsPage from '@/pages/RequestsPage'
import { lazy, Suspense } from 'react'

const ChatPage = lazy(() => import('@/pages/ChatPage'))
import ReportsPage from '@/pages/ReportsPage'
import AccountsPage from '@/pages/AccountsPage'
import RequestQueuePage from '@/pages/RequestQueuePage'
import PortfolioDashboardPage from '@/pages/management/PortfolioDashboardPage'
import CollectionPerformanceDashboardPage from '@/pages/management/CollectionPerformanceDashboardPage'
import BillingOperationsDashboardPage from '@/pages/management/BillingOperationsDashboardPage'
import BillingRequestQueuePage from '@/pages/billing/BillingRequestQueuePage'
import MyBillingRequestsPage from '@/pages/MyBillingRequestsPage'
import AccountManagerDashboardPage from '@/pages/AccountManagerDashboardPage'
import CollectionAssistantDashboardPage from '@/pages/dashboards/CollectionAssistantDashboardPage'
import BillingAnalystDashboardPage from '@/pages/dashboards/BillingAnalystDashboardPage'
import AccountAssignmentPage from '@/pages/analyst/AccountAssignmentPage'
import MyAssistantsPage from '@/pages/analyst/MyAssistantsPage'
import DailyTimeLogPage from '@/pages/assistant/DailyTimeLogPage'
import WeeklyTimeSummaryPage from '@/pages/assistant/WeeklyTimeSummaryPage'
import TeamTimeLogPage from '@/pages/lead/TeamTimeLogPage'
import AnalystAssignmentPage from '@/pages/lead/AnalystAssignmentPage'
import { AppShell } from '@/components/layout/AppShell'
import { AdminGuard } from '@/components/admin/AdminGuard'
import { useAuthStore } from '@/store/authStore'
import type { UserRole } from '@/types'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const currentUser = useAuthStore((state) => state.currentUser)
  
  if (!currentUser) {
    return <Navigate to="/login" replace />
  }
  
  return <>{children}</>
}

function RoleProtectedRoute({ 
  children, 
  allowedRoles 
}: { 
  children: React.ReactNode
  allowedRoles: UserRole[]
}) {
  const currentUser = useAuthStore((state) => state.currentUser)
  
  if (!currentUser) {
    return <Navigate to="/login" replace />
  }
  
  if (!allowedRoles.includes(currentUser.role)) {
    return <Navigate to="/dashboard" replace />
  }
  
  return <>{children}</>
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <AppShell>
                <DashboardPage />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/account-manager-dashboard"
          element={
            <RoleProtectedRoute allowedRoles={['ACCOUNT_MANAGER']}>
              <AppShell>
                <AccountManagerDashboardPage />
              </AppShell>
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/collection-assistant-dashboard"
          element={
            <RoleProtectedRoute allowedRoles={['COLLECTION_ASSISTANT']}>
              <AppShell>
                <CollectionAssistantDashboardPage />
              </AppShell>
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/billing-analyst-dashboard"
          element={
            <RoleProtectedRoute allowedRoles={['BILLING_ANALYST']}>
              <AppShell>
                <BillingAnalystDashboardPage />
              </AppShell>
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/assistant/time-log"
          element={
            <RoleProtectedRoute allowedRoles={['COLLECTION_ASSISTANT']}>
              <AppShell>
                <DailyTimeLogPage />
              </AppShell>
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/assistant/weekly-summary"
          element={
            <RoleProtectedRoute allowedRoles={['COLLECTION_ASSISTANT']}>
              <AppShell>
                <WeeklyTimeSummaryPage />
              </AppShell>
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/worklist"
          element={
            <ProtectedRoute>
              <AppShell>
                <WorklistPage />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/account-assignments"
          element={
            <RoleProtectedRoute allowedRoles={['ANALYST']}>
              <AppShell>
                <AccountAssignmentPage />
              </AppShell>
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/my-assistants"
          element={
            <RoleProtectedRoute allowedRoles={['ANALYST']}>
              <AppShell>
                <MyAssistantsPage />
              </AppShell>
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/accounts/:faid"
          element={
            <ProtectedRoute>
              <AppShell>
                <AccountDetailPage />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/approvals"
          element={
            <RoleProtectedRoute allowedRoles={['LEAD', 'COLLECTION_CLUSTER_HEAD']}>
              <AppShell>
                <ApprovalsPage />
              </AppShell>
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/team"
          element={
            <RoleProtectedRoute allowedRoles={['MANAGEMENT', 'SALES_CLUSTER_HEAD', 'COLLECTION_CLUSTER_HEAD', 'INDUSTRY_HEAD', 'LEAD']}>
              <AppShell>
                <TeamPage />
              </AppShell>
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/lead/team-time-logs"
          element={
            <RoleProtectedRoute allowedRoles={['LEAD']}>
              <AppShell>
                <TeamTimeLogPage />
              </AppShell>
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/lead/analyst-assignments"
          element={
            <RoleProtectedRoute allowedRoles={['LEAD']}>
              <AppShell>
                <AnalystAssignmentPage />
              </AppShell>
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/cluster"
          element={
            <RoleProtectedRoute allowedRoles={['MANAGEMENT', 'SALES_CLUSTER_HEAD', 'COLLECTION_CLUSTER_HEAD']}>
              <AppShell>
                <ClusterPage />
              </AppShell>
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/subordinates"
          element={
            <RoleProtectedRoute allowedRoles={['MANAGEMENT', 'SALES_CLUSTER_HEAD', 'COLLECTION_CLUSTER_HEAD']}>
              <AppShell>
                <SubordinatesPage />
              </AppShell>
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/requests"
          element={
            <ProtectedRoute>
              <AppShell>
                <RequestsPage />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/chat"
          element={
            <ProtectedRoute>
              <AppShell>
                <Suspense fallback={<div className="p-6">Loading chat...</div>}>
                  <ChatPage />
                </Suspense>
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports"
          element={
            <RoleProtectedRoute allowedRoles={['ADMIN', 'MANAGEMENT']}>
              <AppShell>
                <ReportsPage />
              </AppShell>
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/accounts"
          element={
            <RoleProtectedRoute allowedRoles={['ADMIN', 'MANAGEMENT']}>
              <AppShell>
                <AccountsPage />
              </AppShell>
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/portfolio-dashboard"
          element={
            <RoleProtectedRoute allowedRoles={['MANAGEMENT']}>
              <AppShell>
                <PortfolioDashboardPage />
              </AppShell>
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/collection-performance-dashboard"
          element={
            <RoleProtectedRoute allowedRoles={['MANAGEMENT']}>
              <AppShell>
                <CollectionPerformanceDashboardPage />
              </AppShell>
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/billing-operations-dashboard"
          element={
            <RoleProtectedRoute allowedRoles={['MANAGEMENT']}>
              <AppShell>
                <BillingOperationsDashboardPage />
              </AppShell>
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/request-queue"
          element={
            <RoleProtectedRoute allowedRoles={['ADMIN']}>
              <AppShell>
                <RequestQueuePage />
              </AppShell>
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/billing/requests"
          element={
            <RoleProtectedRoute allowedRoles={['BILLING_ANALYST']}>
              <AppShell>
                <BillingRequestQueuePage />
              </AppShell>
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/my-billing-requests"
          element={
            <RoleProtectedRoute allowedRoles={['ACCOUNT_MANAGER', 'ANALYST', 'COLLECTION_ASSISTANT', 'LEAD', 'INDUSTRY_HEAD']}>
              <AppShell>
                <MyBillingRequestsPage />
              </AppShell>
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/targets"
          element={
            <RoleProtectedRoute allowedRoles={['ADMIN', 'COLLECTION_STRATEGIST']}>
              <AppShell>
                <TargetDashboardPage />
              </AppShell>
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/targets/list"
          element={
            <RoleProtectedRoute allowedRoles={['ADMIN', 'COLLECTION_STRATEGIST']}>
              <AppShell>
                <TargetListPage />
              </AppShell>
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/targets/upload"
          element={
            <RoleProtectedRoute allowedRoles={['ADMIN', 'COLLECTION_STRATEGIST']}>
              <AppShell>
                <TargetUploadPage />
              </AppShell>
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/targets/achievement"
          element={
            <RoleProtectedRoute allowedRoles={['ADMIN', 'COLLECTION_STRATEGIST']}>
              <AppShell>
                <TargetAchievementPage />
              </AppShell>
            </RoleProtectedRoute>
          }
        />
        <Route
          path="/admin/*"
          element={
            <ProtectedRoute>
              <AdminGuard>
                <AppShell>
                  <Routes>
                    <Route path="" element={<AdminDashboardPage />} />
                    <Route path="users" element={<UsersPage />} />
                    <Route path="users/activity-log-test" element={<UserActivityLogTestPage />} />
                    <Route path="teams" element={<TeamsPage />} />
                    <Route path="clusters" element={<ClustersPage />} />
                    <Route path="settings" element={<SettingsPage />} />
                    <Route path="audit-log" element={<AuditLogPage />} />
                  </Routes>
                </AppShell>
              </AdminGuard>
            </ProtectedRoute>
          }
        />
        <Route path="/" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App

