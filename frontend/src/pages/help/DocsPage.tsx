import { useState, type FormEvent } from "react"
import { Link, useParams, useSearchParams } from "react-router-dom"
import { ArrowLeft, ArrowRight, BookOpen, MessageCircleQuestion, Search } from "lucide-react"
import { PublicShell } from "@/components/layout/PublicShell"
import { Button } from "@/components/ui/button"
import { usePageMeta } from "@/hooks/usePageMeta"
import { useLocale } from "@/contexts/LocaleContext"
import { translateText } from "@/i18n/text"
import {
  DOCS_BASE_PATH,
  articlesInCategory,
  findHelpArticle,
  getCategory,
  helpArticles,
  helpCategories,
  openAssistant,
  searchHelp,
  type HelpArticle,
  type PageHelp,
} from "@/lib/help"

export default function DocsPage() {
  const { category, slug } = useParams()
  const [params, setParams] = useSearchParams()
  const { locale, t } = useLocale()
  const [search, setSearch] = useState(params.get("q") ?? "")
  const [feedback, setFeedback] = useState("")
  const query = params.get("q") ?? ""
  const copy = (value: string) => translateText(value, locale)
  const article = category && slug ? findHelpArticle(category, slug) : undefined
  const selectedCategory = category ? getCategory(category) : undefined
  const categoryArticles = category ? articlesInCategory(category) : []
  const results = query ? searchHelp(query) : []

  const metaTitle = article
    ? `${copy(article.title)} | ${t("help.docs")}`
    : `${t("help.centre")} | ${t("help.docs")}`
  usePageMeta(metaTitle, t("Detailed procedures, checks and troubleshooting for every page."))

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const term = search.trim()
    setFeedback("")
    setParams(term ? { q: term } : {})
  }

  return (
    <PublicShell>
      <div className="border-b border-brand-line bg-white">
        <div className="public-container py-8 sm:py-10">
          <p className="editorial-kicker">{t("help.docs")}</p>
          <h1 className="display-title mt-3 text-5xl sm:text-6xl">{t("Help Centre")}</h1>
          <p className="mt-4 max-w-2xl text-[1.05rem] leading-relaxed text-brand-muted">
            {t("Step-by-step guides for every module")}. {t("Detailed procedures, checks and troubleshooting for every page.")}
          </p>
          <form onSubmit={submit} role="search" className="mt-6 flex w-full max-w-2xl flex-col gap-2 sm:flex-row">
            <label htmlFor="docs-search" className="sr-only">{t("Search documentation")}</label>
            <input
              id="docs-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("Search documentation")}
              maxLength={100}
              className="h-12 min-w-0 flex-1 rounded-lg border border-brand-line bg-white px-4 text-[1rem] text-brand-ink placeholder:text-brand-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
            />
            <Button type="submit" variant="signal" className="min-h-12 px-6">
              <Search className="h-4 w-4" aria-hidden="true" />
              {t("common.search")}
            </Button>
          </form>
        </div>
      </div>

      <div className="public-container py-8 sm:py-10">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm font-bold text-brand-muted">
          <Link to={DOCS_BASE_PATH} className="hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal">
            {t("Help Centre")}
          </Link>
          {category ? (
            <>
              <span aria-hidden="true">/</span>
              {selectedCategory ? (
                <Link to={`${DOCS_BASE_PATH}/category/${category}`} className="hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal">
                  {copy(selectedCategory.label)}
                </Link>
              ) : (
                <span>{category}</span>
              )}
            </>
          ) : null}
          {article ? (
            <>
              <span aria-hidden="true">/</span>
              <span className="text-brand-ink">{copy(article.title)}</span>
            </>
          ) : null}
        </nav>

        {article ? (
          <ArticleView article={article} copy={copy} feedback={feedback} setFeedback={setFeedback} />
        ) : slug ? (
          <NotFoundView message="This documentation article could not be found." />
        ) : selectedCategory ? (
          <CategoryView categoryLabel={copy(selectedCategory.label)} description={copy(selectedCategory.description)} articles={categoryArticles} copy={copy} />
        ) : category ? (
          <NotFoundView message="This documentation category could not be found." />
        ) : query ? (
          <SearchView results={results} query={query} copy={copy} />
        ) : (
          <HomeView copy={copy} />
        )}
      </div>
    </PublicShell>
  )
}

type ArticleViewProps = {
  article: PageHelp
  copy: (value: string) => string
  feedback: string
  setFeedback: (value: string) => void
}

