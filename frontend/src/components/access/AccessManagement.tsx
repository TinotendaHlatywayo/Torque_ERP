import { useEffect, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import api from '@/lib/api'
import { apiErrorMessage } from '@/lib/apiErrors'
import type { Membership, PermissionOption, RoleOption } from '@/lib/access'

type PermissionChecklistProps = {
  permissions: PermissionOption[]
  selected: string[]
  onToggle: (permission: string) => void
  disabled?: boolean
}

function groupPermissions(permissions: PermissionOption[]): Record<string, PermissionOption[]> {
  const groups: Record<string, PermissionOption[]> = {}

  for (const permission of permissions) {
    const section = permission.name.split('.')[1] ?? 'general'
    const label = section.charAt(0).toUpperCase() + section.slice(1).replace(/_/g, ' ')
    groups[label] = [...(groups[label] ?? []), permission]
  }

  return Object.fromEntries(Object.entries(groups).sort(([a], [b]) => a.localeCompare(b)))
}

export function PermissionChecklist({ permissions, selected, onToggle, disabled = false }: PermissionChecklistProps) {
  const groups = groupPermissions(permissions)

  return (
    <div className="max-h-[45vh] space-y-4 overflow-y-auto rounded-lg border p-3">
      {Object.entries(groups).map(([group, items]) => (
        <fieldset key={group}>
          <legend className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">{group}</legend>
          <div className="grid gap-1 sm:grid-cols-2">
            {items.map((permission) => (
              <label key={permission.name} className="flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4"
                  checked={selected.includes(permission.name)}
                  onChange={() => onToggle(permission.name)}
                  disabled={disabled}
                />
                <span className="min-w-0">{permission.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  )
}

type RoleCataloguePanelProps = {
  branchId: string
  roles: RoleOption[]
  permissions: PermissionOption[]
  canManage: boolean
  onChanged: () => Promise<void> | void
}

export function RoleCataloguePanel({ branchId, roles, permissions, canManage, onChanged }: RoleCataloguePanelProps) {
  const [mode, setMode] = useState<'closed' | 'create' | 'edit'>('closed')
  const [editing, setEditing] = useState<RoleOption | null>(null)
  const [label, setLabel] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [error, setError] = useState('')

  const openCreate = () => {
    setMode('create')
    setEditing(null)
    setLabel('')
    setSelected([])
    setError('')
  }

  const openEdit = (role: RoleOption) => {
    setMode('edit')
    setEditing(role)
    setLabel(role.label)
    setSelected(role.permissions)
    setError('')
  }

  const close = () => {
    if (saveMutation.isPending || deleteMutation.isPending) return
    setMode('closed')
    setEditing(null)
    setError('')
  }

  const toggle = (permission: string) => {
    setSelected((current) => (current.includes(permission) ? current.filter((item) => item !== permission) : [...current, permission]))
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (mode === 'create') {
        await api.post(`/api/branches/${branchId}/roles`, { label, permissions: selected })
      } else if (editing) {
        await api.patch(`/api/branches/${branchId}/roles/${editing.name}`, { label, permissions: selected })
      }
    },
    onSuccess: async () => {
      await onChanged()
      setMode('closed')
      setEditing(null)
    },
    onError: (mutationError) => setError(apiErrorMessage(mutationError)),
  })

  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (!editing) return
      await api.delete(`/api/branches/${branchId}/roles/${editing.name}`)
    },
    onSuccess: async () => {
      await onChanged()
      setMode('closed')
      setEditing(null)
    },
    onError: (mutationError) => setError(apiErrorMessage(mutationError)),
  })

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">Role catalogue</CardTitle>
        {canManage && (
          <Button size="sm" onClick={openCreate}>
            Add role
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 md:grid-cols-2">
          {roles.map((role) => (
            <div key={role.name} className="flex flex-col justify-between gap-2 rounded-lg border p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="font-medium">{role.label}</div>
                {canManage && (
                  <Button size="sm" variant="outline" onClick={() => openEdit(role)}>
                    Edit
                  </Button>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {role.permissions.length} branch permissions{role.is_system ? ' · built-in' : ''}
              </p>
            </div>
          ))}
        </div>
      </CardContent>

      <Dialog open={mode !== 'closed'} onOpenChange={(open) => { if (!open) close() }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{mode === 'create' ? 'Add a role' : `Edit ${editing?.label ?? 'role'}`}</DialogTitle>
            <DialogDescription>
              Choose what this role can do. Members of the role get these permissions plus any personal overrides.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 space-y-3">
            <div className="space-y-2">
              <Label htmlFor="role-label">Role name</Label>
              <Input id="role-label" value={label} onChange={(event) => setLabel(event.target.value)} placeholder="e.g. Inventory supervisor" />
            </div>
            <PermissionChecklist permissions={permissions} selected={selected} onToggle={toggle} disabled={saveMutation.isPending} />
          </div>

          {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}

          <DialogFooter>
            {mode === 'edit' && editing && !editing.is_system && (
              <Button
                variant="destructive"
                disabled={saveMutation.isPending || deleteMutation.isPending}
                onClick={() => {
                  if (window.confirm(`Delete the role ${editing.label}?`)) deleteMutation.mutate()
                }}
              >
                Delete role
              </Button>
            )}
            <Button variant="outline" onClick={close} disabled={saveMutation.isPending || deleteMutation.isPending}>
              Cancel
            </Button>
            <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending || label.trim() === ''}>
              {saveMutation.isPending ? 'Saving...' : 'Save role'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

type MemberPermissionsDialogProps = {
  branchId: string
  membership: Membership | null
  permissions: PermissionOption[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => Promise<void> | void
}

export function MemberPermissionsDialog({ branchId, membership, permissions, open, onOpenChange, onSaved }: MemberPermissionsDialogProps) {
  const [selected, setSelected] = useState<string[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    if (open && membership) {
      setSelected(membership.effective_permissions)
      setError('')
    }
  }, [open, membership])

  const roleDefaults = membership?.role_permissions ?? []
  const granted = selected.filter((permission) => !roleDefaults.includes(permission))
  const revoked = roleDefaults.filter((permission) => !selected.includes(permission))

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!membership) return
      await api.patch(`/api/branches/${branchId}/users/${membership.id}`, {
        role: membership.role,
        is_active: membership.is_active,
        permissions: granted,
        revoked_permissions: revoked,
      })
    },
    onSuccess: async () => {
      await onSaved()
      onOpenChange(false)
    },
    onError: (mutationError) => setError(apiErrorMessage(mutationError)),
  })

  const toggle = (permission: string) => {
    setSelected((current) => (current.includes(permission) ? current.filter((item) => item !== permission) : [...current, permission]))
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!saveMutation.isPending) onOpenChange(next) }}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            {membership?.user.name ?? 'Member'} permissions
          </DialogTitle>
          <DialogDescription>
            Role: {membership?.role_label ?? '—'}. Tick to grant extra permissions or untick to remove the role's own permissions for this person only.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
            <span className="rounded-full bg-muted px-2.5 py-0.5">{roleDefaults.length} from role</span>
            <span className="rounded-full bg-muted px-2.5 py-0.5">{granted.length} extra</span>
            <span className="rounded-full bg-muted px-2.5 py-0.5">{revoked.length} removed</span>
          </div>
          <PermissionChecklist permissions={permissions} selected={selected} onToggle={toggle} disabled={saveMutation.isPending} />
        </div>

        {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saveMutation.isPending}>
            Cancel
          </Button>
          <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending || !membership}>
            {saveMutation.isPending ? 'Saving...' : 'Save permissions'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
