import { useState, type FormEvent, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  Clock3,
  Copy,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Radio,
  Send,
  ShieldCheck,
  Umbrella,
} from 'lucide-react'
import { toast } from 'sonner'
import { PublicShell } from '@/components/layout/PublicShell'
import { PublicPageHero } from '@/components/public/PublicPageHero'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import CelloStack from '@/components/originkit/ui/cello-stack'
import { usePageMeta } from '@/hooks/usePageMeta'
import { getPublicSite } from '@/lib/publicApi'
import { cn } from '@/lib/utils'

const BRANCH_PHONE = '7086366855'
const WHATSAPP_PHONE = `263${BRANCH_PHONE}`
const contactEmail = (import.meta.env.VITE_PUBLIC_CONTACT_EMAIL as string | undefined)?.trim() || 'info@tms.co.zw'
const whatsappLink = `https://wa.me/${WHATSAPP_PHONE}`
const telLink = `tel:+${WHATSAPP_PHONE}`
const branchAddress = 'Engen Service Station, Rusape, Zimbabwe'
const mapEmbedUrl = 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d441.8980156243533!2d32.12390895164698!3d-18.530861990615268!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x192dbbca19318f37%3A0x8fc24f2883e96fcf!2sEngen%20Service%20Station!5e0!3m2!1sen!2szw!4v1798089013164!5m2!1sen!2szw'
const mapsLink = 'https://www.google.com/maps/search/?api=1&query=Engen+Service+Station+Rusape+Zimbabwe'

const tmsHeroPhotos = [
  '/images/site/shop-interior.jpg',
  '/images/site/insurance-cover.jpg',
  '/images/site/about.jpg',
  '/images/site/services.jpg',
  '/images/site/home-hero.jpg',
  '/images/site/contact.jpg',
]

const enquiryTopics = ['Part', 'Service', 'Insurance', 'Order'] as const
type EnquiryTopic = (typeof enquiryTopics)[number]
type Channel = 'whatsapp' | 'email'

const whyShopFeatures = [
  { icon: ShieldCheck, title: 'Live branch stock', body: 'Prices and availability come from the TMS system.', live: true },
  { icon: MapPin, title: 'Collect in Rusape', body: 'Reserve online and pick up at your branch.' },
  { icon: Umbrella, title: 'CredSure insurance agent', body: 'Motor, home, business, farming, marine and health cover.' },
]

const commonQuestions = [
  {
    question: 'Do I need an account to send an enquiry?',
    answer: 'No. Send your name, phone number and vehicle or part details and the branch will get back to you.',
  },
  {
    question: 'Can you confirm fitment before I travel?',
    answer: 'Yes. Include your vehicle make, model, year and part number so the team can check fitment and availability first.',
  },
  {
    question: 'How do I collect my order?',
    answer: 'Browse published stock, reserve the part and collect from Taziva Motor Spares at Engen Service Station, Rusape.',
  },
]

