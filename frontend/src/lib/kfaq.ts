import { helpArticles, helpCategories } from "./help"

export type FaqEntry = {
  id: string
  category: string
  question: string
  answer: string
  keywords: string[]
  phrasings?: string[]
  links?: Array<{ label: string; to: string }>
  weight?: number
}

export const faqCategories = helpCategories.map(({ slug, label }) => ({ id: slug, label }))

const manualFaqEntries: FaqEntry[] = [
  {
    id: "what-is-tms",
    category: "getting-started",
    question: "What is TMS ERP?",
    answer: "TMS ERP connects the public spares storefront with branch stock, sales, customer, workshop, payroll and reporting workflows. Staff work in the branch workspace while customers use the public website.",
    keywords: ["tms", "erp", "system", "platform", "overview", "what"],
    phrasings: ["what is tms", "what does tms do", "tell me about the system"],
    links: [{ label: "Read the home guide", to: "/docs/public-website/public-website-home" }],
  },
  {
    id: "change-language",
    category: "getting-started",
    question: "How do I change the language?",
    answer: "Use the Language selector in the header of the ERP, public website or platform pages. Choose English, Shona, Ndebele, Afrikaans, Français, Português, Kiswahili or Español. Your choice is saved on this device and applied to the website and workspace.",
    keywords: ["language", "translate", "shona", "ndebele", "french", "portuguese", "swahili", "spanish", "switch"],
    phrasings: ["change language", "switch language", "how to translate the system", "i want shona"],
    links: [{ label: "Read the getting started guides", to: "/docs/category/getting-started" }],
  },
  {
    id: "where-is-help",
    category: "getting-started",
    question: "Where can I find help?",
    answer: "Open the Help button for a guide to the current page, choose Help Centre for the full SULL system documentation, or ask this assistant a question. Every page has a documented workflow and troubleshooting notes.",
    keywords: ["help", "docs", "documentation", "guide", "support", "sull", "assistant"],
    phrasings: ["where is help", "open documentation", "show me the guide", "how do i get help"],
    links: [{ label: "Open Help Centre", to: "/docs" }],
  },
  {
    id: "branch-location",
    category: "getting-started",
    question: "Where is Taziva Motor Spares located?",
    answer: "Taziva Motor Spares is based in Rusape, at the Engen Service Station. The public website and the branch workspace are both reachable from there.",
    keywords: ["location", "address", "rusape", "engen", "service station", "branch location", "where"],
    phrasings: ["where are you located", "where is the branch", "what is the address"],
    links: [{ label: "Read contact help", to: "/docs/public-website/contact-the-branch" }],
  },
  {
    id: "page-help",
    category: "getting-started",
    question: "Does every page have help?",
    answer: "Yes. The page guide button opens a detailed workflow for the current page, including what to do first, what to check, common mistakes and related articles. Dynamic pages use the closest documented workflow.",
    keywords: ["page", "help", "guide", "workflow", "every page", "current page"],
    phrasings: ["is there help on every page", "help for this page", "page guide"],
    links: [{ label: "Browse all guides", to: "/docs" }],
  },
  {
    id: "sign-in",
    category: "getting-started",
    question: "How do I sign in to the ERP?",
    answer: "Use Team sign in, enter your work email and password, then choose the active branch if you belong to more than one. Customer storefront accounts are separate from staff ERP accounts.",
    keywords: ["login", "sign in", "password", "email", "team", "staff"],
    phrasings: ["how do i log in", "i cannot sign in", "staff login", "sign in to erp"],
    links: [{ label: "Read sign-in help", to: "/docs/getting-started/sign-in-to-the-erp" }],
  },
  {
    id: "customer-vs-staff-account",
    category: "getting-started",
    question: "What is the difference between customer and staff accounts?",
    answer: "Customer accounts are for orders, reservations and account tracking on the public website. Staff accounts are provisioned by administrators and open the branch ERP workspace with role-based permissions.",
    keywords: ["customer", "staff", "account", "team", "difference", "login"],
    links: [{ label: "Create customer account help", to: "/docs/public-website/create-a-customer-account" }],
  },
  {
    id: "site-search",
    category: "public-website",
    question: "How do I find a spare on the website?",
    answer: "Use the header search box and enter a part number, filter name, brake reference or product name. You can also open All spares and use category filters before opening a product detail page.",
    keywords: ["search", "find", "spare", "part", "product", "website", "filter", "browse", "shop", "catalogue", "part number", "brake reference"],
    phrasings: ["find a part", "search for spares", "where do i search products"],
    links: [{ label: "Read shop help", to: "/docs/catalogue/shop-spares" }],
  },
  {
    id: "order-online",
    category: "public-website",
    question: "How do I order spares online?",
    answer: "Open the product, confirm fitment and stock, choose a quantity and add it to the cart. Review the cart, sign in or create a customer account, then continue through checkout. Collect from the branch after confirmation.",
    keywords: ["order", "buy", "cart", "checkout", "spares", "collection"],
    phrasings: ["how do i order", "buy a part", "checkout process"],
    links: [{ label: "Read cart help", to: "/docs/public-website/shopping-cart" }],
  },
  {
    id: "reserve-part",
    category: "public-website",
    question: "How do I reserve a part that is out of stock?",
    answer: "Open the product and use the reservation flow. Provide your contact details, part number, quantity and vehicle information. The branch checks stock, supplier orders or transfers and then updates the reservation status.",
    keywords: ["reserve", "reservation", "out of stock", "short stock", "part", "source"],
    phrasings: ["reserve a part", "part is out of stock", "can you source a spare"],
    links: [{ label: "Read reservation help", to: "/docs/public-website/reserve-a-spare" }],
  },
  {
    id: "reservation-status",
    category: "public-website",
    question: "How do I check my reservation status?",
    answer: "Open the private status link shown after you submitted the reservation. It displays the current status and branch note. Keep the link private because it contains your request details.",
    keywords: ["reservation", "status", "token", "track", "pending", "ready"],
    links: [{ label: "Read status help", to: "/docs/public-website/reservation-status" }],
  },
  {
    id: "account-orders",
    category: "public-website",
    question: "Where can I see my orders?",
    answer: "Sign in as a customer and open Account. The account page lists your orders and reservations with their current status and related details.",
    keywords: ["account", "orders", "reservations", "customer", "where", "see", "list", "status"],
    phrasings: ["where are my orders", "see my orders", "list my orders"],
    links: [{ label: "Read account help", to: "/docs/public-website/customer-account" }],
  },
  {
    id: "cms-page",
    category: "public-website",
    question: "Who manages the public website pages?",
    answer: "Platform administrators manage public pages and media in Content studio. Only published versions appear on the website, and rollbacks are available if a published change causes problems.",
    keywords: ["website", "page", "cms", "content", "publish", "admin"],
    links: [{ label: "Read Content studio help", to: "/docs/platform/content-studio" }],
  },
  {
    id: "create-product",
    category: "catalogue",
    question: "How do I create a product in the ERP?",
    answer: "Open Products, search first to avoid duplicates, then create a record with an accurate name, SKU, barcode, category, cost and selling price. Save and verify it appears in catalogue search and the relevant stock list.",
    keywords: ["product", "create", "sku", "barcode", "catalogue", "price"],
    phrasings: ["add a product", "new product", "create an item"],
    links: [{ label: "Read products help", to: "/docs/catalogue/erp-products" }],
  },
  {
    id: "product-not-online",
    category: "catalogue",
    question: "Why is my product not visible on the website?",
    answer: "Check the product record for a valid part number, price and storefront visibility. Confirm media is available and that the product belongs to a category used by the public shop. Published CMS content may also need updating.",
    keywords: ["product", "not visible", "website", "online", "storefront", "category"],
    links: [{ label: "Read catalogue search help", to: "/docs/catalogue/catalogue-search" }],
  },
  {
    id: "barcode-search",
    category: "catalogue",
    question: "Can I search products by barcode?",
    answer: "Yes. Catalogue search and POS both support barcode, SKU and partial name searches. If a barcode returns nothing, confirm the barcode is saved correctly on the product record.",
    keywords: ["barcode", "search", "sku", "pos", "catalogue"],
    links: [{ label: "Read catalogue search help", to: "/docs/catalogue/catalogue-search" }],
  },
  {
    id: "pos-sale",
    category: "sales",
    question: "How do I complete a POS sale?",
    answer: "Open POS, confirm the branch, add products by barcode or search, review quantities and prices, select or create the customer, record payment and post the sale. Confirm stock reduced and open the receipt for proof of purchase.",
    keywords: ["pos", "sale", "checkout", "payment", "receipt", "barcode"],
    phrasings: ["make a sale", "use pos", "process payment"],
    links: [{ label: "Read POS help", to: "/docs/sales/point-of-sale" }],
  },
  {
    id: "posted-sale-edit",
    category: "sales",
    question: "Can I edit a posted sale?",
    answer: "Posted sales should not be silently edited because they affect stock, finance and audit records. Use the approved correction or return process, and ask a manager if the transaction must be reversed.",
    keywords: ["edit", "posted", "sale", "correction", "return", "audit"],
    links: [{ label: "Read sales history help", to: "/docs/sales/sales-history" }],
  },
  {
    id: "receipt",
    category: "sales",
    question: "How do I reprint a receipt?",
    answer: "Open Sales history, find the sale by number, customer or date, then open the receipt view. Use the print or share option from that page.",
    keywords: ["receipt", "print", "sale", "history", "reprint"],
    links: [{ label: "Read receipt help", to: "/docs/sales/sale-receipt" }],
  },
  {
    id: "customer-balance",
    category: "sales",
    question: "Why is a customer balance wrong?",
    answer: "Balances come from posted invoices and payments. Check whether a payment is still draft, a sale was posted to another customer, or a credit note or return has not been applied.",
    keywords: ["customer", "balance", "payment", "invoice", "wrong", "receivable"],
    links: [{ label: "Read customers help", to: "/docs/sales/customers" }],
  },
  {
    id: "loyalty",
    category: "sales",
    question: "What is loyalty and win-back?",
    answer: "Loyalty and win-back groups customers by recent buying behaviour so you can follow up with top buyers or lapsed customers. It does not send messages automatically; a person reviews and contacts customers.",
    keywords: ["loyalty", "win back", "customers", "segments", "follow up"],
    links: [{ label: "Read loyalty help", to: "/docs/sales/loyalty-and-win-back" }],
  },
  {
    id: "stock-adjustment",
    category: "stock",
    question: "When should I adjust stock?",
    answer: "Use a stock adjustment only when physical stock differs from the system and no sale, transfer or receipt explains it. Always record an accurate reason because adjustments affect valuation and audit history.",
    keywords: ["stock", "adjustment", "difference", "count", "valuation"],
    phrasings: ["adjust stock", "stock count difference", "fix stock quantity"],
    links: [{ label: "Read stock help", to: "/docs/stock/stock" }],
  },
  {
    id: "negative-stock",
    category: "stock",
    question: "Why is stock negative?",
    answer: "Negative stock usually means sales were posted without enough recorded receipt, a transfer was dispatched but not received correctly, or an adjustment used the wrong quantity. Trace recent movements before correcting it.",
    keywords: ["negative", "stock", "quantity", "movement", "transfer", "receipt"],
    links: [{ label: "Read stock help", to: "/docs/stock/stock" }],
  },
  {
    id: "stock-transfer",
    category: "stock",
    question: "How do I transfer stock between branches?",
    answer: "Open Stock transfers, choose source and destination branches, add products and quantities, submit for approval if required, mark dispatched when goods leave and confirm receipt at the destination. Both steps are needed to update both branches.",
    keywords: ["transfer", "branches", "stock", "dispatch", "receive", "in transit"],
    links: [{ label: "Read transfer help", to: "/docs/stock/stock-transfers" }],
  },
  {
    id: "inventory-intelligence",
    category: "reports",
    question: "How does inventory intelligence help?",
    answer: "It highlights low-stock fast movers, slow movers and cash tied up in stock. Use it to prioritise replenishment, promotions and transfers. Recommendations never create purchase orders automatically.",
    keywords: ["inventory", "intelligence", "slow mover", "low stock", "replenishment"],
    links: [{ label: "Read inventory intelligence help", to: "/docs/reports/inventory-intelligence" }],
  },
  {
    id: "create-user",
    category: "people",
    question: "How do I create a user and set permissions?",
    answer: "Open Users and roles, search first, create the user with the correct email, assign branch memberships and roles, then review effective permissions before saving. Deactivate users who no longer need access.",
    keywords: ["user", "role", "permission", "access", "create", "effective"],
    phrasings: ["add a user", "give someone access", "set role permissions"],
    links: [{ label: "Read users help", to: "/docs/people/users-and-roles" }],
  },
  {
    id: "employee-vs-user",
    category: "people",
    question: "Is an employee the same as a user?",
    answer: "No. An employee record is the HR and payroll identity. A user account provides system login. An employee can be linked to a user, but the two records serve different purposes.",
    keywords: ["employee", "user", "difference", "hr", "login"],
    links: [{ label: "Read employees help", to: "/docs/people/employees" }],
  },
  {
    id: "payroll",
    category: "people",
    question: "How do I prepare payroll?",
    answer: "Open Payroll, select the pay period, confirm employee and statutory rule data, review earnings and deductions, resolve abnormal entries, then approve or export according to your branch process.",
    keywords: ["payroll", "salary", "payslip", "deductions", "period", "approve"],
    links: [{ label: "Read payroll help", to: "/docs/people/payroll" }],
  },
  {
    id: "hr-records",
    category: "people",
    question: "Who can view HR records?",
    answer: "Only authorised HR or management users should view HR records because they contain personal information. Corrections should be auditable rather than silently changing history.",
    keywords: ["hr", "records", "privacy", "authorised", "confidential"],
    links: [{ label: "Read HR help", to: "/docs/people/hr-records" }],
  },
  {
    id: "task",
    category: "operations",
    question: "How do I create a follow-up task?",
    answer: "Open Tasks, create a task with a clear title, owner, due date and linked customer, sale, product or job. Update status as work progresses and close only when the outcome is recorded.",
    keywords: ["task", "follow up", "owner", "due date", "status"],
    links: [{ label: "Read tasks help", to: "/docs/people/tasks" }],
  },
  {
    id: "workshop-job",
    category: "operations",
    question: "How do I track a workshop job?",
    answer: "Open Workshop jobs, create a job with customer, vehicle and fault details, assign a technician, add diagnosis, parts and labour, then update status through approval, completion and collection.",
    keywords: ["workshop", "job", "technician", "vehicle", "parts", "labour"],
    links: [{ label: "Read workshop help", to: "/docs/operations/workshop-jobs" }],
  },
  {
    id: "asset-maintenance",
    category: "operations",
    question: "How do I record asset maintenance?",
    answer: "Open Assets and maintenance, find the asset by tag or serial number, review its schedule, then log completed maintenance with date, cost, notes and responsible user.",
    keywords: ["asset", "maintenance", "service", "schedule", "equipment"],
    links: [{ label: "Read assets help", to: "/docs/operations/assets-and-maintenance" }],
  },
  {
    id: "online-reservation-admin",
    category: "operations",
    question: "How do I confirm an online reservation?",
    answer: "Open Online reservations, read the part and customer notes, check stock or supplier availability, then update status with a clear customer-facing note. Only mark it ready when collection is truly possible.",
    keywords: ["reservation", "confirm", "pending", "ready", "stock", "customer"],
    links: [{ label: "Read reservations help", to: "/docs/operations/online-reservations" }],
  },
  {
    id: "sync-failed",
    category: "operations",
    question: "Why did my offline sync fail?",
    answer: "Open Sync center and read the failed item message. Common causes are duplicate records, validation errors or a record that already reached the server. Resolve the conflict before retrying and never delete a queued record blindly.",
    keywords: ["sync", "offline", "failed", "conflict", "queue", "upload"],
    links: [{ label: "Read sync help", to: "/docs/operations/sync-center" }],
  },
  {
    id: "audit-log",
    category: "troubleshooting",
    question: "How do I investigate a suspicious change?",
    answer: "Open the branch or platform audit log depending on the scope. Filter by date, user and module, then open the event to see context. Escalate unexpected permission, publishing or branch status changes.",
    keywords: ["audit", "log", "suspicious", "change", "investigate", "security"],
    links: [{ label: "Read audit help", to: "/docs/operations/branch-audit-log" }],
  },
  {
    id: "analytics",
    category: "reports",
    question: "How do I read financial analytics?",
    answer: "Set the as-of date, review revenue, cash and expense cards, inspect charts and data tables, then check breakdowns. Treat forecasts with care when data-quality warnings appear.",
    keywords: ["analytics", "finance", "revenue", "cash", "expenses", "charts"],
    links: [{ label: "Read analytics help", to: "/docs/reports/financial-analytics-and-forecasting" }],
  },
  {
    id: "forecast-model",
    category: "reports",
    question: "Which forecast model is most accurate?",
    answer: "The system backtests several models with rolling-origin validation and ranks them by MAE, then RMSE and MAPE. The selected model is the best performer on historical validation data, not necessarily the most complex model.",
    keywords: ["forecast", "model", "accuracy", "mae", "rmse", "mape", "backtest"],
    phrasings: ["best forecast model", "how accurate is the forecast", "what is mae"],
    links: [{ label: "Read forecasting help", to: "/docs/reports/financial-analytics-and-forecasting" }],
  },
  {
    id: "platform-forecast",
    category: "reports",
    question: "How does platform forecasting work?",
    answer: "Each branch is forecast independently, then forecasts are grouped by currency. Accuracy is averaged within each currency group, and concentration tables show which branches dominate the forecast.",
    keywords: ["platform", "forecast", "portfolio", "currency", "concentration", "branches"],
    links: [{ label: "Read platform forecast help", to: "/docs/reports/platform-portfolio-forecasting" }],
  },
  {
    id: "approve-branch",
    category: "platform",
    question: "How do I approve a new branch?",
    answer: "Open Platform branch console, find the pending branch, review its code, slug, timezone and currency, then use Approve. Verify the status changes to active before asking the branch to operate.",
    keywords: ["branch", "approve", "pending", "platform", "register"],
    links: [{ label: "Read branch console help", to: "/docs/platform/platform-branch-console" }],
  },
  {
    id: "suspend-branch",
    category: "platform",
    question: "What happens when I suspend a branch?",
    answer: "A suspended branch cannot operate normally until it is reactivated. Record the reason, confirm with the branch owner where appropriate, and verify the status before finishing.",
    keywords: ["suspend", "branch", "activate", "status", "platform"],
    links: [{ label: "Read branch console help", to: "/docs/platform/platform-branch-console" }],
  },
  {
    id: "publish-content",
    category: "platform",
    question: "How do I publish a website page?",
    answer: "Open Content studio, edit or create the page, preview the draft, then publish when approved. Use version history and rollback if the published result needs to be reversed.",
    keywords: ["publish", "content", "page", "draft", "rollback", "website"],
    links: [{ label: "Read content studio help", to: "/docs/platform/content-studio" }],
  },
  {
    id: "switch-branch",
    category: "workspace",
    question: "How do I switch the active branch?",
    answer: "Use the Active branch selector in the workspace header. Stock, sales, figures and permissions follow the active branch, so confirm the branch name before you work.",
    keywords: ["switch", "change", "active", "branch", "workspace", "context"],
    phrasings: ["change branch", "switch to another branch", "which branch am i in"],
    links: [{ label: "Read dashboard help", to: "/docs/workspace/branch-dashboard" }],
  },
  {
    id: "missing-action",
    category: "troubleshooting",
    question: "Why can I not see an action or menu?",
    answer: "Navigation and buttons are hidden when your role or platform permission does not include them. Confirm the active branch, then ask your administrator to review effective permissions in Users and roles.",
    keywords: ["cannot", "can't", "missing", "hidden", "action", "menu", "permission", "access"],
    phrasings: ["i cannot see a button", "menu item missing", "no permission to do this"],
    links: [{ label: "Read users and roles help", to: "/docs/people/users-and-roles" }],
  },
  {
    id: "reset-password",
    category: "getting-started",
    question: "How do I reset my password?",
    answer: "Ask your branch administrator to reset or re-enable your staff account, then sign in again with the work email linked to your user. Customer storefront passwords are managed separately through the customer account flow.",
    keywords: ["reset", "password", "forgot", "login", "access", "disabled"],
    phrasings: ["i forgot my password", "cannot log in", "password reset"],
    links: [{ label: "Read sign-in help", to: "/docs/getting-started/sign-in-to-the-erp" }],
  },
  {
    id: "language-not-changing",
    category: "getting-started",
    question: "Why did the language not change?",
    answer: "The language selector translates interface labels and common help text. Some written procedures and FAQ answers remain in English, and your choice is saved on this device, so check the selector again after switching browser or device.",
    keywords: ["language", "translate", "not changing", "still english", "locale"],
    links: [{ label: "Read getting started guides", to: "/docs/category/getting-started" }],
  },
  {
    id: "order-status",
    category: "public-website",
    question: "Where do I track my online order?",
    answer: "Sign in as a customer and open Account. Your orders list shows recent purchases and collection status. Reservations are tracked separately from the private reservation status link.",
    keywords: ["order", "track", "status", "account", "collection", "where", "follow", "online", "reservation"],
    phrasings: ["how do i track my order", "track my order", "where do i track my order"],
    links: [{ label: "Read customer account help", to: "/docs/public-website/customer-account" }],
  },
  {
    id: "contact-branch",
    category: "public-website",
    question: "How do I contact the branch about a part?",
    answer: "Open Contact from the public website and include the part number, vehicle details, quantity and your order or reservation reference. The branch responds during operating hours.",
    keywords: ["contact", "phone", "email", "part", "question", "support"],
    links: [{ label: "Read contact help", to: "/docs/public-website/contact-the-branch" }],
  },
  {
    id: "duplicate-product",
    category: "catalogue",
    question: "How do I avoid duplicate products?",
    answer: "Search Products by part number, SKU, barcode and name before creating a record. If a similar record exists, open it and update the accurate details instead of adding another product.",
    keywords: ["duplicate", "product", "sku", "barcode", "avoid", "search"],
    links: [{ label: "Read ERP products help", to: "/docs/catalogue/erp-products" }],
  },
  {
    id: "wrong-price",
    category: "catalogue",
    question: "What should I do if a product price is wrong?",
    answer: "Open the product record and confirm cost and selling price, then check whether the price is used by POS or the public storefront. Correct it with the approved process and review any sales already posted at the wrong price.",
    keywords: ["price", "pricing", "wrong", "cost", "selling", "product"],
    phrasings: ["product price is wrong", "wrong selling price", "fix a price"],
    links: [{ label: "Read ERP products help", to: "/docs/catalogue/erp-products" }],
  },
  {
    id: "old-sale",
    category: "sales",
    question: "How do I find an old sale?",
    answer: "Open Sales history, set a wider date range and search by sale number, customer name or phone. Open the sale to review lines, payment details and the linked receipt.",
    keywords: ["old", "find", "sale", "history", "date", "search"],
    links: [{ label: "Read sales history help", to: "/docs/sales/sales-history" }],
  },
  {
    id: "sale-return",
    category: "sales",
    question: "How do I handle a return or refund?",
    answer: "Use the approved return or correction process from Sales history. Do not delete or silently edit a posted sale because stock, finance, customer balance and audit records all depend on it.",
    keywords: ["return", "refund", "sale", "correction", "posted", "reverse"],
    links: [{ label: "Read sales history help", to: "/docs/sales/sales-history" }],
  },
  {
    id: "blank-receipt",
    category: "sales",
    question: "Why is the receipt blank?",
    answer: "Open the sale from Sales history using the sale number or customer name and confirm it is posted. Check that the receipt view has loaded branch and item details before printing, and ask support if a posted sale still shows an empty receipt.",
    keywords: ["receipt", "blank", "empty", "print", "sale"],
    links: [{ label: "Read receipt help", to: "/docs/sales/sale-receipt" }],
  },
  {
    id: "stock-count",
    category: "stock",
    question: "How do I do a stock count?",
    answer: "Confirm the active branch, filter Stock to the products being counted, compare physical quantities with system quantities, then record audited adjustments only where the difference cannot be explained by sales, transfers or receipts.",
    keywords: ["count", "stocktake", "physical", "quantity", "adjustment", "stock"],
    phrasings: ["count stock", "do a stocktake", "check physical stock"],
    links: [{ label: "Read stock help", to: "/docs/stock/stock" }],
  },
  {
    id: "transfer-not-updated",
    category: "stock",
    question: "Why was the destination branch not updated after a transfer?",
    answer: "A transfer needs both dispatch and receipt. Check the transfer status; if it is dispatched or in transit, the destination branch must confirm receipt before both stock balances update.",
    keywords: ["transfer", "destination", "not updated", "dispatch", "receive", "in transit"],
    links: [{ label: "Read stock transfers help", to: "/docs/stock/stock-transfers" }],
  },
  {
    id: "overdue-task",
    category: "people",
    question: "What should I do with an overdue task?",
    answer: "Open Tasks, check the owner and due date, record the current status with a note, then reassign or escalate to the branch manager. Close it only when the outcome and evidence are recorded.",
    keywords: ["overdue", "task", "due date", "escalate", "owner"],
    links: [{ label: "Read tasks help", to: "/docs/people/tasks" }],
  },
  {
    id: "job-parts",
    category: "operations",
    question: "How do I add parts to a workshop job?",
    answer: "Open the job, add diagnosis and required parts, then record each part used so stock and billing stay accurate. Get customer approval before extra work is carried out and billed.",
    keywords: ["workshop", "job", "parts", "labour", "diagnosis", "approval"],
    links: [{ label: "Read workshop jobs help", to: "/docs/operations/workshop-jobs" }],
  },
  {
    id: "asset-tag",
    category: "operations",
    question: "What is an asset tag?",
    answer: "An asset tag is the unique identifier used to distinguish equipment or vehicles in the asset register. Search by tag before creating a new asset and use the same tag in maintenance records.",
    keywords: ["asset", "tag", "serial", "equipment", "maintenance"],
    links: [{ label: "Read assets help", to: "/docs/operations/assets-and-maintenance" }],
  },
  {
    id: "cannot-source-reservation",
    category: "operations",
    question: "What if a reserved part cannot be sourced?",
    answer: "In Online reservations, update the status with an honest customer-facing note explaining that the part is unavailable. Contact the customer with alternatives instead of leaving the request pending indefinitely.",
    keywords: ["reservation", "cannot source", "unavailable", "part", "status", "customer"],
    links: [{ label: "Read online reservations help", to: "/docs/operations/online-reservations" }],
  },
  {
    id: "sync-retry",
    category: "operations",
    question: "Is it safe to retry a failed sync?",
    answer: "Resolve the conflict first, then retry from Sync center. Check whether the record already reached the server before deleting anything from the queue, because sync events are logged for traceability.",
    keywords: ["sync", "retry", "failed", "queue", "conflict", "safe"],
    links: [{ label: "Read sync help", to: "/docs/operations/sync-center" }],
  },
  {
    id: "audit-unexpected",
    category: "troubleshooting",
    question: "What do I do if I see a strange audit event?",
    answer: "Open the branch or platform audit log, filter by user and date, and inspect the event context. Escalate unexpected permission, publishing or branch status changes to the branch manager or platform owner.",
    keywords: ["audit", "strange", "unexpected", "security", "change", "escalate"],
    links: [{ label: "Read audit help", to: "/docs/operations/branch-audit-log" }],
  },
  {
    id: "mae-meaning",
    category: "reports",
    question: "What does MAE mean?",
    answer: "MAE is mean absolute error, the average size of forecast mistakes without considering direction. Lower MAE is better, and the system uses it first to rank backtested forecasting models.",
    keywords: ["mae", "mean absolute error", "forecast", "accuracy", "metric"],
    links: [{ label: "Read forecasting help", to: "/docs/reports/financial-analytics-and-forecasting" }],
  },
  {
    id: "forecast-unavailable",
    category: "reports",
    question: "Why is my forecast unavailable?",
    answer: "A forecast needs enough historical revenue observations in the selected window. Check the as-of date and data-quality warnings; branches with insufficient or very low-variance history are excluded until more data exists.",
    keywords: ["forecast", "unavailable", "insufficient", "history", "warning", "as of"],
    links: [{ label: "Read forecasting help", to: "/docs/reports/financial-analytics-and-forecasting" }],
  },
  {
    id: "branch-excluded",
    category: "reports",
    question: "Why is a branch excluded from platform forecasting?",
    answer: "Platform forecasting trains each branch independently. Branches with insufficient history or poor-quality revenue data are listed in the warnings and excluded from currency aggregation until the data improves.",
    keywords: ["branch", "excluded", "platform", "forecast", "insufficient", "warning"],
    links: [{ label: "Read platform forecast help", to: "/docs/reports/platform-portfolio-forecasting" }],
  },
  {
    id: "currency-groups",
    category: "reports",
    question: "How are branches grouped in platform forecasting?",
    answer: "Branches are grouped by currency and forecasts are summed within each group. The system does not convert currencies automatically because conversion would hide portfolio risk.",
    keywords: ["currency", "groups", "platform", "forecast", "portfolio", "conversion"],
    links: [{ label: "Read platform forecast help", to: "/docs/reports/platform-portfolio-forecasting" }],
  },
  {
    id: "concentration-risk",
    category: "reports",
    question: "What is concentration risk?",
    answer: "Concentration risk shows which branches dominate a currency forecast. If one branch contributes most of the predicted revenue, the portfolio depends heavily on that branch's performance.",
    keywords: ["concentration", "risk", "portfolio", "branch", "forecast"],
    links: [{ label: "Read platform forecast help", to: "/docs/reports/platform-portfolio-forecasting" }],
  },
  {
    id: "impersonate-safely",
    category: "platform",
    question: "How do I impersonate a branch safely?",
    answer: "Use impersonation only for support, confirm the branch you are entering, and return to the platform from the branch header as soon as the task is complete. Platform audit records these events.",
    keywords: ["impersonate", "branch", "support", "return", "platform", "audit"],
    links: [{ label: "Read branch console help", to: "/docs/platform/platform-branch-console" }],
  },
  {
    id: "platform-permissions",
    category: "platform",
    question: "What permissions do I need for platform tools?",
    answer: "Platform permissions are separate from branch roles. You need the specific platform permission for branches, content, reports or audit before the related console action appears.",
    keywords: ["platform", "permissions", "access", "roles", "console", "admin"],
    links: [{ label: "Read platform console help", to: "/docs/platform/platform-console" }],
  },
  {
    id: "draft-not-visible",
    category: "platform",
    question: "Why is my page not visible on the website?",
    answer: "Only published CMS pages appear publicly. Open Content studio, check the page status, preview the draft and publish it when approved. Also confirm the slug and navigation link are correct.",
    keywords: ["draft", "page", "not visible", "website", "publish", "slug"],
    links: [{ label: "Read content studio help", to: "/docs/platform/content-studio" }],
  },
  {
    id: "rollback-publish",
    category: "platform",
    question: "Can I undo a published page change?",
    answer: "Yes. Open version history in Content studio and roll back to a previous approved version. Check the public page again after rollback because slug or navigation changes may need separate updates.",
    keywords: ["rollback", "undo", "publish", "version", "content", "page"],
    links: [{ label: "Read content studio help", to: "/docs/platform/content-studio" }],
  },
  {
    id: "sale-vs-order",
    category: "sales",
    question: "What is the difference between a sale and an order?",
    answer: "A sale is a completed POS transaction against branch stock, with a receipt and stock reduction. An order is a collection request from the public website, usually a reservation or a cart submission that the branch confirms before fulfilment.",
    keywords: ["sale", "order", "difference", "pos", "collection", "transaction", "reservation"],
    phrasings: ["difference between sale and order", "sale vs order"],
    links: [{ label: "Read sales history help", to: "/docs/sales/sales-history" }],
  },
  {
    id: "reservation-visibility",
    category: "public-website",
    question: "Where can I find my reservations?",
    answer: "Open Account as a customer and look for the reservations section. Reservation status is also shown in the private reservation status link you receive after submitting a reservation.",
    keywords: ["reservation", "reservations", "account", "status", "where", "customer"],
    phrasings: ["where are my reservations", "see my reservations", "list my reservations"],
    links: [{ label: "Read account help", to: "/docs/public-website/customer-account" }],
  },
  {
    id: "filter-shop",
    category: "catalogue",
    question: "How do I filter the shop?",
    answer: "Use the search box to find a part by name or part number, then use category filters or the vehicle matcher to narrow results. You can also open the full catalogue page to browse every listed spare.",
    keywords: ["filter", "shop", "search", "category", "catalogue", "narrow"],
    phrasings: ["how to filter", "filter products", "narrow down"],
    links: [{ label: "Read shop help", to: "/docs/catalogue/shop-spares" }],
  },
  {
    id: "public-website-purpose",
    category: "public-website",
    question: "What is the public website for?",
    answer: "The public website lets customers search the catalogue, check prices and compatibility, add spares to a cart or reserve short stock, and contact the branch for help. It is separate from the staff ERP workspace.",
    keywords: ["public", "website", "customer", "storefront", "purpose", "website for"],
    phrasings: ["what is the public website", "what is the website for"],
    links: [{ label: "Read public website help", to: "/docs/public-website/public-website-home" }],
  },
]

