import axios, { type AxiosError, type AxiosInstance, type AxiosRequestConfig, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import type { OfflineOperation } from './offline'

const CACHE_KEY = 'tms_api_cache_v1'
const OUTBOX_KEY = 'tms_offline_outbox_v1'
const DEVICE_KEY = 'tms_device_id_v1'
const MAX_CACHE_ENTRIES = 120

export type QueuedOperation = OfflineOperation & {
  branchId: string
  url: string
  method: string
  attempts: number
  lastError?: string
  queuedAt: string
}

type CachedResponse = {
  status: number
  data: unknown
  at: number
}

export const OFFLINE_CHANGED_EVENT = 'tms:offline-changed'
export const SYNC_COMPLETE_EVENT = 'tms:sync-complete'

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage full or disabled; offline caching is best-effort.
  }
}

export function getDeviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY)
  if (!id) {
    id = `web-${crypto.randomUUID()}`
    localStorage.setItem(DEVICE_KEY, id)
  }
  return id
}

export function getApiCache(): Record<string, CachedResponse> {
  return readJson<Record<string, CachedResponse>>(CACHE_KEY, {})
}

function cacheResponse(key: string, status: number, data: unknown) {
  const cache = getApiCache()
  cache[key] = { status, data, at: Date.now() }
  const entries = Object.entries(cache).sort((a, b) => b[1].at - a[1].at).slice(0, MAX_CACHE_ENTRIES)
  writeJson(CACHE_KEY, Object.fromEntries(entries))
}

function requestKey(config: AxiosRequestConfig): string {
  return `${(config.method ?? 'get').toUpperCase()} ${config.baseURL ?? ''}${config.url ?? ''} ${JSON.stringify(config.params ?? {})}`
}

export function getOutbox(): QueuedOperation[] {
  return readJson<QueuedOperation[]>(OUTBOX_KEY, [])
}

function setOutbox(operations: QueuedOperation[]) {
  writeJson(OUTBOX_KEY, operations)
  window.dispatchEvent(new Event(OFFLINE_CHANGED_EVENT))
}

export function getPendingCount(): number {
  return getOutbox().filter((operation) => operation.status === 'queued' || operation.status === 'uploading').length
}

export function isOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false
}

function isNetworkError(error: unknown): boolean {
  return axios.isAxiosError(error) && !error.response && Boolean(error.code || error.request)
}

function isSyncableOperation(method: string | undefined, url: string | undefined): { operationType: OfflineOperation['operationType']; payload: Record<string, unknown>; branchId: string } | null {
  if (method?.toLowerCase() !== 'post' || !url) return null

  const checkout = url.match(/^\/api\/branches\/([^/]+)\/checkout$/)
  if (checkout) return { operationType: 'checkout', branchId: checkout[1], payload: {} }

  const stock = url.match(/^\/api\/branches\/([^/]+)\/products\/([^/]+)\/stock\/movements$/)
  if (stock) return { operationType: 'stock_movement', branchId: stock[1], payload: { product_id: stock[2] } }

  const customer = url.match(/^\/api\/branches\/([^/]+)\/customers$/)
  if (customer) return { operationType: 'customer_create', branchId: customer[1], payload: {} }

  return null
}

function isBypassed(config?: InternalAxiosRequestConfig): boolean {
  return Boolean((config as unknown as { __offlineBypass?: boolean } | undefined)?.__offlineBypass)
}

export function markBypass<T extends AxiosRequestConfig>(config: T): T {
  return { ...config, __offlineBypass: true } as T
}

function syntheticResponse<T>(config: InternalAxiosRequestConfig, data: T, status: number): AxiosResponse<T> {
  return {
    data,
    status,
    statusText: status === 202 ? 'Queued offline' : 'Offline cache',
    headers: {},
    config,
    request: null,
  }
}

