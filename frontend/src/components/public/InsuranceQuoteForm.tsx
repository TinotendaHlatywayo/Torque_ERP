import { useState, type FormEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { insuranceProducts } from '@/lib/insurance'

const contactEmail = (import.meta.env.VITE_PUBLIC_CONTACT_EMAIL as string | undefined)?.trim() || 'info@tms.co.zw'

type InsuranceQuoteFormProps = {
  defaultProduct?: string
  compact?: boolean
}

export function InsuranceQuoteForm({ defaultProduct, compact = false }: InsuranceQuoteFormProps) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [product, setProduct] = useState(defaultProduct ?? insuranceProducts[0]?.name ?? '')
  const [details, setDetails] = useState('')

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const body = [
      'Insurance quote request',
      product ? `Product: ${product}` : '',
      `Name: ${name.trim()}`,
      `Phone: ${phone.trim()}`,
      `Email: ${email.trim()}`,
      `Details: ${details.trim()}`,
    ].filter(Boolean).join('\n')
    const subject = encodeURIComponent(`Insurance quote request - ${product}`)
    window.location.href = `mailto:${contactEmail}?subject=${subject}&body=${encodeURIComponent(body)}`
    toast.success('Opening your email app', { description: `Sending your request to ${contactEmail}` })
  }

  return (
    <form className="grid gap-4" onSubmit={submit}>
      <div className="space-y-2">
        <Label htmlFor="quote-product">Insurance line</Label>
        <select
          id="quote-product"
          className="flex h-11 w-full rounded-lg border border-brand-line bg-white px-3 text-sm font-medium text-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
          value={product}
          onChange={(event) => setProduct(event.target.value)}
        >
          {insuranceProducts.map((item) => (
            <option key={item.slug} value={item.name}>{item.name}</option>
          ))}
          <option value="Not sure">Not sure - advise me</option>
        </select>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="quote-name">Your name</Label>
          <Input id="quote-name" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="quote-phone">Phone / WhatsApp</Label>
          <Input id="quote-phone" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" required />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="quote-email">Email</Label>
        <Input id="quote-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="quote-details">What do you need covered?</Label>
        <Textarea
          id="quote-details"
          rows={compact ? 4 : 6}
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          placeholder="Vehicle, business, cargo, farm or health details - whatever helps us quote accurately."
          required
        />
      </div>
      <Button type="submit" variant="signal" size="lg" className="w-full">
        Send quote request <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Button>
    </form>
  )
}