const guideFaqEntries: FaqEntry[] = helpArticles.map((article) => ({
  id: `guide-${article.slug}`,
  category: article.category,
  question: article.faqs[0] ?? `How do I use ${article.title.toLowerCase()}?`,
  answer: `${article.summary} ${article.workflow.join(" ")} Verify the result in the full guide.`,
  keywords: [
    ...article.keywords,
    ...article.faqs,
    ...article.title.toLowerCase().split(/\s+/).filter(Boolean),
  ],
  phrasings: [
    `how do i use ${article.title.toLowerCase()}`,
    `tell me about ${article.title.toLowerCase()}`,
  ],
  links: [{ label: `Read ${article.title}`, to: article.href }],
  weight: 0.72,
}))

export const faqKnowledge: FaqEntry[] = [...manualFaqEntries, ...guideFaqEntries]

export const assistantPrompts = [...new Set(faqKnowledge.map((entry) => entry.question))]

const STOP_WORDS = new Set(["a", "an", "the", "is", "are", "was", "were", "be", "been", "to", "of", "in", "on", "at", "for", "with", "and", "or", "but", "if", "then", "so", "as", "by", "from", "up", "out", "about", "into", "over", "after", "before", "again", "here", "there", "when", "where", "why", "how", "all", "any", "both", "each", "few", "more", "most", "other", "some", "such", "no", "nor", "not", "only", "own", "same", "than", "too", "very", "can", "will", "just", "should", "now", "i", "me", "my", "we", "our", "you", "your", "it", "its", "they", "them", "their", "this", "that", "these", "those", "do", "does", "did", "doing", "have", "has", "had", "having", "get", "got", "gets", "please", "want", "need", "tell", "show", "cant", "can't", "cannot", "unable"])

