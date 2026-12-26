import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import {
  defaultLocale,
  isLocale,
  localeDirections,
  localeLabels,
  t as translate,
  type Locale,
} from "@/i18n"
import { translateText } from "@/i18n/text"

interface LocaleContextType {
  locale: Locale
  locales: typeof localeLabels
  setLocale: (locale: Locale) => void
  t: (key: string) => string
}

const STORAGE_KEY = "locale"
const textOriginals = new Map<Text, string>()
const attributeOriginals = new Map<Element, Map<string, string>>()
let applyingTranslations = false

const LocaleContext = createContext<LocaleContextType | undefined>(undefined)

function shouldSkip(element: Element): boolean {
  return element.closest("script, style, noscript, [data-i18n-skip], [contenteditable='true']") !== null
}

function restoreOriginals(): void {
  for (const [node, original] of textOriginals) {
    if (node.nodeValue !== original) {
      node.nodeValue = original
    }
  }

  for (const [element, attributes] of attributeOriginals) {
    for (const [name, original] of attributes) {
      if (element.getAttribute(name) !== original) {
        element.setAttribute(name, original)
      }
    }
  }
}

function translateTextNodes(root: ParentNode, locale: Locale): void {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement
      if (!parent || shouldSkip(parent)) {
        return NodeFilter.FILTER_REJECT
      }

      return NodeFilter.FILTER_ACCEPT
    },
  })

  let node = walker.nextNode()
  while (node) {
    const textNode = node as Text
    const current = textNode.nodeValue ?? ""
    const source = current.trim()

    if (source) {
      if (!textOriginals.has(textNode)) {
        textOriginals.set(textNode, current)
      }

      const original = textOriginals.get(textNode) ?? current
      const translated = translateText(original, locale)

      if (translated !== original && textNode.nodeValue !== translated) {
        textNode.nodeValue = translated
      }
    }

    node = walker.nextNode()
  }
}

function translateAttributes(root: ParentNode, locale: Locale): void {
  root.querySelectorAll<HTMLElement>("[placeholder], [title], [aria-label]").forEach((element) => {
    if (shouldSkip(element)) {
      return
    }

    let attributes = attributeOriginals.get(element)
    if (!attributes) {
      attributes = new Map<string, string>()
      attributeOriginals.set(element, attributes)
    }

    for (const name of ["placeholder", "title", "aria-label"]) {
      const current = element.getAttribute(name)
      if (current === null) {
        continue
      }

      if (!attributes.has(name)) {
        attributes.set(name, current)
      }

      const original = attributes.get(name) ?? current
      const translated = translateText(original, locale)

      if (translated !== current) {
        element.setAttribute(name, translated)
      }
    }
  })
}

function applyTranslations(locale: Locale): void {
  if (typeof document === "undefined") {
    return
  }

  applyingTranslations = true
  document.documentElement.lang = locale
  document.documentElement.dir = localeDirections[locale]
  restoreOriginals()

  if (locale !== defaultLocale) {
    translateTextNodes(document.body, locale)
    translateAttributes(document.body, locale)
  }

  applyingTranslations = false
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    if (typeof window === "undefined") {
      return defaultLocale
    }

    const stored = window.localStorage.getItem(STORAGE_KEY)
    return isLocale(stored) ? stored : defaultLocale
  })
  const localeRef = useRef(locale)

  useEffect(() => {
    localeRef.current = locale
    applyTranslations(locale)
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, locale)
    }
  }, [locale])

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && isLocale(event.newValue)) {
        setLocaleState(event.newValue)
      }
    }

    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [])

  useEffect(() => {
    if (typeof MutationObserver === "undefined") {
      return
    }

    let frame = 0
    const observer = new MutationObserver(() => {
      if (applyingTranslations) {
        return
      }

      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => applyTranslations(localeRef.current))
    })

    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["placeholder", "title", "aria-label"],
    })

    return () => {
      window.cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [])

  const setLocale = useCallback((next: Locale) => setLocaleState(next), [])
  const t = useCallback((key: string) => translate(locale, key), [locale])
  const value = useMemo<LocaleContextType>(() => ({ locale, locales: localeLabels, setLocale, t }), [locale, setLocale, t])

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

export function useLocale() {
  const context = useContext(LocaleContext)
  if (context === undefined) {
    throw new Error("useLocale must be used within a LocaleProvider")
  }

  return context
}
