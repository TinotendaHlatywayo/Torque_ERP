import { useEffect, useMemo, useState } from "react"
import { Link, useLocation } from "react-router-dom"
import { BookOpen, LifeBuoy, MessageCircleQuestion } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useLocale } from "@/contexts/LocaleContext"
import { DOCS_BASE_PATH, FAQ_EVENT, HELP_EVENT, getPageHelp, helpArticles } from "@/lib/help"
import { FaqAssistant } from "./FaqAssistant"
import { PageHelpModal } from "./PageHelpModal"

export function HelpDock() {
  const location = useLocation()
  const { t } = useLocale()
  const [pageHelpOpen, setPageHelpOpen] = useState(false)
  const [faqOpen, setFaqOpen] = useState(false)
  const [faqQuestion, setFaqQuestion] = useState("")
  const help = useMemo(() => getPageHelp(location.pathname), [location.pathname])
  const article = helpArticles.find((item) => item.title === help.title)

  useEffect(() => {
    const onPageHelp = () => {
      setFaqOpen(false)
      setPageHelpOpen(true)
    }
    const onFaq = (event: Event) => {
      const detail = (event as CustomEvent<{ question?: string }>).detail
      setPageHelpOpen(false)
      setFaqQuestion(detail?.question ?? "")
      setFaqOpen(true)
    }

    window.addEventListener(HELP_EVENT, onPageHelp)
    window.addEventListener(FAQ_EVENT, onFaq)
    return () => {
      window.removeEventListener(HELP_EVENT, onPageHelp)
      window.removeEventListener(FAQ_EVENT, onFaq)
    }
  }, [])

  useEffect(() => {
    setPageHelpOpen(false)
    setFaqOpen(false)
  }, [location.pathname])

  return (
    <>
      <div className="fixed bottom-4 right-4 z-[70] flex flex-col items-end gap-2 print:hidden">
        <Link
          to={DOCS_BASE_PATH}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t("help.centre")}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-brand-line bg-white px-3 text-brand-ink shadow-editorial transition-colors hover:border-brand-signal hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal focus-visible:ring-offset-2"
        >
          <LifeBuoy className="h-4 w-4" aria-hidden="true" />
          <span className="hidden text-sm font-bold sm:inline">{t("help.centre")}</span>
        </Link>
        <Button
          type="button"
          variant="secondary"
          className="min-h-11 rounded-full bg-brand-ink px-3 text-white shadow-editorial hover:bg-brand-green-deep"
          onClick={() => setPageHelpOpen(true)}
          aria-label={t("help.pageGuide")}
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          <span className="hidden text-sm font-bold sm:inline">{t("help.pageGuide")}</span>
        </Button>
        <Button
          type="button"
          variant="signal"
          className="min-h-12 rounded-full px-4 shadow-editorial"
          onClick={() => {
            setFaqQuestion("")
            setFaqOpen(true)
          }}
          aria-label={t("help.assistant")}
        >
          <MessageCircleQuestion className="h-5 w-5" aria-hidden="true" />
          <span className="hidden text-sm font-bold sm:inline">{t("Ask assistant")}</span>
        </Button>
      </div>

      <PageHelpModal open={pageHelpOpen} onOpenChange={setPageHelpOpen} help={help} articleHref={article?.href} />
      <FaqAssistant open={faqOpen} onOpenChange={setFaqOpen} initialQuestion={faqQuestion} />
    </>
  )
}