const SYNONYMS: Record<string, string[]> = {
  help: ["support", "guide", "docs", "documentation", "assistant"],
  doc: ["docs", "documentation", "help", "guide"],
  docs: ["documentation", "help", "guide"],
  product: ["products", "item", "items", "part", "spare", "spares"],
  products: ["product", "items", "part", "spare", "spares"],
  spare: ["spares", "part", "parts", "product"],
  spares: ["spare", "part", "parts", "product"],
  order: ["orders", "buy", "purchase", "checkout", "cart"],
  buy: ["order", "purchase", "checkout", "cart"],
  sale: ["sales", "sell", "pos", "transaction", "checkout"],
  sales: ["sale", "sell", "pos", "transactions"],
  user: ["users", "account", "login", "access", "role"],
  users: ["user", "accounts", "login", "access", "roles"],
  employee: ["employees", "staff", "worker", "personnel"],
  staff: ["employee", "employees", "worker", "personnel"],
  stock: ["inventory", "quantity", "available", "store"],
  inventory: ["stock", "quantity", "available"],
  branch: ["branches", "site", "shop", "store"],
  branches: ["branch", "sites", "shops", "stores"],
  language: ["translate", "translation", "locale", "shona", "ndebele", "french", "portuguese", "swahili", "spanish"],
  forecast: ["prediction", "predict", "model", "accuracy", "mae", "rmse", "mape", "backtest", "projection"],
  reservation: ["reserve", "booking", "book", "hold", "source"],
  reserve: ["reservation", "booking", "book", "hold", "source"],
  change: ["switch", "edit", "update", "modify", "select"],
  switch: ["change", "select", "move"],
  access: ["permission", "role", "rights", "login"],
  permission: ["access", "role", "rights"],
  view: ["see", "find", "open", "check"],
  see: ["view", "find", "open"],
  problem: ["issue", "error", "fault", "wrong"],
  issue: ["problem", "error", "fault"],
  fix: ["resolve", "correct", "repair", "solve"],
  correct: ["fix", "repair", "adjust"],
  price: ["pricing", "cost", "amount"],
  pricing: ["price", "cost", "amount"],
  payroll: ["salary", "payslip", "wages", "deductions"],
  job: ["workshop", "repair", "assignment"],
  task: ["job", "follow", "todo", "assignment"],
  receipt: ["proof", "invoice", "printout"],
  customer: ["client", "buyer", "account"],
  returns: ["refund", "reverse", "correction"],
  refund: ["return", "reverse", "correction"],
  count: ["stocktake", "physical", "recount"],
  duplicate: ["repeat", "same", "again"],
  overdue: ["late", "past", "due"],
}

