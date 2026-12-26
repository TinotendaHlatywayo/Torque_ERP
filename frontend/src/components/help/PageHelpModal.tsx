import { BookOpen, ExternalLink, MessageCircleQuestion } from "lucide-react"
import { useNavigate } from "react-router-dom"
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
import { FAQ_EVENT, type PageHelp } from "@/lib/help"

type PageHelpModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  help: PageHelp
  articleHref?: string
}

export function PageHelpModal({ open, onOpenChange, help, articleHref }: PageHelpModalProps) {
  const navigate = useNavigate()
  const { locale, t } = useLocale()
  const copy = (value: string) => translateText(value, locale)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[min(88vh,52rem)] w-[calc(100%-1.5rem)] max-w-3xl overflow-y-auto p-0">
        <div className="sticky top-0 z-10 border-b border-brand-line bg-white/95 px-6 py-5 backdrop-blur-sm sm:px-8">
          <DialogHeader>
            <p className="data-label">{t("help.pageGuide")}</p>
            <DialogTitle className="mt-2 text-3xl sm:text-4xl">{copy(help.title)}</DialogTitle>
            <DialogDescription className="max-w-2xl text-[0.95rem] leading-relaxed">
              {copy(help.summary)}
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="space-y-8 px-6 py-6 sm:px-8">
          <section aria-labelledby="page-help-workflow">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-green-deep text-white">
                <BookOpen className="h-4 w-4" aria-hidden="true" />
              </span>
              <h3 id="page-help-workflow" className="font-display text-xl font-bold text-brand-ink">
                {t("Step-by-step workflow")}
              </h3>
            </div>
            <ol className="mt-4 space-y-3">
              {help.workflow.map((step, index) => (
                <li key={step} className="flex gap-3 rounded-lg border border-brand-line bg-brand-surface/60 p-3 text-[0.95rem] leading-relaxed text-brand-ink">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-ink text-xs font-bold text-white" aria-hidden="true">
                    {index + 1}
                  </span>
                  <span>{copy(step)}</span>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="page-help-details">
            <h3 id="page-help-details" className="font-display text-xl font-bold text-brand-ink">
              {t("Things to know")}
            </h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {Object.entries(help.details).map(([label, value]) => (
                <div key={label} className="rounded-lg border border-brand-line bg-white p-4">
                  <p className="text-sm font-bold text-brand-signal-deep">{copy(label)}</p>
                  <p className="mt-2 text-[0.95rem] leading-relaxed text-brand-muted">{copy(value)}</p>
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="page-help-faqs">
            <h3 id="page-help-faqs" className="font-display text-xl font-bold text-brand-ink">
              {t("Common questions")}
            </h3>
            <div className="mt-4 flex flex-wrap gap-2">
              {help.faqs.map((question) => (
                <Button
                  key={question}
                  type="button"
                  variant="outline"
                  className="min-h-11 justify-start text-left"
                  onClick={() => {
                    onOpenChange(false)
                    window.dispatchEvent(new CustomEvent(FAQ_EVENT, { detail: { question } }))
                  }}
                >
                  <MessageCircleQuestion className="h-4 w-4" aria-hidden="true" />
                  {copy(question)}
                </Button>
              ))}
            </div>
          </section>
        </div>

        <div className="sticky bottom-0 z-10 flex flex-wrap gap-3 border-t border-brand-line bg-white/95 px-6 py-4 backdrop-blur-sm sm:px-8">
          {articleHref ? (
            <Button
              type="button"
              variant="signal"
              className="min-h-11"
              onClick={() => {
                onOpenChange(false)
                navigate(articleHref)
              }}
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              {t("Read the full article")}
            </Button>
          ) : null}
          <Button type="button" variant="outline" className="min-h-11" onClick={() => onOpenChange(false)}>
            {t("Got it, close guide")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
