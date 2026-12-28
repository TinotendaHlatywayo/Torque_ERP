import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AppShell } from '@/components/layout/AppShell'
import { LoadingState, PermissionDeniedState } from '@/components/feedback/StateComponents'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { useMe } from '@/hooks/useMe'
import api from '@/lib/api'
import { apiErrorMessage } from '@/lib/apiErrors'

type BranchSettingsResponse = {
  data: Record<string, unknown>
  allowed_keys: string[]
}

function SettingRow({
  settingKey,
  value,
  canManage,
  onSave,
}: {
  settingKey: string
  value: string
  canManage: boolean
  onSave: (key: string, value: string) => void
}) {
  const [draft, setDraft] = useState(value)

  return (
    <div className="space-y-2">
      <Label htmlFor={`setting-${settingKey}`}>{settingKey}</Label>
      <Input
        id={`setting-${settingKey}`}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        disabled={!canManage}
      />
      {canManage ? (
        <Button variant="outline" size="sm" onClick={() => onSave(settingKey, draft)}>
          Save {settingKey}
        </Button>
      ) : null}
    </div>
  )
}

export default function SettingsPage() {
  const meQuery = useMe()
  const branch = meQuery.data?.branches[0]
  const branchId = branch?.id
  const canView = branch?.permissions.includes('branch.settings.view') ?? false
  const canManage = branch?.permissions.includes('branch.settings.manage') ?? false

  const [feedback, setFeedback] = useState<{ kind: 'error' | 'success'; message: string } | null>(null)

  const query = useQuery({
    queryKey: ['branch-settings', branchId],
    queryFn: async () => {
      const response = await api.get<BranchSettingsResponse>(`/api/branches/${branchId}/settings`)
      return response.data
    },
    enabled: Boolean(branchId && canView),
  })

  if (!meQuery.data) {
    return (
      <AppShell>
        <LoadingState text="Loading branch access..." />
      </AppShell>
    )
  }

  if (!branchId || !canView) {
    return (
      <AppShell>
        <PermissionDeniedState description="Your role does not include permission to view branch settings." />
      </AppShell>
    )
  }

  if (query.isLoading) {
    return (
      <AppShell>
        <LoadingState text="Loading settings..." />
      </AppShell>
    )
  }

  if (query.isError) {
    return (
      <AppShell>
        <LoadingState text={apiErrorMessage(query.error)} />
      </AppShell>
    )
  }

  const settings = query.data
  const values = settings?.data ?? {}

  const handleSave = async (key: string, value: string) => {
    if (!branchId) return
    try {
      await api.patch(`/api/branches/${branchId}/settings`, { key, value })
      await query.refetch()
      setFeedback({ kind: 'success', message: `Saved ${key}.` })
    } catch (error) {
      setFeedback({ kind: 'error', message: apiErrorMessage(error) })
    }
  }

  return (
    <AppShell>
      <div className="space-y-6 pb-12">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">Branch settings</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {branch?.name} — view and manage branch-scoped settings. Changes are recorded in the audit log.
          </p>
        </div>
        {feedback ? (
          <div
            className={
              feedback.kind === 'error'
                ? 'rounded-3xl border border-red-300/60 bg-red-50 p-4 text-sm text-red-700'
                : 'rounded-3xl border border-emerald-300/60 bg-emerald-50 p-4 text-sm text-emerald-700'
            }
          >
            {feedback.message}
          </div>
        ) : null}
        {settings?.allowed_keys?.length ? (
          <div className="rounded-3xl border border-brand-line/70 bg-card p-6 shadow-sm sm:p-8 space-y-6">
            {settings.allowed_keys.map((key) => (
              <SettingRow
                key={key}
                settingKey={key}
                value={String(values[key] ?? '')}
                canManage={canManage}
                onSave={handleSave}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-brand-line/70 bg-card p-6 text-sm text-muted-foreground shadow-sm">
            No settings are available for this branch.
          </div>
        )}
      </div>
    </AppShell>
  )
}