const CATEGORY_HINTS: Record<string, string> = {
  login: "getting-started", sign: "getting-started", password: "getting-started", reset: "getting-started", language: "getting-started", help: "getting-started", docs: "getting-started",
  switch: "workspace", active: "workspace", dashboard: "workspace", metrics: "workspace", workspace: "workspace",
  order: "public-website", cart: "public-website", website: "public-website", reserve: "public-website", reservation: "public-website", account: "public-website", contact: "public-website",
  product: "catalogue", catalogue: "catalogue", barcode: "catalogue", sku: "catalogue", price: "catalogue", duplicate: "catalogue",
  pos: "sales", sale: "sales", receipt: "sales", customer: "sales", loyalty: "sales", payment: "sales", returns: "sales", refund: "sales", balance: "sales",
  stock: "stock", transfer: "stock", adjustment: "stock", negative: "stock", count: "stock", transit: "stock", valuation: "stock",
  user: "people", users: "people", role: "people", permission: "people", employee: "people", payroll: "people", hr: "people", task: "people", overdue: "people",
  workshop: "operations", asset: "operations", maintenance: "operations", sync: "operations", job: "operations", tag: "operations",
  audit: "troubleshooting", missing: "troubleshooting", hidden: "troubleshooting", issue: "troubleshooting", problem: "troubleshooting", error: "troubleshooting", fix: "troubleshooting",
  analytics: "reports", forecast: "reports", revenue: "reports", cash: "reports", concentration: "reports", mae: "reports", rmse: "reports", mape: "reports", currency: "reports",
  platform: "platform", publish: "platform", content: "platform", approve: "platform", suspend: "platform", impersonate: "platform", draft: "platform", rollback: "platform", cms: "platform",
}

