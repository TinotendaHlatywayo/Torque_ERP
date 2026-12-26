import { useCallback, useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState, ErrorState, LoadingState, PermissionDeniedState } from '@/components/feedback/StateComponents'
import { useMe } from '@/hooks/useMe'
import api from '@/lib/api'
import { apiErrorMessage } from '@/lib/apiErrors'
import {
  discardOfflineOperation,
  flushOfflineQueue,
  getDeviceId,
  getOutbox,
  OFFLINE_CHANGED_EVENT,
  retryOfflineOperation,
  SYNC_COMPLETE_EVENT,
  type QueuedOperation,
} from '@/lib/offlineEngine'

export default function SyncCenterPage() {
  const queryClient = useQueryClient()
  const meQuery = useMe()
  const branch = meQuery.data?.branches[0]
  const branchId = branch?.id
  const [deviceId, setDeviceId] = useState(getDeviceId)
  const [online, setOnline] = useState(navigator.onLine)
  const [localOutbox, setLocalOutbox] = useState<QueuedOperation[]>(getOutbox)
  const [syncing, setSyncing] = useState(false)

  const refreshOutbox = useCallback(() => setLocalOutbox(getOutbox()), [])

  const runSync = useCallback(async () => {
    if (!online) {
      toast.info('You are offline', { description: 'Queued operations will sync automatically when the connection returns.' })
      return
    }
    setSyncing(true)
    try {
      const result = await flushOfflineQueue(api)
      refreshOutbox()
      if (result.synced > 0) {
        toast.success(`Synced ${result.synced} offline operation${result.synced === 1 ? '' : 's'}`)
      } else if (result.failed > 0) {
        toast.error(`${result.failed} operation${result.failed === 1 ? '' : 's'} could not be synced`)
      } else {
        toast.info('Everything is up to date')
      }
      await queryClient.invalidateQueries({ queryKey: ['sync-status', branchId, deviceId] })
    } catch (error) {
      toast.error('Sync failed', { description: apiErrorMessage(error) })
    } finally {
      setSyncing(false)
    }
  }, [branchId, deviceId, online, queryClient, refreshOutbox])

  useEffect(() => {
    const handleOnline = () => setOnline(true)
    const handleOffline = () => setOnline(false)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    window.addEventListener(OFFLINE_CHANGED_EVENT, refreshOutbox)
    window.addEventListener(SYNC_COMPLETE_EVENT, refreshOutbox)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener(OFFLINE_CHANGED_EVENT, refreshOutbox)
      window.removeEventListener(SYNC_COMPLETE_EVENT, refreshOutbox)
    }
  }, [refreshOutbox])

  const statusQuery = useQuery({
    queryKey: ['sync-status', branchId, deviceId],
    queryFn: async () => {
      const response = await api.get(`/api/branches/${branchId}/sync/status`, {
        params: { device_id: deviceId },
      })
      return response.data.data as Array<{
        operation_id: string
        operation_type: string
        status: string
        client_time: string | null
        server_time: string | null
        attempt_count: number
        error: string | null
        created_at: string | null
      }>
    },
    enabled: Boolean(branchId && online),
    refetchInterval: 10000,
  })

  if (!meQuery.data) {
    return (
      <AppShell>
        <LoadingState text="Loading branch access..." />
      </AppShell>
    )
  }

  if (!branch) {
    return (
      <AppShell>
        <PermissionDeniedState
          title="No branch membership"
          description="Your account is active but is not assigned to a branch. Ask a platform administrator for access."
        />
      </AppShell>
    )
  }

  const operations = statusQuery.data ?? []
  const queuedCount = localOutbox.filter((op) => op.status === 'queued' || op.status === 'uploading').length
  const lastSync = operations
    .map((op) => op.server_time)
    .filter(Boolean)
    .sort()
    .pop()

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Sync Center</h1>
            <p className="text-muted-foreground">{branch.name} ({branch.code}) — offline queue and device sync status</p>
          </div>
          <Button onClick={() => void runSync()} disabled={syncing || !online}>
            {syncing ? 'Syncing...' : 'Sync now'}
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader><CardTitle className="text-base">Connection</CardTitle></CardHeader>
            <CardContent>{online ? 'Online — auto-sync active' : 'Offline — saving on this device'}</CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base">Pending on this device</CardTitle></CardHeader>
            <CardContent>{queuedCount}</CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base">Last successful sync</CardTitle></CardHeader>
            <CardContent>{lastSync ?? 'Never'}</CardContent>
          </Card>
        </div>

        {localOutbox.length > 0 ? (
          <Card>
            <CardHeader><CardTitle className="text-base">Local offline queue</CardTitle></CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b text-muted-foreground">
                    <tr>
                      <th className="py-3 pr-4 font-medium" scope="col">Operation</th>
                      <th className="py-3 pr-4 font-medium" scope="col">Type</th>
                      <th className="py-3 pr-4 font-medium" scope="col">Status</th>
                      <th className="py-3 pr-4 font-medium" scope="col">Queued</th>
                      <th className="py-3 pr-4 font-medium" scope="col">Error</th>
                      <th className="py-3 font-medium" scope="col">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {localOutbox.map((operation) => (
                      <tr key={operation.operationId} className="border-b last:border-0">
                        <td className="py-3 pr-4">{operation.operationId}</td>
                        <td className="py-3 pr-4">{operation.operationType}</td>
                        <td className="py-3 pr-4">{operation.status}</td>
                        <td className="py-3 pr-4">{new Date(operation.queuedAt).toLocaleString()}</td>
                        <td className="py-3 pr-4">{operation.lastError ?? '-'}</td>
                        <td className="py-3">
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" disabled={!online || syncing} onClick={() => void retryOfflineOperation(api, operation.operationId).then(() => { refreshOutbox(); void queryClient.invalidateQueries({ queryKey: ['sync-status', branchId, deviceId] }) })}>Retry</Button>
                            <Button size="sm" variant="ghost" onClick={() => { discardOfflineOperation(operation.operationId); refreshOutbox() }}>Discard</Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Device</CardTitle>
          </CardHeader>
          <CardContent>
            <label className="mb-2 block text-sm font-medium" htmlFor="device-id">Device ID</label>
            <input
              id="device-id"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={deviceId}
              onChange={(event) => setDeviceId(event.target.value)}
            />
          </CardContent>
        </Card>

        {statusQuery.isLoading && online && <LoadingState text="Loading sync status..." />}
        {statusQuery.isError && online && (
          <ErrorState
            title="Sync status could not be loaded"
            description={apiErrorMessage(statusQuery.error)}
            retry={() => void statusQuery.refetch()}
          />
        )}

        {operations.length === 0 && !statusQuery.isLoading && (
          <EmptyState title="No server operations" description="Synced operations will appear here." />
        )}

        {operations.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Synced operations</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b text-muted-foreground">
                    <tr>
                      <th className="py-3 pr-4 font-medium" scope="col">Operation</th>
                      <th className="py-3 pr-4 font-medium" scope="col">Type</th>
                      <th className="py-3 pr-4 font-medium" scope="col">Status</th>
                      <th className="py-3 pr-4 font-medium" scope="col">Client time</th>
                      <th className="py-3 font-medium" scope="col">Error</th>
                    </tr>
                  </thead>
                  <tbody>
                    {operations.map((operation) => (
                      <tr key={operation.operation_id} className="border-b last:border-0">
                        <td className="py-3 pr-4">{operation.operation_id}</td>
                        <td className="py-3 pr-4">{operation.operation_type}</td>
                        <td className="py-3 pr-4">{operation.status}</td>
                        <td className="py-3 pr-4">{operation.client_time ?? '-'}</td>
                        <td className="py-3">{operation.error ?? '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppShell>
  )
}
