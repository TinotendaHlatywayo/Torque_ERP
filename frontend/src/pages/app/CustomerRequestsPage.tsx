import { FormEvent, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { EmptyState, ErrorState, LoadingState, PermissionDeniedState } from '@/components/feedback/StateComponents'
import { useMe } from '@/hooks/useMe'
import api from '@/lib/api'
import { apiErrorMessage } from '@/lib/apiErrors'

type CustomerRequest = {
  id: string
  requested_name: string
  vehicle_make: string | null
  vehicle_model: string | null
  was_in_stock: boolean
  quantity: string
  notes: string | null
  status: string
  requested_at: string | null
}

type ListResponse = { data: CustomerRequest[] }
type Feedback = { type: 'error' | 'success'; text: string }

const emptyForm = { requested_name: '', vehicle_make: '', vehicle_model: '', quantity: '1', was_in_stock: false, notes: '' }

export default function CustomerRequestsPage() {
  const queryClient = useQueryClient()
  const meQuery = useMe()
  const branch = meQuery.data?.branches[0]
  const branchId = branch?.id ?? ''
  const canView = branch?.permissions.includes('branch.sales.view') ?? false
  const canCreate = branch?.permissions.includes('branch.sales.create') ?? false

  const [form, setForm] = useState(emptyForm)
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  const requestsQuery = useQuery({
    queryKey: ['customer-requests', branchId],
    queryFn: async () => {
      const response = await api.get<ListResponse>(`/api/branches/${branchId}/customer-requests`)
      return response.data.data
    },
    enabled: Boolean(branchId && canView),
  })

  const createMutation = useMutation({
    mutationFn: async () => {
      await api.post(`/api/branches/${branchId}/customer-requests`, {
        requested_name: form.requested_name,
        vehicle_make: form.vehicle_make || null,
        vehicle_model: form.vehicle_model || null,
        quantity: form.quantity || '1',
        was_in_stock: form.was_in_stock,
        notes: form.notes || null,
      })
    },
    onSuccess: async () => {
      setForm(emptyForm)
      setFeedback({ type: 'success', text: 'Request recorded.' })
      await queryClient.invalidateQueries({ queryKey: ['customer-requests', branchId] })
    },
    onError: (error) => setFeedback({ type: 'error', text: apiErrorMessage(error) }),
  })

  if (!meQuery.data) return <AppShell><LoadingState text="Loading branch access…" /></AppShell>
  if (!branchId || !canView) return <AppShell><PermissionDeniedState title="Sales access required" description="Ask a branch administrator to grant sales view access." /></AppShell>

  const items = requestsQuery.data ?? []
  const submit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); setFeedback(null); createMutation.mutate() }

  return (
    <AppShell>
      <div className="space-y-6">
        <header>
          <p className="text-sm font-semibold uppercase tracking-[.15em] text-primary">Sales</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Missed sales</h1>
          <p className="mt-2 text-muted-foreground">Log items customers asked for and whether they were in stock.</p>
        </header>
        {feedback ? <div className={feedback.type === 'error' ? 'rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive' : 'rounded-md border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-700'}>{feedback.text}</div> : null}
        {canCreate ? (
          <Card><CardHeader><CardTitle className="text-base">Log a request</CardTitle></CardHeader><CardContent>
            <form className="grid gap-4 md:grid-cols-2" onSubmit={submit}>
              <div className="space-y-2 md:col-span-2"><Label htmlFor="requested_name">Part requested</Label><Input id="requested_name" value={form.requested_name} onChange={(e) => setForm({ ...form, requested_name: e.target.value })} required maxLength={180} /></div>
              <div className="space-y-2"><Label htmlFor="vehicle_make">Vehicle make</Label><Input id="vehicle_make" value={form.vehicle_make} onChange={(e) => setForm({ ...form, vehicle_make: e.target.value })} maxLength={120} placeholder="Toyota" /></div>
              <div className="space-y-2"><Label htmlFor="vehicle_model">Vehicle model</Label><Input id="vehicle_model" value={form.vehicle_model} onChange={(e) => setForm({ ...form, vehicle_model: e.target.value })} maxLength={120} placeholder="Hilux" /></div>
              <div className="space-y-2"><Label htmlFor="quantity">Quantity</Label><Input id="quantity" type="number" min="0.01" step="0.01" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} required /></div>
              <div className="space-y-2 flex items-end gap-2"><input id="was_in_stock" type="checkbox" checked={form.was_in_stock} onChange={(e) => setForm({ ...form, was_in_stock: e.target.checked })} /><Label htmlFor="was_in_stock">Was in stock</Label></div>
              <div className="space-y-2 md:col-span-2"><Label htmlFor="notes">Notes (optional)</Label><Input id="notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} maxLength={5000} /></div>
              <div className="md:col-span-2"><Button type="submit" disabled={createMutation.isPending}>{createMutation.isPending ? 'Saving…' : 'Save request'}</Button></div>
            </form>
          </CardContent></Card>
        ) : null}
        {requestsQuery.isLoading && <LoadingState text="Loading requests…" />}
        {requestsQuery.isError && <ErrorState title="Requests could not be loaded" description={apiErrorMessage(requestsQuery.error)} retry={() => void requestsQuery.refetch()} />}
        {!requestsQuery.isLoading && !requestsQuery.isError && items.length === 0 && <EmptyState title="No missed sales logged" description="Requests logged at the counter will appear here." />}
        {!requestsQuery.isLoading && !requestsQuery.isError && items.length > 0 && (
          <Card><CardHeader><CardTitle className="text-base">{items.length} requests</CardTitle></CardHeader><CardContent>
            <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b text-xs uppercase tracking-wide text-muted-foreground"><tr><th className="py-3 pr-4">Part</th><th className="py-3 pr-4">Vehicle</th><th className="py-3 pr-4">Qty</th><th className="py-3 pr-4">In stock?</th><th className="py-3">When</th></tr></thead>
              <tbody>{items.map((item) => (
                <tr key={item.id} className="border-b last:border-0">
                  <td className="py-4 pr-4"><div className="font-medium">{item.requested_name}</div>{item.notes ? <div className="mt-1 text-xs text-muted-foreground">{item.notes}</div> : null}</td>
                  <td className="py-4 pr-4 text-muted-foreground">{[item.vehicle_make, item.vehicle_model].filter(Boolean).join(' ') || '—'}</td>
                  <td className="py-4 pr-4">{item.quantity}</td>
                  <td className="py-4 pr-4">{item.was_in_stock ? 'Yes' : 'No'}</td>
                  <td className="py-4 text-xs text-muted-foreground">{item.requested_at ? new Date(item.requested_at).toLocaleString() : '—'}</td>
                </tr>
              ))}</tbody>
            </table></div>
          </CardContent></Card>
        )}
      </div>
    </AppShell>
  )
}