const SMALL_TALK: Record<string, Array<{ match: RegExp; reply: string; mode?: "system" | "website" }>> = {
  en: [
    { match: /^(hi|hello|hey|hiya|good (morning|afternoon|evening))\b/i, reply: "Hello! I’m the TMS system assistant for staff. Ask me how to use any ERP page or workflow — POS, stock, products, users, payroll, reports, and more.", mode: "system" },
    { match: /^(hi|hello|hey|hiya|good (morning|afternoon|evening))\b/i, reply: "Hello! I’m the Taziva Motor Spares assistant. Ask me about finding spares, ordering, reservations, your account, or contacting our Rusape branch.", mode: "website" },
    { match: /^(thanks|thank you|thx|cheers)\b/i, reply: "You’re welcome. I’m here if you need anything else." },
    { match: /^(bye|goodbye|see you)\b/i, reply: "Goodbye. I’m here whenever you need help." },
    { match: /(are you (a )?(bot|ai|human)|who are you)/i, reply: "I’m an automated assistant for Taziva Motor Spares. For personal help, use the Contact page or call the branch.", mode: "website" },
    { match: /(are you (a )?(bot|ai|human)|who are you)/i, reply: "I’m an automated assistant grounded in the SULL system documentation for TMS staff.", mode: "system" },
    { match: /(what can you do|what do you know|how can you help|show me topics|list topics|what topics)/i, reply: "I can help you find spares, place orders, reserve out-of-stock parts, check reservation/order status, manage your account, and contact the Rusape branch. Pick a question or type your own.", mode: "website" },
    { match: /(what can you do|what do you know|how can you help|show me topics|list topics|what topics)/i, reply: "I can explain every TMS system workflow: POS and sales, stock and transfers, products, users and payroll, workshop and operations, analytics/forecasting, and platform administration. Pick a question or type your own.", mode: "system" },
    { match: /^(how are you|you okay|how is it going)\b/i, reply: "I’m ready to help. Ask me anything you need." },
  ],
  fr: [{ match: /^(bonjour|salut|bonsoir)\b/i, reply: "Bonjour ! Je suis l’assistant TMS. Posez une question sur une page ERP, le site public ou le dépannage. Le point de service est à Rusape, à l’Engen Service Station." }],
  es: [{ match: /^(hola|buenos dias|buenas tardes)\b/i, reply: "¡Hola! Soy el asistente TMS. Pregunta sobre cualquier página del ERP, sitio público o solución de problemas. La sucursal está en Rusape, en la Estación de Servicio Engen." }],
  pt: [{ match: /^(olá|ola|bom dia|boa tarde)\b/i, reply: "Olá! Sou o assistente TMS. Pergunte sobre qualquer página do ERP, site público ou resolução de problemas. A filial está em Rusape, na Estação de Serviço Engen." }],
  sw: [{ match: /^(habari|hujambo|jambo)\b/i, reply: "Habari! Mimi ni msaidizi wa TMS. Uliza kuhusu ukurasa wa ERP, tovuti au utatuzi. Fazita ya Taziva Motor Spares iko muRusape eEngen Service Station." }],
  sn: [
    { match: /^(mhoro|makadii|mangwanani)\b/i, reply: "Mhoro! Ndiri mubatsiri weTMS. Bvunza nezvekutsvaga spares, kuodha, kuchengetera chikamu, account yako, kana kubata bazi redu reRusape.", mode: "website" },
    { match: /^(mhoro|makadii|mangwanani)\b/i, reply: "Mhoro! Ndiri mubatsiri weTMS wevashandi. Bvunza mashandisirwo eERP — POS, stock, products, users, payroll, reports nezvimwe.", mode: "system" },
  ],
}

