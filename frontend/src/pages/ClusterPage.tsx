import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function ClusterPage() {
  return (
    <div className="bg-gray-50 p-6 min-h-full">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-navy mb-2">Cluster Overview</h1>
          <p className="text-gray-600">View cluster performance and hierarchy</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Cluster Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">
              Cluster overview page is under development. This page will show:
            </p>
            <ul className="list-disc list-inside mt-4 space-y-2 text-gray-600">
              <li>Cluster hierarchy and structure</li>
              <li>Cluster performance metrics</li>
              <li>Subordinate teams and leads</li>
              <li>Collection statistics by cluster</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

