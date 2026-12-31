import { useEffect, useMemo, useState } from "react"
import { useLocation } from "react-router-dom"
import { BookOpen, MessageCircleQuestion } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useLocale } from "@/contexts/LocaleContext"
import { FAQ_EVENT, HELP_EVENT, getPageHelp, helpArticles } from "@/lib/help"
import { isSystemRoute } from "@/lib/assistant"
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
  const system = isSystemRoute(location.pathname)

  useEffect(() => {
    const onPageHelp = () => {
      if (!system) return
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
  }, [system])

  useEffect(() => {
    setPageHelpOpen(false)
    setFaqOpen(false)
  }, [location.pathname])

  return (
    <>
      <div className="fixed bottom-4 right-4 z-[70] flex flex-col items-end gap-2 print:hidden">
        {system ? (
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
        ) : null}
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

      {system ? <PageHelpModal open={pageHelpOpen} onOpenChange={setPageHelpOpen} help={help} articleHref={article?.href} /> : null}
      <FaqAssistant open={faqOpen} onOpenChange={setFaqOpen} initialQuestion={faqQuestion} mode={system ? "system" : "website"} />
    </>
  )
}
