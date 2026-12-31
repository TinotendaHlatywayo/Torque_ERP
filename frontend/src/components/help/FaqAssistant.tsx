import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import { ArrowRight, ExternalLink, LifeBuoy, MessageCircle, RotateCcw, Search, Send, Sparkles } from "lucide-react"
import { useLocation } from "react-router-dom"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useLocale } from "@/contexts/LocaleContext"
import { translateText } from "@/i18n/text"
import { DOCS_BASE_PATH, getPageHelp } from "@/lib/help"
import { faqCategories, faqKnowledge, matchQuestion, type FaqMatch } from "@/lib/kfaq"
import { allowsEntry, assistantGreeting, assistantIntro, suggestedQuestions, websiteRefusal, type AssistantMode } from "@/lib/assistant"

type AssistantLink = {
  label: string
  to: string
  external?: boolean
}

type Message = {
  id: number
  role: "assistant" | "user"
  text: string
  links?: AssistantLink[]
}

type FaqAssistantProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialQuestion?: string
  mode?: AssistantMode
}

function replyForMatch(match: FaqMatch, id: number, mode: AssistantMode): Message {
  if (match.type === "smalltalk") {
    return { id, role: "assistant", text: match.reply ?? "I’m ready to help." }
  }

  if (match.entry) {
    const links = mode === "system"
      ? [
          ...(match.entry.links ?? []).map((link) => ({ ...link, external: true })),
          { label: "Browse all guides", to: DOCS_BASE_PATH, external: true },
        ]
      : []
    return {
      id,
      role: "assistant",
      text: match.entry.answer,
      links: links.length ? links : undefined,
    }
  }

  const candidates = match.candidates.slice(0, 3)
  if (mode === "website") {
    return {
      id,
      role: "assistant",
      text: candidates.length
        ? `I can help with that on the website. Closest topics: ${candidates.map((entry) => entry.question).join("; ")}. Pick one, or ask about products, reservations, orders, or your account.`
        : websiteRefusal(),
      links: candidates.length
        ? candidates.map((entry) => ({
            label: entry.question,
            to: `${DOCS_BASE_PATH}/category/${entry.category}`,
            external: true,
          }))
        : undefined,
    }
  }

  return {
    id,
    role: "assistant",
    text: candidates.length
      ? `I could not find an exact match. Here are the closest system topics: ${candidates.map((entry) => entry.question).join("; ")}. Pick one to open the guide, or ask again with more detail.`
      : "I could not find a matching guide yet. Describe the page, action or error message and I will try again, or open the Help Centre to search the full documentation.",
    links: [
      ...candidates.map((entry) => ({
        label: entry.question,
        to: `${DOCS_BASE_PATH}/category/${entry.category}`,
        external: true,
      })),
      { label: "Open Help Centre", to: DOCS_BASE_PATH, external: true },
    ],
  }
}