export function normalize(value: string): string {
  return String(value || "")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9\s'-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200)
}

export function stem(token: string): string {
  if (token.length <= 3) return token
  if (token.endsWith("ies")) return token.slice(0, -3) + "y"
  if (token.endsWith("s") && !token.endsWith("ss")) return token.slice(0, -1)
  if (token.endsWith("ing")) return token.slice(0, -3)
  if (token.endsWith("ed")) return token.slice(0, -2)
  return token
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i++) {
    const current = [i]
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost)
    }
    previous = current
  }
  return previous[b.length]
}

function tokensOf(value: string): string[] {
  return normalize(value).split(" ").filter(Boolean)
}

function expandedTokens(value: string): string[] {
  const tokens = tokensOf(value).map(stem)
  const result = new Set(tokens)
  for (const token of tokens) {
    for (const synonym of SYNONYMS[token] ?? []) {
      result.add(stem(synonym))
    }
  }
  return [...result]
}

function idfWeights(entries: FaqEntry[]): Record<string, number> {
  const documentFrequency: Record<string, number> = {}
  const total = entries.length || 1
  for (const entry of entries) {
    const unique = new Set(expandedTokens(`${entry.question} ${entry.answer} ${entry.keywords.join(" ")} ${entry.id}`))
    for (const token of unique) {
      documentFrequency[token] = (documentFrequency[token] ?? 0) + 1
    }
  }

  const weights: Record<string, number> = {}
  for (const token of Object.keys(documentFrequency)) {
    weights[token] = Math.log(total / documentFrequency[token]) + 1
  }
  return weights
}