function buildQueuedSalePayload(data: unknown, operationId: string): Record<string, unknown> {
  const body = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>
  const lines = Array.isArray(body.lines) ? body.lines : []
  const payments = Array.isArray(body.payments) ? body.payments : []
  const currencyCode = typeof payments[0] === 'object' && payments[0] !== null && 'currency_code' in payments[0]
    ? String((payments[0] as Record<string, unknown>).currency_code ?? 'USD')
    : 'USD'
  const totalMinor = payments.reduce((sum, payment) => {
    const amount = typeof payment === 'object' && payment !== null && 'amount_minor' in payment
      ? Number((payment as Record<string, unknown>).amount_minor ?? 0)
      : 0
    return sum + (Number.isFinite(amount) ? amount : 0)
  }, 0)

  return {
    id: operationId,
    sale_number: `OFFLINE-${operationId.slice(0, 8).toUpperCase()}`,
    status: 'queued',
    payment_status: 'queued',
    currency_code: currencyCode,
    subtotal_minor: totalMinor,
    discount_minor: 0,
    tax_minor: 0,
    total_minor: totalMinor,
    paid_minor: totalMinor,
    customer: null,
    actor: null,
    device: getDeviceId(),
    items: lines.map((line, index) => {
      const item = (line && typeof line === 'object' ? line : {}) as Record<string, unknown>
      const quantity = Number(item.quantity ?? 0)
      return {
        id: `${operationId}-${index}`,
        product_id: String(item.product_id ?? ''),
        product_name: String(item.product_name ?? `Product ${index + 1}`),
        sku: String(item.sku ?? ''),
        unit_id: String(item.unit_id ?? ''),
        unit_code: '',
        quantity: String(quantity),
        unit_price_minor: quantity > 0 ? Math.round(totalMinor / quantity) : 0,
        discount_minor: 0,
        tax_minor: 0,
        total_minor: totalMinor,
        currency_code: currencyCode,
      }
    }),
    payments: payments.map((payment, index) => {
      const entry = (payment && typeof payment === 'object' ? payment : {}) as Record<string, unknown>
      return {
        id: `${operationId}-pay-${index}`,
        method: String(entry.method ?? 'cash'),
        amount_minor: Number(entry.amount_minor ?? 0),
        currency_code: String(entry.currency_code ?? currencyCode),
        reference: entry.reference ? String(entry.reference) : null,
        status: 'queued',
        created_at: new Date().toISOString(),
      }
    }),
    receipt: null,
    created_at: new Date().toISOString(),
    offline_queued: true,
  }
}

function enqueueMutation(config: InternalAxiosRequestConfig): QueuedOperation {
  const url = config.url ?? ''
  const match = isSyncableOperation(config.method, url)
  const payload = (config.data && typeof config.data === 'string'
    ? JSON.parse(config.data)
    : config.data ?? {}) as Record<string, unknown>
  const operationId = crypto.randomUUID()
  const idempotencyKey = String(config.headers?.['Idempotency-Key'] ?? `offline-${operationId}`)

  const operation: QueuedOperation = {
    operationId,
    deviceId: getDeviceId(),
    branchId: match?.branchId ?? '',
    actorId: 0,
    operationType: match?.operationType ?? 'checkout',
    payloadVersion: 1,
    clientTime: new Date().toISOString(),
    idempotencyKey,
    payload: { ...(match?.payload ?? {}), ...payload },
    status: 'queued',
    url,
    method: (config.method ?? 'post').toUpperCase(),
    attempts: 0,
    queuedAt: new Date().toISOString(),
  }

  setOutbox([...getOutbox(), operation])
  return operation
}

export function installOfflineInterceptors(client: AxiosInstance) {
  client.interceptors.response.use(
    (response) => {
      const config = response.config as InternalAxiosRequestConfig
      if (!isBypassed(config) && (config.method ?? 'get').toLowerCase() === 'get' && response.status >= 200 && response.status < 300) {
        cacheResponse(requestKey(config), response.status, response.data)
      }
      return response
    },
    (error: AxiosError) => {
      const config = error.config as InternalAxiosRequestConfig | undefined
      if (!config || isBypassed(config)) return Promise.reject(error)

      const method = (config.method ?? 'get').toLowerCase()
      const offline = isOffline() || isNetworkError(error)

      if (!offline) return Promise.reject(error)

      if (method === 'get') {
        const cached = getApiCache()[requestKey(config)]
        if (cached) {
          return Promise.resolve(syntheticResponse(config, cached.data, cached.status))
        }
        return Promise.reject(error)
      }

      const match = isSyncableOperation(config.method, config.url)
      if (match) {
        const operation = enqueueMutation(config)
        const queuedData = match.operationType === 'checkout'
          ? { data: buildQueuedSalePayload(config.data, operation.operationId), offline_queued: true, operation_id: operation.operationId }
          : { data: { id: operation.operationId, offline_queued: true }, offline_queued: true, operation_id: operation.operationId }
        return Promise.resolve(syntheticResponse(config, queuedData, 202))
      }

      return Promise.reject(error)
    },
  )
}

