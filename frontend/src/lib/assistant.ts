export type AssistantMode = "system" | "website"

export function isSystemRoute(pathname: string): boolean {
  return /^(\/(app|platform|docs|login|help))(\/|$)/.test(pathname)
}

const SYSTEM_ONLY_CATEGORIES = new Set([
  "workspace",
  "sales",
  "stock",
  "people",
  "operations",
  "reports",
  "platform",
  "troubleshooting",
])

const PUBLIC_CATEGORIES = new Set(["public-website"])

const SYSTEM_ONLY_ENTRY_IDS = new Set([
  "sign-in",
  "page-help",
  "where-is-help",
  "what-is-tms",
  "create-product",
  "product-not-online",
  "pos-sale",
  "posted-sale-edit",
  "receipt",
  "customer-balance",
  "loyalty",
  "stock-adjustment",
  "negative-stock",
  "stock-transfer",
  "inventory-intelligence",
  "create-user",
  "employee-vs-user",
  "payroll",
  "hr-records",
  "forecast-unavailable",
  "branch-excluded",
  "currency-groups",
  "concentration-risk",
  "impersonate-safely",
  "platform-permissions",
  "draft-not-visible",
  "rollback-publish",
])

const SYSTEM_ONLY_KEYWORDS = [
  "erp", "pos", "payroll", "stock transfer", "adjustment", "impersonat", "platform console",
  "user", "role", "permission", "audit log", "sync center", "workshop job", "employee",
  "stocktake", "reorder", "analytics", "forecast", "dashboard", "branch console",
  "content studio", "publish", "rollback", "create product", "sales history",
]

export function isSystemEntry(entry: { id: string; category: string; question: string; keywords: string[] }): boolean {
  if (SYSTEM_ONLY_CATEGORIES.has(entry.category)) return true
  if (PUBLIC_CATEGORIES.has(entry.category)) return false
  if (SYSTEM_ONLY_ENTRY_IDS.has(entry.id)) return true
  const hay = `${entry.id} ${entry.question} ${entry.keywords.join(" ")}`.toLowerCase()
  return SYSTEM_ONLY_KEYWORDS.some((k) => hay.includes(k))
}

export function isPublicEntry(entry: { id: string; category: string; question: string; keywords: string[] }): boolean {
  if (PUBLIC_CATEGORIES.has(entry.category)) return true
  if (SYSTEM_ONLY_CATEGORIES.has(entry.category)) return false
  // mixed categories: public-safe unless clearly system-only
  return !isSystemEntry(entry)
}

export function allowsEntry(mode: AssistantMode, entry: { id: string; category: string; question: string; keywords: string[] }): boolean {
  return mode === "system" ? true : isPublicEntry(entry)
}

export const WEBSITE_SUGGESTED_QUESTIONS = [
  "How do I find a spare on the website?",
  "How do I order spares online?",
  "How do I reserve a part that is out of stock?",
  "How do I check my reservation status?",
  "Where can I see my orders?",
  "Where is Taziva Motor Spares located?",
  "How do I change the language?",
  "Where can I find my reservations?",
  "How do I filter the shop?",
  "What is the public website for?",
]

export const SYSTEM_SUGGESTED_QUESTIONS = [
  "How do I sign in to the ERP?",
  "How do I complete a POS sale?",
  "How do I create a product in the ERP?",
  "How do I transfer stock between branches?",
  "How do I create a user and set permissions?",
  "When should I adjust stock?",
  "How do I reprint a receipt?",
  "How do I prepare payroll?",
  "Why is stock negative?",
  "What does MAE mean?",
  "How does inventory intelligence help?",
  "How do I impersonate a branch safely?",
]

export function suggestedQuestions(mode: AssistantMode): string[] {
  return mode === "system" ? SYSTEM_SUGGESTED_QUESTIONS : WEBSITE_SUGGESTED_QUESTIONS
}

export function websiteRefusal(): string {
  return "I can help with shopping, reservations, orders, your account, and contacting Taziva Motor Spares. For staff/system help, please sign in to the team workspace."
}

export function assistantGreeting(mode: AssistantMode): string {
  if (mode === "system") {
    return "Hello! I’m the TMS system assistant for staff. Ask me how to use any ERP page or workflow — POS, stock, products, users, payroll, reports, and more."
  }
  return "Hello! I’m the Taziva Motor Spares assistant. Ask me about finding spares, ordering, reservations, your account, or contacting our Rusape branch."
}

export function assistantIntro(mode: AssistantMode): string {
  return mode === "system"
    ? "Staff help for every system workflow."
    : "Customer help for shopping, reservations, and support."
}
