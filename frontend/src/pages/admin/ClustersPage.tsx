import { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Avatar } from '@/components/ui/avatar'
import { mockApi } from '@/api/mockApi'
import { ClusterModal } from '@/components/admin/ClusterModal'
import { ClusterMembersModal } from '@/components/admin/ClusterMembersModal'
import type { ClusterManagement, ClusterType } from '@/types'
import {
  Plus,
  Edit,
  Users,
  Building2,
} from 'lucide-react'

type TabValue = 'all' | 'sales' | 'collection'

interface Tab {
  value: TabValue
  label: string
}

const tabs: Tab[] = [
  { value: 'all', label: 'All Clusters' },
  { value: 'sales', label: 'Sales Clusters' },
  { value: 'collection', label: 'Collection Clusters' },
]

interface ClusterCardProps {
  cluster: ClusterManagement
  onEdit: (cluster: ClusterManagement) => void
  onManageMembers: (cluster: ClusterManagement) => void
}

function ClusterCard({ cluster, onEdit, onManageMembers }: ClusterCardProps) {
  const { data: members } = useQuery({
    queryKey: ['clusters', cluster.cluster_id, 'members'],
    queryFn: () => mockApi.clusters.getMembers(cluster.cluster_id),
    enabled: !!cluster.cluster_id,
  })

  const firstFiveMembers = (members || []).slice(0, 5)

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-navy mb-2">{cluster.cluster_name}</CardTitle>
            <Badge
              className={
                cluster.cluster_type === 'SALES'
                  ? 'bg-cyan text-white'
                  : 'bg-green text-white'
              }
            >
              {cluster.cluster_type}
            </Badge>
          </div>
          <Badge
            className={
              cluster.is_active
                ? 'bg-green text-white'
                : 'bg-gray-300 text-gray-700'
            }
          >
            {cluster.is_active ? 'Active' : 'Inactive'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Cluster Head */}
          <div className="flex items-center gap-3">
            <Avatar name={cluster.cluster_head_name} />
            <div>
              <div className="text-sm text-gray-600">Cluster Head</div>
              <div className="font-medium text-navy">{cluster.cluster_head_name}</div>
            </div>
          </div>

          {/* Member Count */}
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Users className="h-4 w-4" />
            <span>{cluster.member_count} member{cluster.member_count !== 1 ? 's' : ''}</span>
          </div>

          {/* Member Avatars */}
          {firstFiveMembers.length > 0 && (
            <div className="flex items-center gap-2">
              <div className="flex -space-x-2">
                {firstFiveMembers.map((member) => (
                  <Avatar
                    key={member.user_id}
                    name={member.user_name}
                    className="h-8 w-8 border-2 border-white"
                  />
                ))}
              </div>
              {(members?.length || 0) > 5 && (
                <span className="text-xs text-gray-500">
                  +{(members?.length || 0) - 5} more
                </span>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2 pt-2 border-t border-gray-200">
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => {
                // #region agent log
                fetch('http://127.0.0.1:7242/ingest/7db04c9e-6359-404b-a9b0-69440812acb3',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ClustersPage.tsx:114',message:'Edit button clicked',data:{clusterId:cluster.cluster_id},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
                // #endregion
                onEdit(cluster)
              }}
            >
              <Edit className="h-4 w-4 mr-1" />
              Edit
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => {
                // #region agent log
                fetch('http://127.0.0.1:7242/ingest/7db04c9e-6359-404b-a9b0-69440812acb3',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ClustersPage.tsx:123',message:'Manage Members button clicked',data:{clusterId:cluster.cluster_id},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
                // #endregion
                onManageMembers(cluster)
              }}
            >
              <Users className="h-4 w-4 mr-1" />
              Manage Members
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default function ClustersPage() {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<TabValue>('all')
  const [isClusterModalOpen, setIsClusterModalOpen] = useState(false)
  const [isMembersModalOpen, setIsMembersModalOpen] = useState(false)
  const [selectedCluster, setSelectedCluster] = useState<ClusterManagement | null>(null)

  // Fetch all clusters
  const { data: allClusters, isLoading } = useQuery({
    queryKey: ['clusters'],
    queryFn: () => mockApi.clusters.getAll(),
  })

  // Fetch clusters by type for tabs
  const { data: salesClusters } = useQuery({
    queryKey: ['clusters', 'sales'],
    queryFn: () => mockApi.clusters.getByType('SALES'),
  })

  const { data: collectionClusters } = useQuery({
    queryKey: ['clusters', 'collection'],
    queryFn: () => mockApi.clusters.getByType('COLLECTION'),
  })

  // Get clusters for current tab
  const displayedClusters = useMemo(() => {
    if (!allClusters) return []
    switch (activeTab) {
      case 'sales':
        return salesClusters || []
      case 'collection':
        return collectionClusters || []
      default:
        return allClusters
    }
  }, [activeTab, allClusters, salesClusters, collectionClusters])

  // Calculate summary stats
  const stats = useMemo(() => {
    if (!allClusters) {
      return {
        total: 0,
        sales: 0,
        collection: 0,
      }
    }
    return {
      total: allClusters.length,
      sales: allClusters.filter((c) => c.cluster_type === 'SALES').length,
      collection: allClusters.filter((c) => c.cluster_type === 'COLLECTION').length,
    }
  }, [allClusters])

  const handleAddCluster = () => {
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/7db04c9e-6359-404b-a9b0-69440812acb3',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ClustersPage.tsx:194',message:'handleAddCluster called',data:{timestamp:Date.now()},timestamp:Date.now(),sessionId:'debug-session',runId:'post-fix',hypothesisId:'B'})}).catch(()=>{});
    // #endregion
    setSelectedCluster(null)
    setIsClusterModalOpen(true)
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/7db04c9e-6359-404b-a9b0-69440812acb3',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ClustersPage.tsx:198',message:'handleAddCluster modal state set',data:{isClusterModalOpen:true,selectedCluster:null},timestamp:Date.now(),sessionId:'debug-session',runId:'post-fix',hypothesisId:'B'})}).catch(()=>{});
    // #endregion
  }

  const handleEditCluster = (cluster: ClusterManagement) => {
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/7db04c9e-6359-404b-a9b0-69440812acb3',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ClustersPage.tsx:205',message:'handleEditCluster called',data:{clusterId:cluster.cluster_id,clusterName:cluster.cluster_name},timestamp:Date.now(),sessionId:'debug-session',runId:'post-fix',hypothesisId:'B'})}).catch(()=>{});
    // #endregion
    setSelectedCluster(cluster)
    setIsClusterModalOpen(true)
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/7db04c9e-6359-404b-a9b0-69440812acb3',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ClustersPage.tsx:209',message:'handleEditCluster modal state set',data:{isClusterModalOpen:true,selectedClusterId:cluster.cluster_id},timestamp:Date.now(),sessionId:'debug-session',runId:'post-fix',hypothesisId:'B'})}).catch(()=>{});
    // #endregion
  }

  const handleManageMembers = (cluster: ClusterManagement) => {
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/7db04c9e-6359-404b-a9b0-69440812acb3',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ClustersPage.tsx:216',message:'handleManageMembers called',data:{clusterId:cluster.cluster_id,clusterName:cluster.cluster_name},timestamp:Date.now(),sessionId:'debug-session',runId:'post-fix',hypothesisId:'B'})}).catch(()=>{});
    // #endregion
    setSelectedCluster(cluster)
    setIsMembersModalOpen(true)
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/7db04c9e-6359-404b-a9b0-69440812acb3',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ClustersPage.tsx:220',message:'handleManageMembers modal state set',data:{isMembersModalOpen:true,selectedClusterId:cluster.cluster_id},timestamp:Date.now(),sessionId:'debug-session',runId:'post-fix',hypothesisId:'B'})}).catch(()=>{});
    // #endregion
  }

  const handleModalSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ['clusters'] })
  }

  return (
    <div className="bg-gray-50 p-6 min-h-full">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-navy mb-2">Cluster Management</h1>
            <p className="text-gray-600">Manage sales and collection clusters</p>
          </div>
          <Button
            className="bg-yellow text-navy hover:bg-yellow/90"
            onClick={() => {
              // #region agent log
              fetch('http://127.0.0.1:7242/ingest/7db04c9e-6359-404b-a9b0-69440812acb3',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ClustersPage.tsx:210',message:'Add Cluster button clicked',data:{},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
              // #endregion
              handleAddCluster()
            }}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Cluster
          </Button>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Total Clusters</p>
                  <p className="text-2xl font-bold text-navy">{stats.total}</p>
                </div>
                <Building2 className="h-8 w-8 text-navy/50" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Sales Clusters</p>
                  <p className="text-2xl font-bold text-cyan">{stats.sales}</p>
                </div>
                <Building2 className="h-8 w-8 text-cyan/50" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Collection Clusters</p>
                  <p className="text-2xl font-bold text-green">{stats.collection}</p>
                </div>
                <Building2 className="h-8 w-8 text-green/50" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Card>
          <div className="border-b-2 border-gray-200 bg-gray-50">
            <div className="flex items-center gap-1 px-6 overflow-x-auto min-h-[60px]">
              {tabs.map((tab) => {
                const isActive = activeTab === tab.value
                return (
                  <button
                    key={tab.value}
                    onClick={() => setActiveTab(tab.value)}
                    className={`
                      flex items-center gap-2 px-5 py-4 border-b-2 transition-all whitespace-nowrap text-sm font-medium
                      ${isActive
                        ? 'border-cyan text-cyan font-bold bg-white shadow-sm'
                        : 'border-transparent text-gray-700 hover:text-cyan hover:border-gray-300 hover:bg-white'
                      }
                    `}
                  >
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
          <CardContent className="pt-6">
            {isLoading ? (
              <div className="text-center py-12">
                <p className="text-gray-600">Loading clusters...</p>
              </div>
            ) : displayedClusters.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {displayedClusters.map((cluster) => (
                  <ClusterCard
                    key={cluster.cluster_id}
                    cluster={cluster}
                    onEdit={handleEditCluster}
                    onManageMembers={handleManageMembers}
                  />
                ))}
              </div>
            ) : (
              /* Empty State */
              <div className="text-center py-12">
                <Building2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 mb-4">
                  No clusters of this type
                </p>
                <Button
                  className="bg-yellow text-navy hover:bg-yellow/90"
                  onClick={() => {
                    // #region agent log
                    fetch('http://127.0.0.1:7242/ingest/7db04c9e-6359-404b-a9b0-69440812acb3',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ClustersPage.tsx:303',message:'Create Cluster button clicked (empty state)',data:{},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
                    // #endregion
                    handleAddCluster()
                  }}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create Cluster
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Modals */}
      {/* #region agent log */}
      {(() => {
        fetch('http://127.0.0.1:7242/ingest/7db04c9e-6359-404b-a9b0-69440812acb3',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ClustersPage.tsx:363',message:'Rendering modals section',data:{isClusterModalOpen,isMembersModalOpen,selectedClusterId:selectedCluster?.cluster_id},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'E'})}).catch(()=>{});
        return null;
      })()}
      {/* #endregion */}
      <ClusterModal
        isOpen={isClusterModalOpen}
        onClose={() => {
          // #region agent log
          fetch('http://127.0.0.1:7242/ingest/7db04c9e-6359-404b-a9b0-69440812acb3',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ClustersPage.tsx:371',message:'ClusterModal onClose called',data:{},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'C'})}).catch(()=>{});
          // #endregion
          setIsClusterModalOpen(false)
          setSelectedCluster(null)
        }}
        cluster={selectedCluster || undefined}
        onSuccess={() => {
          // #region agent log
          fetch('http://127.0.0.1:7242/ingest/7db04c9e-6359-404b-a9b0-69440812acb3',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ClustersPage.tsx:377',message:'ClusterModal onSuccess called',data:{},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'C'})}).catch(()=>{});
          // #endregion
          handleModalSuccess()
          setIsClusterModalOpen(false)
          setSelectedCluster(null)
        }}
      />

      {selectedCluster && (
        <ClusterMembersModal
          isOpen={isMembersModalOpen}
          onClose={() => {
            // #region agent log
            fetch('http://127.0.0.1:7242/ingest/7db04c9e-6359-404b-a9b0-69440812acb3',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'ClustersPage.tsx:373',message:'ClusterMembersModal onClose called',data:{},timestamp:Date.now(),sessionId:'debug-session',runId:'post-fix',hypothesisId:'C'})}).catch(()=>{});
            // #endregion
            setIsMembersModalOpen(false)
            setSelectedCluster(null)
          }}
          cluster={selectedCluster}
        />
      )}
    </div>
  )
}