function ArticleView({ article, copy, feedback, setFeedback }: ArticleViewProps) {
  const { t } = useLocale()
  const related = helpArticles
    .filter((item) => item.category === article.category && item.title !== article.title)
    .slice(0, 4)

  return (
    <article className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="min-w-0">
        <p className="data-label">{t("help.docs")}</p>
        <h2 className="display-title mt-3 text-4xl sm:text-5xl">{copy(article.title)}</h2>
        <p className="mt-4 max-w-3xl text-[1.05rem] leading-relaxed text-brand-muted">{copy(article.summary)}</p>

        <section className="mt-8" aria-labelledby="docs-workflow">
          <h3 id="docs-workflow" className="font-display text-2xl font-bold text-brand-ink">{t("Step-by-step workflow")}</h3>
          <ol className="mt-4 space-y-3">
            {article.workflow.map((step, index) => (
              <li key={step} className="flex gap-3 rounded-lg border border-brand-line bg-white p-4 text-[1rem] leading-relaxed text-brand-ink">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-ink text-sm font-bold text-white" aria-hidden="true">
                  {index + 1}
                </span>
                <span>{copy(step)}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-8" aria-labelledby="docs-details">
          <h3 id="docs-details" className="font-display text-2xl font-bold text-brand-ink">{t("Things to know")}</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {Object.entries(article.details).map(([label, value]) => (
              <div key={label} className="rounded-lg border border-brand-line bg-white p-4">
                <p className="text-sm font-bold text-brand-signal-deep">{copy(label)}</p>
                <p className="mt-2 text-[0.98rem] leading-relaxed text-brand-muted">{copy(value)}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-8 rounded-xl border border-brand-line bg-white p-5" aria-labelledby="docs-questions">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 id="docs-questions" className="font-display text-2xl font-bold text-brand-ink">{t("Common questions")}</h3>
            <Button type="button" variant="outline" className="min-h-11" onClick={() => openAssistant()}>
              <MessageCircleQuestion className="h-4 w-4" aria-hidden="true" />
              {t("Ask assistant")}
            </Button>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {article.faqs.map((question) => (
              <button
                key={question}
                type="button"
                className="min-h-11 rounded-full border border-brand-line bg-brand-surface px-4 text-left text-sm font-bold text-brand-ink hover:border-brand-signal hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
                onClick={() => openAssistant(question)}
              >
                {copy(question)}
              </button>
            ))}
          </div>
        </section>

        <div className="mt-8 flex flex-wrap items-center gap-3 rounded-xl border border-brand-line bg-brand-surface/70 p-4">
          <p className="mr-auto text-sm font-bold text-brand-ink">{t("Was this helpful?")}</p>
          <Button type="button" variant={feedback === "yes" ? "signal" : "outline"} className="min-h-11" onClick={() => setFeedback("yes")}>
            {t("Helpful")}
          </Button>
          <Button type="button" variant={feedback === "no" ? "signal" : "outline"} className="min-h-11" onClick={() => setFeedback("no")}>
            {t("Not helpful")}
          </Button>
          {feedback ? <p className="w-full text-sm font-bold text-brand-green-deep">Thanks for the feedback.</p> : null}
        </div>
      </div>

      <aside className="space-y-4" aria-label="Related documentation">
        <div className="rounded-xl border border-brand-line bg-white p-5">
          <p className="data-label">{t("Related articles")}</p>
          <div className="mt-3 flex flex-col gap-1">
            {related.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className="inline-flex min-h-11 items-center justify-between gap-2 rounded-md px-2 text-sm font-bold text-brand-ink hover:bg-brand-surface hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
              >
                <span>{copy(item.title)}</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
        <div className="rounded-xl bg-brand-ink p-5 text-white">
          <BookOpen className="h-5 w-5 text-brand-mint" aria-hidden="true" />
          <p className="mt-3 font-display text-xl font-bold">{t("Get quick answers")}</p>
          <p className="mt-2 text-sm leading-relaxed text-white/65">{t("Automated assistant. Ask about any module or workflow.")}</p>
          <Button type="button" variant="signal" className="mt-4 min-h-11 w-full" onClick={() => openAssistant()}>
            {t("Ask assistant")}
          </Button>
        </div>
      </aside>
    </article>
  )
}

function HomeView({ copy }: { copy: (value: string) => string }) {
  const { t } = useLocale()

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-brand-ink">{t("Browse by category")}</h2>
          <p className="mt-1 text-sm text-brand-muted">{helpArticles.length} {t("articles in this help centre")}</p>
        </div>
        <Button type="button" variant="outline" className="min-h-11" onClick={() => openAssistant()}>
          <MessageCircleQuestion className="h-4 w-4" aria-hidden="true" />
          {t("Ask assistant")}
        </Button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {helpCategories.map((category) => {
          const count = articlesInCategory(category.slug).length
          return (
            <Link
              key={category.slug}
              to={`${DOCS_BASE_PATH}/category/${category.slug}`}
              className="group rounded-xl border border-brand-line bg-white p-5 transition-colors hover:border-brand-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
            >
              <p className="font-display text-xl font-bold text-brand-ink group-hover:text-brand-signal-deep">{copy(category.label)}</p>
              <p className="mt-2 text-[0.95rem] leading-relaxed text-brand-muted">{copy(category.description)}</p>
              <p className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-brand-signal-deep">
                {count} {t("articles")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </p>
            </Link>
          )
        })}
      </div>

      <section className="mt-10" aria-labelledby="docs-all-articles">
        <h2 id="docs-all-articles" className="font-display text-2xl font-bold text-brand-ink">{t("All articles")}</h2>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {helpArticles.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              className="inline-flex min-h-12 items-center justify-between gap-3 rounded-lg border border-brand-line bg-white px-4 text-sm font-bold text-brand-ink hover:border-brand-signal hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
            >
              <span>{copy(item.title)}</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}

function CategoryView({ categoryLabel, description, articles, copy }: { categoryLabel: string; description: string; articles: HelpArticle[]; copy: (value: string) => string }) {
  const { t } = useLocale()

  return (
    <div className="mt-6">
      <h2 className="display-title text-4xl sm:text-5xl">{categoryLabel}</h2>
      <p className="mt-3 max-w-2xl text-[1.05rem] leading-relaxed text-brand-muted">{description}</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {articles.map((item) => (
          <Link
            key={item.href}
            to={item.href}
            className="group rounded-xl border border-brand-line bg-white p-5 transition-colors hover:border-brand-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
          >
            <p className="font-display text-xl font-bold text-brand-ink group-hover:text-brand-signal-deep">{copy(item.title)}</p>
            <p className="mt-2 text-[0.95rem] leading-relaxed text-brand-muted">{copy(item.summary)}</p>
            <p className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-brand-signal-deep">
              {t("Read the full article")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </p>
          </Link>
        ))}
      </div>
    </div>
  )
}

function SearchView({ results, query, copy }: { results: HelpArticle[]; query: string; copy: (value: string) => string }) {
  const { t } = useLocale()

  return (
    <div className="mt-6">
      <h2 className="font-display text-2xl font-bold text-brand-ink">
        {t("Search results")} · {query}
      </h2>
      {results.length ? (
        <div className="mt-4 grid gap-3">
          {results.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              className="rounded-xl border border-brand-line bg-white p-5 hover:border-brand-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
            >
              <p className="font-display text-xl font-bold text-brand-ink">{copy(item.title)}</p>
              <p className="mt-2 text-[0.95rem] leading-relaxed text-brand-muted">{copy(item.summary)}</p>
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-brand-line bg-white p-8 text-center">
          <Search className="mx-auto h-6 w-6 text-brand-muted" aria-hidden="true" />
          <p className="mt-3 font-display text-xl font-bold text-brand-ink">{t("No articles found")}</p>
          <p className="mt-2 text-sm text-brand-muted">{t("Try a different search term.")}</p>
          <Button type="button" variant="outline" className="mt-4 min-h-11" onClick={() => openAssistant(query)}>
            {t("Ask assistant")}
          </Button>
        </div>
      )}
    </div>
  )
}

function NotFoundView({ message }: { message: string }) {
  const { locale, t } = useLocale()
  const copy = (value: string) => translateText(value, locale)

  return (
    <div className="mt-8 rounded-xl border border-brand-line bg-white p-8 text-center">
      <BookOpen className="mx-auto h-6 w-6 text-brand-muted" aria-hidden="true" />
      <p className="mt-3 font-display text-2xl font-bold text-brand-ink">{t("Article not found")}</p>
      <p className="mt-2 text-sm text-brand-muted">{copy(message)}</p>
      <Link
        to={DOCS_BASE_PATH}
        className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg border border-brand-line px-4 text-sm font-bold text-brand-ink hover:border-brand-signal hover:text-brand-signal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t("Back to documentation")}
      </Link>
    </div>
  )
}