export function FaqAssistant({ open, onOpenChange, initialQuestion = "", mode = "system" }: FaqAssistantProps) {
  const location = useLocation()
  const { locale, t } = useLocale()
  const [draft, setDraft] = useState("")
  const [messages, setMessages] = useState<Message[]>([])
  const [promptFilter, setPromptFilter] = useState("")
  const [thinking, setThinking] = useState(false)
  const [typingMessageId, setTypingMessageId] = useState<number | null>(null)
  const [typedText, setTypedText] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const messageIdRef = useRef(0)
  const previousCategoryRef = useRef<string | null>(null)
  const queueRef = useRef<string[]>([])
  const processingRef = useRef(false)
  const thinkTimerRef = useRef<number | null>(null)
  const initialTimerRef = useRef<number | null>(null)
  const typingTimerRef = useRef<number | null>(null)
  const typingStateRef = useRef<{ id: number; full: string; index: number; onComplete?: () => void } | null>(null)
  const processQueueRef = useRef<() => void>(() => {})
  const prefersReducedMotionRef = useRef(false)
  const copy = (value: string) => translateText(value, locale)

  const promptGroups = useMemo(() => {
    if (mode === "website") {
      return [{ id: "customer", label: t("Quick questions"), questions: suggestedQuestions("website") }]
    }
    const pageHelp = getPageHelp(location.pathname)
    const groups = [
      { id: "page", label: t("help.thisPage"), questions: pageHelp.faqs },
      ...faqCategories.map((category) => ({
        id: category.id,
        label: category.label,
        questions: faqKnowledge
          .filter((entry) => entry.category === category.id && allowsEntry("system", entry))
          .map((entry) => entry.question),
      })),
    ]
    const flat = groups.flatMap((g) => g.questions)
    if (flat.length < 6) {
      groups.push({ id: "suggested", label: t("Suggested"), questions: suggestedQuestions("system") })
    }
    return groups
      .map((group) => ({ ...group, questions: [...new Set(group.questions)] }))
      .filter((group) => group.questions.length > 0)
  }, [location.pathname, t, mode])

  const filter = promptFilter.trim().toLowerCase()
  const visibleGroups = filter
    ? promptGroups
        .map((group) => ({
          ...group,
          questions: group.questions.filter((question) => question.toLowerCase().includes(filter)),
        }))
        .filter((group) => group.questions.length > 0)
    : promptGroups

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => {
      prefersReducedMotionRef.current = media.matches
    }
    update()
    media.addEventListener?.("change", update)
    return () => media.removeEventListener?.("change", update)
  }, [])

  const completeTyping = useCallback(() => {
    const state = typingStateRef.current
    if (typingTimerRef.current !== null) {
      window.clearTimeout(typingTimerRef.current)
      typingTimerRef.current = null
    }
    typingStateRef.current = null
    setTypingMessageId(null)
    setTypedText("")
    state?.onComplete?.()
  }, [])

  const revealNext = useCallback(() => {
    const state = typingStateRef.current
    if (!state) return
    const nextIndex = Math.min(state.full.length, state.index + 3)
    state.index = nextIndex
    setTypedText(state.full.slice(0, nextIndex))
    if (nextIndex >= state.full.length) {
      completeTyping()
      return
    }
    typingTimerRef.current = window.setTimeout(revealNext, 16)
  }, [completeTyping])

  const showAssistantReply = useCallback((reply: Message, onComplete?: () => void) => {
    setMessages((current) => [...current, reply])
    if (prefersReducedMotionRef.current || reply.text.length < 24) {
      setTypingMessageId(null)
      setTypedText("")
      onComplete?.()
      return
    }
    typingStateRef.current = { id: reply.id, full: reply.text, index: 0, onComplete }
    setTypingMessageId(reply.id)
    setTypedText("")
    typingTimerRef.current = window.setTimeout(revealNext, 140)
  }, [revealNext])

  const processQueue = useCallback(() => {
    if (processingRef.current) return
    const question = queueRef.current.shift()
    if (!question) return
    processingRef.current = true
    setThinking(true)
    thinkTimerRef.current = window.setTimeout(() => {
      thinkTimerRef.current = null
      const match = matchQuestion(question, locale, previousCategoryRef.current, (entry) => allowsEntry(mode, entry), mode)
      if (match.entry) previousCategoryRef.current = match.entry.category
      const reply = replyForMatch(match, messageIdRef.current++, mode)
      setThinking(false)
      showAssistantReply(reply, () => {
        processingRef.current = false
        processQueueRef.current()
      })
    }, 380)
  }, [locale, mode, showAssistantReply])

  processQueueRef.current = processQueue

  const answerQuestion = useCallback((question: string) => {
    const clean = question.trim()
    if (!clean) return
    completeTyping()
    queueRef.current.push(clean)
    setDraft("")
    setPromptFilter("")
    processQueueRef.current()
  }, [completeTyping])

  const reset = useCallback((question = "") => {
    if (thinkTimerRef.current !== null) window.clearTimeout(thinkTimerRef.current)
    if (initialTimerRef.current !== null) window.clearTimeout(initialTimerRef.current)
    thinkTimerRef.current = null
    initialTimerRef.current = null
    completeTyping()
    queueRef.current = []
    processingRef.current = false
    setThinking(false)
    messageIdRef.current = 0
    previousCategoryRef.current = null
    setPromptFilter("")
    setDraft("")
    setMessages([
      {
        id: messageIdRef.current++,
        role: "assistant",
        text: assistantGreeting(mode),
        links: mode === "system" ? [{ label: "Open Help Centre", to: DOCS_BASE_PATH, external: true }] : undefined,
      },
    ])
    if (question.trim()) {
      initialTimerRef.current = window.setTimeout(() => {
        initialTimerRef.current = null
        answerQuestion(question)
      }, 0)
    }
  }, [answerQuestion, completeTyping, t])

  useEffect(() => {
    if (!open) return
    reset(initialQuestion)
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus())
    return () => window.cancelAnimationFrame(frame)
  }, [initialQuestion, open, reset])

  useEffect(() => {
    if (open) return
    if (thinkTimerRef.current !== null) window.clearTimeout(thinkTimerRef.current)
    if (initialTimerRef.current !== null) window.clearTimeout(initialTimerRef.current)
    thinkTimerRef.current = null
    initialTimerRef.current = null
    completeTyping()
    queueRef.current = []
    processingRef.current = false
    setThinking(false)
  }, [completeTyping, open])

  useEffect(() => () => {
    if (thinkTimerRef.current !== null) window.clearTimeout(thinkTimerRef.current)
    if (initialTimerRef.current !== null) window.clearTimeout(initialTimerRef.current)
    if (typingTimerRef.current !== null) window.clearTimeout(typingTimerRef.current)
  }, [])

  useEffect(() => {
    const element = scrollRef.current
    if (element) element.scrollTop = element.scrollHeight
  }, [messages, thinking, typedText])

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    answerQuestion(draft)
  }

  const lastMessage = messages.length ? messages[messages.length - 1] : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(52rem,calc(100vh-1.5rem))] w-[calc(100%-1rem)] max-w-6xl flex-col overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b border-brand-line bg-brand-ink px-5 py-4 text-white sm:px-6">
          <div className="flex items-start gap-3 pr-12">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-mint text-brand-ink">
              <Sparkles className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <DialogTitle className="font-display text-2xl uppercase tracking-tight text-white sm:text-3xl">
                {t("help.assistant")}
              </DialogTitle>
              <DialogDescription className="mt-1 flex flex-wrap items-center gap-2 text-xs text-white/65">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-brand-mint" aria-hidden="true" />
                  {t("Online · answers instantly")}
                </span>
                <span aria-hidden="true">·</span>
                <span>{t(assistantIntro(mode))}</span>
              </DialogDescription>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => reset()}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/20 text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-mint"
                aria-label={t("Start over")}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </DialogHeader>

        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <div className="flex min-h-0 flex-1 flex-col">
            <div
              ref={scrollRef}
              role="log"
              aria-live="off"
              aria-label={t("help.conversation")}
              data-i18n-skip
              className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-brand-surface/60 px-4 py-5 sm:px-6"
            >
              {messages.map((message) => {
                const isTyping = message.id === typingMessageId
                const visibleText = isTyping ? typedText : message.text
                const isAssistant = message.role === "assistant"
                return (
                  <div key={message.id} className={isAssistant ? "mr-auto max-w-[92%]" : "ml-auto max-w-[88%]"}>
                    <p className="mb-1.5 px-1 text-[10px] font-bold uppercase tracking-[0.18em] text-brand-muted">
                      {isAssistant ? t("help.assistant") : t("help.you")}
                    </p>
                    <div className={isAssistant
                      ? "rounded-2xl rounded-bl-sm border border-brand-line bg-white px-4 py-3 text-[0.98rem] leading-relaxed text-brand-ink shadow-inset"
                      : "rounded-2xl rounded-br-sm bg-brand-ink px-4 py-3 text-[0.98rem] leading-relaxed text-white"}>
                      <p className="flex items-start gap-2">
                        {isAssistant ? <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand-signal" aria-hidden="true" /> : null}
                        <span>
                          {copy(visibleText)}
                          {isTyping ? (
                            <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-brand-signal align-middle" aria-hidden="true" />
                          ) : null}
                        </span>
                      </p>
                      {!isTyping && message.links?.length ? (
                        <div className="mt-3 flex flex-col gap-1.5 border-t border-brand-line pt-3">
                          {message.links.map((link) => (
                            <a
                              key={`${link.label}-${link.to}`}
                              href={link.to}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-10 items-center justify-between gap-2 rounded-md px-2 text-left text-sm font-bold text-brand-signal-deep hover:bg-brand-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                            >
                              <span>{copy(link.label)}</span>
                              <span className="inline-flex items-center gap-1">
                                {link.external ? <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                              </span>
                            </a>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>
                )
              })}
              {thinking ? (
                <div className="mr-auto max-w-[92%]">
                  <p className="mb-1.5 px-1 text-[10px] font-bold uppercase tracking-[0.18em] text-brand-muted">{t("help.assistant")}</p>
                  <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-brand-line bg-white px-4 py-4 shadow-inset" aria-label={t("help.checking")}>
                    <span className="h-2 w-2 animate-bounce rounded-full bg-brand-signal" aria-hidden="true" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-brand-signal [animation-delay:120ms]" aria-hidden="true" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-brand-signal [animation-delay:240ms]" aria-hidden="true" />
                  </div>
                </div>
              ) : null}
            </div>
            <p className="sr-only" aria-live="polite" aria-atomic="true">
              {!thinking && !typingMessageId && lastMessage?.role === "assistant" ? `${t("help.assistant")}: ${lastMessage.text}` : ""}
            </p>

            <form onSubmit={submit} className="flex shrink-0 items-center gap-2 border-t border-brand-line bg-white px-4 py-3 sm:px-6">
              <label htmlFor="faq-question" className="sr-only">{t("Type your question")}</label>
              <input
                ref={inputRef}
                id="faq-question"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={t("help.askAnything")}
                maxLength={240}
                className="h-12 min-w-0 flex-1 rounded-lg border border-brand-line bg-white px-3 text-[0.98rem] text-brand-ink placeholder:text-brand-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
              />
              <Button type="submit" variant="signal" className="h-12 w-12 p-0" disabled={!draft.trim()} aria-label={t("Send question")}>
                <Send className="h-4 w-4" aria-hidden="true" />
              </Button>
            </form>
          </div>

          <aside className="flex max-h-72 shrink-0 flex-col border-t border-brand-line bg-white md:max-h-none md:w-80 md:border-l md:border-t-0">
            <div className="shrink-0 border-b border-brand-line px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="data-label">{t("help.quickQuestions")}</p>
                  <p className="mt-1 text-xs leading-relaxed text-brand-muted">{t("help.quickQuestionsHint")}</p>
                </div>
                <LifeBuoy className="h-5 w-5 shrink-0 text-brand-signal" aria-hidden="true" />
              </div>
              {mode === "system" ? (
                <div className="mt-3 flex items-center gap-2 rounded-lg border border-brand-line bg-brand-surface px-2.5">
                  <Search className="h-4 w-4 shrink-0 text-brand-muted" aria-hidden="true" />
                  <label htmlFor="faq-prompt-filter" className="sr-only">{t("help.filterQuestions")}</label>
                  <input
                    id="faq-prompt-filter"
                    value={promptFilter}
                    onChange={(event) => setPromptFilter(event.target.value)}
                    placeholder={t("help.filterQuestionsPlaceholder")}
                    className="h-10 min-w-0 flex-1 bg-transparent text-sm text-brand-ink placeholder:text-brand-muted focus-visible:outline-none"
                  />
                </div>
              ) : null}
            </div>
            <div data-i18n-skip className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 py-3">
              {visibleGroups.length ? visibleGroups.map((group) => (
                <section key={group.id} aria-labelledby={`faq-group-${group.id}`}>
                  <h3 id={`faq-group-${group.id}`} className="px-1 text-[10px] font-bold uppercase tracking-[0.18em] text-brand-muted">
                    {copy(group.label)}
                  </h3>
                  <div className="mt-2 flex flex-col gap-1.5">
                    {group.questions.map((question) => (
                      <button
                        key={question}
                        type="button"
                        onClick={() => answerQuestion(question)}
                        className="min-h-10 rounded-lg border border-brand-line bg-white px-3 text-left text-xs font-bold leading-snug text-brand-ink hover:border-brand-signal hover:bg-brand-surface hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                      >
                        {copy(question)}
                      </button>
                    ))}
                  </div>
                </section>
              )) : (
                <p className="px-1 py-4 text-sm text-brand-muted">{t("help.noMatchingQuestions")}</p>
              )}
            </div>
          </aside>
        </div>
      </DialogContent>
    </Dialog>
  )
}