let flushInFlight = false
let flushTimer: number | null = null

export async function flushOfflineQueue(client: AxiosInstance): Promise<{ synced: number; failed: number }> {
  if (flushInFlight || isOffline()) return { synced: 0, failed: 0 }

  const outbox = getOutbox()
  const pending = outbox.filter((operation) => operation.status === 'queued')
  if (pending.length === 0) return { synced: 0, failed: 0 }

  flushInFlight = true
  let synced = 0
  let failed = 0

  try {
    const byBranch = new Map<string, QueuedOperation[]>()
    for (const operation of pending) {
      const list = byBranch.get(operation.branchId) ?? []
      list.push(operation)
      byBranch.set(operation.branchId, list)
    }

    for (const [branchId, operations] of byBranch) {
      for (let index = 0; index < operations.length; index += 50) {
        const batch = operations.slice(index, index + 50)
        let response: AxiosResponse<{ data: { results: Array<{ operation_id: string; status: string; error?: string | null }> } }>
        try {
          response = await client.request({
            ...markBypass({
              method: 'POST',
              url: `/api/branches/${branchId}/sync/upload`,
              data: {
                device_id: getDeviceId(),
                operations: batch.map((operation) => ({
                  operation_id: operation.operationId,
                  operation_type: operation.operationType,
                  payload_version: operation.payloadVersion,
                  client_time: operation.clientTime,
                  idempotency_key: operation.idempotencyKey,
                  payload: operation.payload,
                })),
              },
            }),
          })
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Sync upload failed'
          const current = getOutbox()
          setOutbox(current.map((item) => batch.some((op) => op.operationId === item.operationId)
            ? { ...item, attempts: item.attempts + 1, lastError: message }
            : item))
          failed += batch.length
          continue
        }

        const results = new Map(response.data?.data?.results?.map((result) => [result.operation_id, result]) ?? [])
        const batchIds = new Set(batch.map((operation) => operation.operationId))
        const current = getOutbox()

        const updated: QueuedOperation[] = []
        for (const item of current) {
          if (!batchIds.has(item.operationId)) {
            updated.push(item)
            continue
          }
          const result = results.get(item.operationId)
          if (result && (result.status === 'completed' || result.status === 'accepted' || result.status === 'replayed')) {
            synced += 1
            continue
          }
          failed += 1
          updated.push({
            ...item,
            status: 'rejected',
            attempts: item.attempts + 1,
            lastError: result?.error ?? 'Sync rejected',
          })
        }
        setOutbox(updated)
      }
    }

    if (synced > 0) {
      window.dispatchEvent(new Event(SYNC_COMPLETE_EVENT))
    }
  } finally {
    flushInFlight = false
  }

  return { synced, failed }
}

export function retryOfflineOperation(client: AxiosInstance, operationId: string): Promise<{ synced: number; failed: number }> {
  setOutbox(getOutbox().map((item) => item.operationId === operationId
    ? { ...item, status: 'queued', lastError: undefined }
    : item))
  return flushOfflineQueue(client)
}

export function discardOfflineOperation(operationId: string) {
  setOutbox(getOutbox().filter((item) => item.operationId !== operationId))
}

export function startOfflineEngine(client: AxiosInstance) {
  installOfflineInterceptors(client)

  let debounce: number | null = null
  const triggerFlush = () => {
    if (debounce !== null) window.clearTimeout(debounce)
    debounce = window.setTimeout(() => { void flushOfflineQueue(client) }, 300)
  }

  window.addEventListener('online', triggerFlush)
  window.addEventListener(OFFLINE_CHANGED_EVENT, triggerFlush)
  window.addEventListener('storage', (event) => {
    if (event.key === OUTBOX_KEY) triggerFlush()
  })

  void flushOfflineQueue(client)
  flushTimer = window.setInterval(() => { void flushOfflineQueue(client) }, 20000)

  return () => {
    window.removeEventListener('online', triggerFlush)
    if (flushTimer !== null) window.clearInterval(flushTimer)
    if (debounce !== null) window.clearTimeout(debounce)
  }
}
