import api from '@/lib/api'

export type AuditLog = {
  id: number | string
  event: string
  actor?: { id?: number | string; name?: string; email?: string } | null
  actor_name?: string | null
  actor_id?: number | string | null
  subject_type?: string | null
  subject_id?: number | string | null
  branch_id?: number | string | null
  branch?: { id?: number | string; name?: string } | null
  created_at: string
  detail?: unknown
  details?: unknown
  old_values?: unknown
  new_values?: unknown
  metadata?: unknown
  [key: string]: unknown
}

export type PaginatedAuditLogs = {
  data: AuditLog[]
  meta: {
    current_page: number
    last_page: number
    total: number
    per_page?: number
  }
}

export type AuditLogFilters = {
  page?: number
  per_page?: number
  event?: string
  actor_id?: string
}

export async function fetchBranchAuditLogs(branchId: string, filters: AuditLogFilters) {
  const response = await api.get<PaginatedAuditLogs>(`/api/branches/${branchId}/audit-logs`, {
    params: {
      page: filters.page ?? 1,
      per_page: filters.per_page ?? 20,
      event: filters.event || undefined,
      actor_id: filters.actor_id || undefined,
    },
  })
  return response.data
}

export async function fetchPlatformAuditLogs(filters: AuditLogFilters) {
  const response = await api.get<PaginatedAuditLogs>('/api/platform/audit-logs', {
    params: {
      page: filters.page ?? 1,
      per_page: filters.per_page ?? 20,
      event: filters.event || undefined,
      actor_id: filters.actor_id || undefined,
    },
  })
  return response.data
}

export function auditActor(log: AuditLog) {
  return log.actor?.name || log.actor?.email || log.actor_name || (log.actor_id != null ? `User #${log.actor_id}` : 'System')
}

export function auditSubject(log: AuditLog) {
  const type = log.subject_type ?? '—'
  const id = log.subject_id != null ? `#${log.subject_id}` : ''
  return id ? `${type} ${id}` : type
}

export function auditBranch(log: AuditLog) {
  return log.branch?.name || (log.branch_id != null ? `Branch #${log.branch_id}` : '—')
}

export function auditDetail(log: AuditLog) {
  const detail = log.detail ?? log.details ?? log.metadata ?? (log.old_values !== undefined || log.new_values !== undefined ? { old_values: log.old_values, new_values: log.new_values } : undefined)
  return detail
}

function csvValue(value: unknown) {
  const str = value == null ? '' : typeof value === 'string' ? value : JSON.stringify(value)
  return `"${str.replace(/"/g, '""')}"`
}

export function exportAuditLogsCsv(logs: AuditLog[], filename: string) {
  const headers = ['id', 'event', 'actor', 'subject', 'branch', 'created_at', 'detail']
  const rows = logs.map((log) => [
    log.id,
    log.event,
    auditActor(log),
    auditSubject(log),
    auditBranch(log),
    log.created_at,
    auditDetail(log),
  ])
  const csv = [headers, ...rows].map((row) => row.map(csvValue).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

const EVENT_LABELS: Record<string, string> = {
  'sale.posted': 'Sale completed',
  'sale.voided': 'Sale voided',
  'payment.collected': 'Payment received',
  'product.created': 'Product created',
  'product.updated': 'Product updated',
  'product.archived': 'Product archived',
  'products.imported': 'Products imported',
  'branch_user.created': 'Team member added',
  'branch_user.updated': 'Team member updated',
  'branch_user.removed': 'Team member removed',
  'branch_user.reactivated': 'Team member reactivated',
  'branch_role.created': 'Role created',
  'branch_role.updated': 'Role permissions changed',
  'branch_role.deleted': 'Role deleted',
  'setting.updated': 'Setting changed',
  'login': 'Signed in',
  'logout': 'Signed out',
}

const ENTITY_LABELS: Record<string, string> = {
  'App\\Models\\Sale': 'Sale',
  'App\\Models\\Product': 'Product',
  'App\\Models\\BranchUser': 'Team member',
  'App\\Models\\BranchRole': 'Role',
  'App\\Models\\Setting': 'Setting',
  'App\\Models\\Customer': 'Customer',
  'App\\Models\\Payment': 'Payment',
}

const FIELD_LABELS: Record<string, string> = {
  item_count: 'Items',
  sale_number: 'Sale number',
  total_minor: 'Total',
  subtotal_minor: 'Subtotal',
  discount_minor: 'Discount',
  tax_minor: 'Tax',
  paid_minor: 'Paid',
  payment_status: 'Payment status',
  receipt_number: 'Receipt number',
  currency_code: 'Currency',
  name: 'Name',
  sku: 'SKU',
  label: 'Name',
  role: 'Role',
  permissions: 'Granted permissions',
  revoked_permissions: 'Removed permissions',
  is_active: 'Active',
  key: 'Setting',
  value: 'Value',
  file: 'File',
  imported: 'Imported',
  failed: 'Failed',
}

export function auditEventLabel(event: string): string {
  if (EVENT_LABELS[event]) return EVENT_LABELS[event]
  const words = event.replace(/[._]/g, ' ').trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

export function auditSubjectLabel(log: AuditLog): string {
  const type = log.subject_type ?? ''
  const label = ENTITY_LABELS[type] ?? (type.split('\\').pop() || 'Record')
  return log.subject_id != null ? `${label} ${log.subject_id}` : label
}

function humanizeKey(key: string): string {
  if (FIELD_LABELS[key]) return FIELD_LABELS[key]
  const words = key.replace(/_minor$/, '').replace(/[._]/g, ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

function formatMoneyMinor(minor: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(minor / 100)
  } catch {
    return `${(minor / 100).toFixed(2)} ${currency}`
  }
}

export function auditValue(key: string, value: unknown, context: Record<string, unknown> = {}): string {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (typeof value === 'number') {
    if (key.endsWith('_minor')) return formatMoneyMinor(value, typeof context.currency_code === 'string' ? context.currency_code : 'USD')
    return new Intl.NumberFormat().format(value)
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return 'None'
    return value.map((item) => (item !== null && typeof item === 'object' ? JSON.stringify(item) : String(item))).join(', ')
  }
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value).replace(/_/g, ' ')
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null
}

export function auditDetailSections(log: AuditLog): { before: Record<string, unknown> | null; after: Record<string, unknown> | null } {
  const record = asRecord(auditDetail(log))
  if (!record) return { before: null, after: null }
  return {
    before: asRecord(record.before ?? record.old_values),
    after: asRecord(record.after ?? record.new_values),
  }
}

export function auditSummary(log: AuditLog): string | null {
  const { after } = auditDetailSections(log)
  if (!after) return null
  const entries = Object.entries(after)
  if (entries.length === 0) return null
  return entries.slice(0, 5).map(([key, value]) => `${humanizeKey(key)}: ${auditValue(key, value, after)}`).join(' · ')
}

export { humanizeKey }
