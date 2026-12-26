import { Languages } from "lucide-react"
import { useLocale } from "@/contexts/LocaleContext"
import { Select } from "@/components/ui/select"
import type { Locale } from "@/i18n"

type LanguageSwitcherProps = {
  id?: string
  className?: string
  compact?: boolean
}

export function LanguageSwitcher({ id = "language-switcher", className = "w-32", compact = false }: LanguageSwitcherProps) {
  const { locale, locales, setLocale } = useLocale()

  return (
    <label className={compact ? "relative inline-flex items-center" : "relative inline-flex items-center gap-2"}>
      <Languages className="h-4 w-4 text-brand-muted" aria-hidden="true" />
      {!compact ? <span className="sr-only">Language</span> : null}
      <Select
        id={id}
        value={locale}
        onChange={(event) => setLocale(event.target.value as Locale)}
        aria-label="Language"
        className={className}
      >
        {(Object.entries(locales) as [Locale, string][]).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </Select>
    </label>
  )
}