export default function ContactPage() {
  const [channel, setChannel] = useState<Channel>('whatsapp')
  const [topic, setTopic] = useState<EnquiryTopic>('Part')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [vehicle, setVehicle] = useState('')
  const [searchParams] = useSearchParams()
  const [details, setDetails] = useState(() => {
    const part = searchParams.get('part')
    return part ? `I would like a quote for ${part}.` : ''
  })
  const siteQuery = useQuery({ queryKey: ['public', 'site'], queryFn: getPublicSite, staleTime: 1000 * 60 * 5 })
  const content = siteQuery.data?.content
  const text = (key: string, fallback: string) => content?.text[key] || fallback

  usePageMeta(
    text('contact_meta_title', 'Contact Us | Taziva Motor Spares'),
    text('contact_meta_description', 'Contact Taziva Motor Spares for fitment help, parts enquiries and workshop support in Rusape.'),
  )

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const body = [
      `TMS enquiry — ${topic}`,
      `Name: ${name.trim()}`,
      `Phone: ${phone.trim()}`,
      email.trim() ? `Email: ${email.trim()}` : '',
      vehicle.trim() ? `Vehicle: ${vehicle.trim()}` : '',
      `Details: ${details.trim()}`,
    ].filter(Boolean).join('\n')

    if (channel === 'email') {
      const subject = encodeURIComponent(`TMS ${topic.toLowerCase()} enquiry — ${name.trim()}`)
      window.location.href = `mailto:${contactEmail}?subject=${subject}&body=${encodeURIComponent(body)}`
      toast.success('Opening your email app', { description: `Sending your enquiry to ${contactEmail}` })
      return
    }

    window.open(`${whatsappLink}?text=${encodeURIComponent(body)}`, '_blank', 'noopener,noreferrer')
    toast.success('Opening WhatsApp with your enquiry')
  }

  const copyAddress = async () => {
    await navigator.clipboard.writeText(branchAddress)
    toast.success('Address copied')
  }

  return (
    <PublicShell>
      <PublicPageHero
        eyebrow={text('contact_eyebrow', 'Contact us')}
        title={text('contact_heading', 'Tell us what you need.')}
        description={text('contact_intro', 'Send a part number, vehicle detail or service question. We will help you find the right next step.')}
        meta="Rusape · Engen Service Station"
        centered
        backdrop={<CelloStack images={tmsHeroPhotos} background="#06261a" wrap={{ show: false }} />}
      >
        <a
          href={whatsappLink}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-xl bg-[#25D366] px-6 text-sm font-bold text-white shadow-[0_14px_30px_-16px_rgba(37,211,102,0.75)] transition-all hover:-translate-y-0.5 hover:bg-[#20ba5a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-mint focus-visible:ring-offset-2 focus-visible:ring-offset-brand-ink"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp us
        </a>
        <a
          href={telLink}
          className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-xl border border-white/25 bg-white/10 px-6 text-sm font-bold text-white backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-white/45 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-mint focus-visible:ring-offset-2 focus-visible:ring-offset-brand-ink"
        >
          <Phone className="h-4 w-4" aria-hidden="true" /> Call the branch
        </a>
      </PublicPageHero>

      <section className="public-container py-10 lg:py-14">
        <div className="grid gap-4 sm:grid-cols-3">
          <a
            href={`${whatsappLink}?text=${encodeURIComponent('Hi TMS, I need help with a part or service.')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-4 rounded-2xl bg-brand-green-ink p-5 text-brand-mint shadow-editorial transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-mint/15">
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-white/55">Fastest reply</span>
              <span className="mt-0.5 block font-display text-xl font-bold text-brand-mint">WhatsApp us</span>
              <span className="text-xs text-white/65">{BRANCH_PHONE}</span>
            </span>
            <ArrowRight className="ml-auto h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </a>
          <a
            href={telLink}
            className="group flex items-center gap-4 rounded-2xl border border-brand-line bg-white p-5 text-brand-ink transition-all hover:-translate-y-0.5 hover:border-brand-green/40 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-pale text-brand-green-deep">
              <Phone className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-brand-muted">Rusape branch</span>
              <span className="mt-0.5 block font-display text-xl font-bold">Call the team</span>
              <span className="text-xs text-brand-muted">{BRANCH_PHONE}</span>
            </span>
            <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-brand-green transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </a>
          <a
            href={mapsLink}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-4 rounded-2xl border border-brand-line bg-white p-5 text-brand-ink transition-all hover:-translate-y-0.5 hover:border-brand-green/40 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-pale text-brand-green-deep">
              <Navigation className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-brand-muted">Find us</span>
              <span className="mt-0.5 block font-display text-xl font-bold">Get directions</span>
              <span className="text-xs text-brand-muted">Engen Service Station, Rusape</span>
            </span>
            <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-brand-green transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </a>
        </div>
      </section>

      <section className="public-container pb-14 lg:pb-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-brand-line pb-6">
          <div>
            <p className="editorial-kicker">Rusape branch</p>
            <h2 className="mt-2 font-display text-3xl font-bold leading-none tracking-tight text-brand-ink sm:text-4xl">
              Visit, call or send an enquiry
            </h2>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-green/20 bg-brand-pale px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-green-deep">
            <Radio className="h-3.5 w-3.5" aria-hidden="true" /> Connected to live TMS stock
          </span>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(320px,1fr)]">
          <article className="hairline-card relative flex flex-col overflow-hidden rounded-2xl">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-green via-brand-mint to-brand-signal" aria-hidden="true" />
            <div className="p-6 sm:p-6 lg:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-brand-line pb-5">
                <div>
                  <p className="editorial-kicker">Send an enquiry</p>
                  <h3 className="section-title mt-2">{text('contact_form_heading', 'How can we help?')}</h3>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-brand-muted">
                    {text('contact_form_intro', 'Choose WhatsApp or email, add your vehicle or part details, and we will check stock and fitment before you travel.')}
                  </p>
                </div>
                <span className="inline-flex items-center gap-2 rounded-full border border-brand-line bg-brand-surface px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-brand-green-deep">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> Rusape
                </span>
              </div>

              <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={submit}>
                <fieldset className="sm:col-span-2">
                  <legend className="data-label block">Send to</legend>
                  <div className="mt-2 grid gap-2 rounded-xl border border-brand-line bg-brand-surface/60 p-1.5 sm:inline-grid sm:grid-cols-2">
                    {(['whatsapp', 'email'] as const).map((option) => {
                      const active = channel === option
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setChannel(option)}
                          aria-pressed={active}
                          className={cn(
                            'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal',
                            active
                              ? option === 'whatsapp'
                                ? 'bg-[#25D366] text-white'
                                : 'bg-brand-green-ink text-brand-mint'
                              : 'text-brand-muted hover:text-brand-ink',
                          )}
                        >
                          {option === 'whatsapp' ? <MessageCircle className="h-4 w-4" aria-hidden="true" /> : <Mail className="h-4 w-4" aria-hidden="true" />}
                          {option === 'whatsapp' ? 'WhatsApp' : 'Email'}
                        </button>
                      )
                    })}
                  </div>
                </fieldset>

                <fieldset className="sm:col-span-2">
                  <legend className="data-label block">About</legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {enquiryTopics.map((item) => {
                      const active = topic === item
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setTopic(item)}
                          aria-pressed={active}
                          className={cn(
                            'inline-flex min-h-10 items-center rounded-full border px-4 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal',
                            active
                              ? 'border-brand-green-ink bg-brand-green-ink text-brand-mint'
                              : 'border-brand-line bg-white text-brand-muted hover:border-brand-green/40 hover:text-brand-ink',
                          )}
                        >
                          {item}
                        </button>
                      )
                    })}
                  </div>
                </fieldset>

                <Field label="Your name" htmlFor="contact-name" required>
                  <Input id="contact-name" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required placeholder="Full name" className="h-12 rounded-xl bg-brand-surface/40 transition-colors hover:border-brand-green/40 focus:bg-white" />
                </Field>
                <Field label="Phone / WhatsApp" htmlFor="contact-phone" required>
                  <Input id="contact-phone" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" required placeholder="Best number to reach you" className="h-12 rounded-xl bg-brand-surface/40 transition-colors hover:border-brand-green/40 focus:bg-white" />
                </Field>
                <Field label="Email" htmlFor="contact-email" required={channel === 'email'}>
                  <Input id="contact-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required={channel === 'email'} placeholder={channel === 'email' ? 'you@example.com' : 'Optional'} className="h-12 rounded-xl bg-brand-surface/40 transition-colors hover:border-brand-green/40 focus:bg-white" />
                </Field>
                <Field label="Vehicle details" htmlFor="contact-vehicle">
                  <Input id="contact-vehicle" value={vehicle} onChange={(event) => setVehicle(event.target.value)} placeholder="Make, model, year" className="h-12 rounded-xl bg-brand-surface/40 transition-colors hover:border-brand-green/40 focus:bg-white" />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Details" htmlFor="contact-message" required>
                    <Textarea id="contact-message" value={details} onChange={(event) => setDetails(event.target.value)} rows={5} required placeholder="Part number, service request or question" className="rounded-xl bg-brand-surface/40 transition-colors hover:border-brand-green/40 focus:bg-white" />
                  </Field>
                </div>
                <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
                  <Button type="submit" variant={channel === 'email' ? 'signal' : 'default'} size="lg" className="rounded-xl px-6">
                    <Send className="h-4 w-4" aria-hidden="true" />
                    {channel === 'email' ? `Send to ${contactEmail}` : 'Send via WhatsApp'}
                  </Button>
                  <p className="flex items-center gap-2 text-xs text-brand-muted">
                    <Check className="h-3.5 w-3.5 text-brand-green" aria-hidden="true" /> No account needed · Pay on collection
                  </p>
                </div>
              </form>
            </div>
          </article>

          <article className="hairline-card flex flex-col overflow-hidden rounded-2xl">
            <div className="p-6 sm:p-7">
              <div className="flex items-start justify-between gap-3 border-b border-brand-line pb-5">
                <div>
                  <p className="editorial-kicker">Visit us</p>
                  <h3 className="mt-2 font-display text-2xl font-bold tracking-tight text-brand-ink">Rusape branch</h3>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-brand-line bg-brand-pale px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-brand-green-deep">
                  <MapPin className="h-3 w-3" aria-hidden="true" /> Rusape
                </span>
              </div>

              <div className="mt-5 grid gap-3">
                <InfoCard
                  icon={MapPin}
                  title={text('contact_location_title', 'Location')}
                  body={text('contact_location_body', 'Engen Service Station, Rusape, Zimbabwe. Look for Taziva Motor Spares at the Engen Service Station.')}
                  action={
                    <button type="button" onClick={() => void copyAddress()} className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-green-deep hover:underline">
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" /> Copy address
                    </button>
                  }
                />
                <InfoCard
                  icon={Clock3}
                  title={text('contact_hours_title', 'Opening hours')}
                  body={text('contact_hours_body', "Contact the team to confirm today's hours and collection times.")}
                />
                <InfoCard
                  icon={Phone}
                  title={text('contact_phone_title', 'Phone and WhatsApp')}
                  body={`Call or WhatsApp ${BRANCH_PHONE} for parts, fitment and collection.`}
                />
                <InfoCard
                  icon={Mail}
                  title={text('contact_email_title', 'Email')}
                  body={`Email enquiries go straight to ${contactEmail}.`}
                />
              </div>

              <div className="mt-5 aspect-[16/9] overflow-hidden rounded-xl border border-brand-line bg-brand-surface [&_iframe]:h-full [&_iframe]:w-full">
                <iframe
                  src={mapEmbedUrl}
                  width="600"
                  height="450"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                  title="Taziva Motor Spares location at Engen Service Station, Rusape"
                />
              </div>

              <div className="mt-5 border-t border-brand-line pt-5">
                <p className="editorial-kicker">What happens next</p>
                <ol className="mt-3 space-y-2.5">
                  {[
                    'We check vehicle fitment and live branch stock.',
                    'You confirm the part, price and collection time.',
                    'Collect at Engen Service Station, Rusape.',
                  ].map((step, index) => (
                    <li key={step} className="flex items-start gap-3 text-sm leading-relaxed text-brand-muted">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-pale font-display text-xs font-bold text-brand-green-deep">
                        {index + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
            <div className="mt-auto border-t border-brand-line bg-brand-surface/50 p-6 sm:p-7">
              <a
                href={mapsLink}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-brand-green px-4 text-sm font-bold text-brand-green-ink transition-all hover:bg-brand-green-deep hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2"
              >
                <Navigation className="h-4 w-4" aria-hidden="true" /> Open directions in Google Maps
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </a>
            </div>
          </article>

          <article className="relative flex flex-col overflow-hidden rounded-2xl border border-brand-ink bg-brand-ink p-6 text-white shadow-editorial sm:p-7">
            <div className="grid-texture absolute inset-0 opacity-20" aria-hidden="true" />
            <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand-green/40 blur-3xl" aria-hidden="true" />
            <div className="relative flex flex-col">
              <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-brand-mint">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-mint" aria-hidden="true" /> Before you visit
              </p>
              <h3 className="mt-4 font-display text-2xl font-bold leading-[1.05] tracking-tight text-white sm:text-3xl">
                Confirm fitment before you travel.
              </h3>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-white/70">
                Send your vehicle make, model and part number so the team can confirm fitment and availability before you travel.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {['Vehicle make', 'Model', 'Part number'].map((item) => (
                  <span key={item} className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-1.5 text-[11px] font-bold text-white/85">
                    <Check className="h-3 w-3 text-brand-mint" aria-hidden="true" /> {item}
                  </span>
                ))}
              </div>
            </div>
            <div className="relative mt-auto pt-6">
              <Link
                to="/shop"
                className="group inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-mint px-5 text-sm font-bold text-brand-green-ink transition-all hover:-translate-y-0.5 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-mint focus-visible:ring-offset-2 focus-visible:ring-offset-brand-ink"
              >
                Browse products <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </div>
          </article>

          <article className="hairline-card flex flex-col overflow-hidden rounded-2xl">
            <div className="border-b border-brand-line bg-brand-pale/50 px-6 py-5 sm:px-7">
              <p className="editorial-kicker">The TMS difference</p>
              <h3 className="mt-1.5 font-display text-2xl font-bold leading-none tracking-tight text-brand-ink sm:text-3xl">
                Why shop with TMS
              </h3>
            </div>
            <div className="grid flex-1 gap-3 p-6 sm:grid-cols-3 sm:gap-3.5 sm:p-7 lg:grid-cols-1 xl:grid-cols-3">
              {whyShopFeatures.map(({ icon: Icon, title, body, live }) => (
                <div key={title} className="flex items-start gap-4 rounded-xl border border-brand-line/80 bg-brand-surface/60 p-4 transition-colors hover:border-brand-green/40 hover:bg-brand-pale/50 sm:flex-col sm:gap-0 sm:p-5 lg:flex-row lg:gap-4 lg:p-4 xl:flex-col xl:gap-0 xl:p-5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-pale text-brand-green-deep sm:h-11 sm:w-11">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 sm:mt-4 lg:mt-0 xl:mt-4">
                      <h4 className="font-display text-lg font-bold leading-tight text-brand-ink">{title}</h4>
                      {live ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-green/10 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-brand-green-deep">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-green" aria-hidden="true" /> Live
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">{body}</p>
                  </div>
                </div>
              ))}
            </div>
          </article>
        </div>
      </section>

      <section className="public-container pb-16 lg:pb-24">
        <div className="hairline-card overflow-hidden rounded-2xl">
          <div className="border-b border-brand-line px-6 py-6 sm:px-8">
            <p className="editorial-kicker">Common questions</p>
            <h2 className="section-title mt-2">Before you get in touch.</h2>
          </div>
          <div className="divide-y divide-brand-line">
            {commonQuestions.map((item) => (
              <details key={item.question} className="group px-6 py-5 sm:px-8">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-lg font-bold text-brand-ink [&::-webkit-details-marker]:hidden">
                  {item.question}
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-brand-line text-brand-green-deep transition-transform group-open:rotate-45" aria-hidden="true">
                    +
                  </span>
                </summary>
                <p className="mt-3 max-w-3xl text-sm leading-relaxed text-brand-muted">{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </PublicShell>
  )
}

function Field({ label, htmlFor, required = false, children }: { label: string; htmlFor: string; required?: boolean; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <label className="data-label block" htmlFor={htmlFor}>
        {label}
        {required ? <span className="ml-0.5 text-brand-signal" aria-hidden="true">*</span> : null}
      </label>
      {children}
    </div>
  )
}

function InfoCard({ icon: Icon, title, body, action }: { icon: typeof MapPin; title: string; body: string; action?: ReactNode }) {
  return (
    <article className="flex flex-col rounded-xl border border-brand-line/70 bg-brand-surface/60 p-4 transition-all hover:border-brand-green/40 hover:bg-white hover:shadow-sm">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-pale text-brand-green-deep">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <h4 className="mt-3 font-display text-base font-bold text-brand-ink">{title}</h4>
      <p className="mt-1 text-xs leading-relaxed text-brand-muted">{body}</p>
      {action ? <div className="mt-2">{action}</div> : null}
    </article>
  )
}