export type FaqMatch = {
  type: "smalltalk" | "high" | "medium" | "fallback"
  entry: FaqEntry | null
  candidates: FaqEntry[]
  reply?: string
}

export function matchQuestion(query: string, locale = "en", previousCategory: string | null = null, allowed?: (entry: FaqEntry) => boolean, mode: "system" | "website" = "system"): FaqMatch {
  const knowledge = allowed ? faqKnowledge.filter(allowed) : faqKnowledge
  const normalized = normalize(query)
  if (!normalized) {
    return { type: "fallback", entry: null, candidates: [] }
  }

  const smallTalk = [...(SMALL_TALK[locale] ?? []), ...(SMALL_TALK.en ?? [])]
  for (const item of smallTalk) {
    if (item.mode && item.mode !== mode) continue
    if (item.match.test(normalized)) {
      return { type: "smalltalk", entry: null, candidates: [], reply: item.reply }
    }
  }

  const weights = idfWeights(knowledge)
  const queryTokens = tokensOf(normalized).map(stem).filter((token) => !STOP_WORDS.has(token))
  const queryExpanded = new Set(expandedTokens(normalized))

  const scored = knowledge
    .map((entry) => {
      const entryTokens = new Set(expandedTokens(`${entry.question} ${entry.answer} ${entry.keywords.join(" ")} ${entry.id}`))
      const entryText = normalize(`${entry.question} ${entry.answer} ${entry.keywords.join(" ")}`)
      const entryQuestion = normalize(entry.question)
      let score = 0

      if (entryQuestion === normalized) score += 120
      else if (entryQuestion.length >= 12 && normalized.length >= 12 && (entryQuestion.includes(normalized) || normalized.includes(entryQuestion))) score += 32

      for (const phrase of entry.phrasings ?? []) {
        const cleaned = normalize(phrase)
        if (cleaned === normalized) score += 100
        else if (cleaned.length >= 8 && levenshtein(cleaned, normalized) <= 2) score += 60
      }

      for (const keyword of entry.keywords) {
        const cleaned = normalize(keyword)
        if (cleaned.length >= 4 && normalized.includes(cleaned)) score += 7
      }

      for (const token of queryTokens) {
        const weight = weights[token] ?? 1
        if (entryTokens.has(token)) score += weight * 4 + 8
        if (entryQuestion.includes(token)) score += 4
        for (const synonym of SYNONYMS[token] ?? []) {
          if (entryTokens.has(stem(synonym))) score += weight * 2
        }
        const tolerance = token.length >= 8 ? 2 : 1
        for (const candidate of entryTokens) {
          if (candidate.length >= 5 && token.length >= 5 && levenshtein(candidate, token) <= tolerance) {
            score += weight * 1.5
          }
        }
        if (CATEGORY_HINTS[token] === entry.category) score += 22
      }

      if (queryTokens.length) {
        const matched = queryTokens.filter((token) => entryTokens.has(token)).length
        score += (matched / queryTokens.length) * 20
      }

      const queryNgrams = new Set<string>()
      for (let size = 3; size >= 2; size--) {
        for (let index = 0; index <= queryTokens.length - size; index++) {
          queryNgrams.add(queryTokens.slice(index, index + size).join(" "))
        }
      }
      for (const ngram of queryNgrams) {
        if (entryText.includes(ngram)) score += ngram.split(" ").length * 4
      }

      if (previousCategory && entry.category === previousCategory) score += 3

      return { entry, score: score * (entry.weight ?? 1) }
    })
    .sort((a, b) => b.score - a.score)

  const top = scored[0]
  const candidates = scored.filter((result) => result.score > 0).slice(0, 3).map((result) => result.entry)
  if (!top || top.score < 10 || queryExpanded.size === 0) {
    return { type: "fallback", entry: null, candidates }
  }

  return { type: top.score >= 28 ? "high" : "medium", entry: top.entry, candidates }
}
