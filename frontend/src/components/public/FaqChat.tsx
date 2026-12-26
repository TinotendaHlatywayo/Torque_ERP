import { useEffect, useRef, useState } from 'react'

const FAQS: [string, string][] = [
  ['Do you deliver?', 'Online orders are set up for collection at the Rusape branch. Ask the branch about delivery.'],
  ['How do I know a part fits?', 'Choose the option that matches your vehicle, then confirm year, engine and part number with the branch.'],
  ['Are the prices final?', 'Many catalogue prices are estimates or listings in USD. The branch confirms the price before you pay.'],
  ['Are prices shown online?', 'Yes. Every listed part shows its current price, so you can add it to your cart and pay on collection.'],
  ['Can I reserve one part?', 'Yes. Add it to your list and send the list to the branch.'],
]

type Bubble = {
  id: number
  kind: 'in' | 'out'
  text: string
  time: string
  read?: boolean
  typing?: boolean
}

function timeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export function FaqChat() {
  const [bubbles, setBubbles] = useState<Bubble[]>(() => [
    { id: 1, kind: 'in', text: 'Hello 👋 What would you like to know? Tap a question below.', time: timeLabel() },
  ])
  const [asked, setAsked] = useState<Set<number>>(new Set())
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('Automatic answers')
  const [announce, setAnnounce] = useState('')
  const logRef = useRef<HTMLDivElement>(null)
  const runRef = useRef(0)
  const idRef = useRef(1)

  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight
    }
  }, [bubbles])

  const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, reduced ? 0 : ms))
  const push = (kind: Bubble['kind'], text: string, extra: Partial<Bubble> = {}): number => {
    const id = ++idRef.current
    setBubbles((previous) => [...previous, { id, kind, text, time: timeLabel(), ...extra }])
    return id
  }
  const update = (id: number, patch: Partial<Bubble>) =>
    setBubbles((previous) => previous.map((bubble) => (bubble.id === id ? { ...bubble, ...patch } : bubble)))
  const remove = (id: number) => setBubbles((previous) => previous.filter((bubble) => bubble.id !== id))

  const restart = () => {
    runRef.current += 1
    setAsked(new Set())
    setBusy(false)
    setStatus('Automatic answers')
    setAnnounce('')
    const id = ++idRef.current
    setBubbles([{ id, kind: 'in', text: 'Hello 👋 What would you like to know? Tap a question below.', time: timeLabel() }])
  }

  const ask = async (index: number) => {
    if (busy) {
      return
    }
    const run = ++runRef.current
    setBusy(true)
    setAsked((previous) => new Set(previous).add(index))
    const [question, answer] = FAQS[index]

    const outId = push('out', question)
    await wait(450)
    if (run !== runRef.current) return
    update(outId, { read: true })

    setStatus('typing…')
    const dotsId = push('in', '', { typing: true })
    await wait(900)
    if (run !== runRef.current) return
    remove(dotsId)

    const answerId = push('in', '')
    if (!reduced) {
      for (let length = 1; length <= answer.length; length++) {
        update(answerId, { text: answer.slice(0, length) })
        await wait(/[.,]/.test(answer[length - 1]) ? 150 : 18)
        if (run !== runRef.current) return
      }
    }
    update(answerId, { text: answer })
    setStatus('Automatic answers')
    setAnnounce(answer)
    setBusy(false)
  }

  return (
    <div className="wc-stage">
      <div className="wc-intro">
        <h2 id="faq-title">Questions? Just tap and ask.</h2>
        <p>Pick a question and watch the answer come in. For your own vehicle, send the branch the details.</p>
      </div>
      <div className="wc">
        <div className="wc-top">
          <span className="wc-av" aria-hidden="true">
            <img src="/tms-logo-transparent.png" alt="" width={360} height={153} />
          </span>
          <div>
            <strong>Taziva Motor Spares</strong>
            <small>{status}</small>
          </div>
          <button type="button" onClick={restart}>Restart</button>
        </div>
        <div className="wc-log" ref={logRef} tabIndex={0} role="region" aria-label="Chat messages">
          {bubbles.map((bubble) =>
            bubble.typing ? (
              <div key={bubble.id} className="wc-m wc-in wc-dots" aria-hidden="true"><i /><i /><i /></div>
            ) : (
              <div key={bubble.id} className={`wc-m ${bubble.kind === 'in' ? 'wc-in' : 'wc-out'} ${bubble.read ? 'read' : ''}`}>
                <span>{bubble.text}</span>
                <time>{bubble.time}</time>
              </div>
            ),
          )}
        </div>
        <div className="wc-tray">
          <p>Tap a question</p>
          <div className="wc-qs">
            {FAQS.map(([question], index) =>
              asked.has(index) ? null : (
                <button key={question} type="button" disabled={busy} onClick={() => void ask(index)}>
                  {question}
                </button>
              ),
            )}
          </div>
          <a
            className="wc-go"
            href="https://wa.me/?text=Hello%20TMS%2C%20I%20have%20a%20question%20about%20a%20part."
            target="_blank"
            rel="noopener noreferrer"
          >
            Ask the branch on WhatsApp
          </a>
        </div>
        <div className="wc-sr" aria-live="polite">{announce}</div>
      </div>
    </div>
  )
}
