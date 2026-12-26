export const HELP_EVENT = "tms:open-page-help"
export const FAQ_EVENT = "tms:open-faq"
export const DOCS_BASE_PATH = "/docs"

export type PageHelp = {
  path: string
  title: string
  category: string
  summary: string
  workflow: string[]
  details: Record<string, string>
  faqs: string[]
  keywords: string[]
}

export const helpCategories = [
  { slug: "getting-started", label: "Getting started", description: "Sign in, switch language, find help and understand the workspace." },
  { slug: "public-website", label: "Public website", description: "Storefront browsing, reservations, customer accounts and support." },
  { slug: "workspace", label: "Workspace", description: "Dashboard, branch switching, navigation and daily ERP routines." },
  { slug: "catalogue", label: "Catalogue and products", description: "Product records, catalogue search and public product content." },
  { slug: "sales", label: "Sales and POS", description: "Point of sale, receipts, sales history and loyalty." },
  { slug: "stock", label: "Stock and transfers", description: "Stock levels, counts, transfers and inventory intelligence." },
  { slug: "people", label: "People and payroll", description: "Users, employees, HR records, payroll, tasks and workshop jobs." },
  { slug: "operations", label: "Operations", description: "Assets, maintenance, reservations, sync and audit history." },
  { slug: "reports", label: "Reports and analytics", description: "Financial analytics, forecasting, platform reporting and model evaluation." },
  { slug: "platform", label: "Platform console", description: "Branch management, content studio, platform analytics and audit." },
  { slug: "troubleshooting", label: "Troubleshooting", description: "Access problems, missing data, sync issues and data-quality warnings." },
] as const

const helpPages: PageHelp[] = [
  {
    path: "/login",
    title: "Sign in to the ERP",
    category: "getting-started",
    summary: "Use your work email and password to enter the branch workspace. Your role decides which navigation items and actions you can see.",
    workflow: [
      "Open the sign-in page from the public website Team sign in link or go directly to /login.",
      "Enter the email address linked to your user account. Use the account your administrator provisioned, not a customer storefront account.",
      "Enter your password. Passwords are case-sensitive, so check caps lock before retrying.",
      "Select Sign in. If you belong to more than one branch, choose the correct active branch from the header after signing in.",
      "If you arrived from a specific page, the redirect parameter returns you to that page after authentication.",
    ],
    details: {
      "Before you begin": "Ask your branch administrator for the correct email and for any role assigned to you.",
      "Access rules": "A disabled user, missing branch membership or expired session will prevent access even with the right password.",
      "If sign-in fails": "Check the email, reset the password with your administrator, and confirm your user is active in Users and roles.",
    },
    faqs: ["Why can I not sign in?", "What is the difference between a customer account and a team account?", "How do I change branches after sign-in?"],
    keywords: ["login", "sign in", "password", "email", "authentication", "session"],
  },
  {
    path: "/signup",
    title: "Create a customer account",
    category: "public-website",
    summary: "Customer accounts let you place orders, reserve stock and track your reservations from the public website.",
    workflow: [
      "Open Create account from the public header, footer or cart page.",
      "Enter your full name, email address and a strong password. Use an email you can access because order updates are sent there.",
      "Submit the form and watch for the confirmation state.",
      "Sign in with the new account from Customer login.",
      "Open Account to review orders, reservations and saved details.",
    ],
    details: {
      "Who should use this": "Customers buying spares or reserving stock. Staff must use the team sign-in page instead.",
      "Data you provide": "Your name, email and password are used only for storefront identity and order communication.",
      "If registration fails": "The email may already be registered. Sign in instead or contact support with the email address.",
    },
    faqs: ["Can staff use this form?", "I already have an account, what now?", "Why did I not receive confirmation?"],
    keywords: ["signup", "register", "customer", "account", "storefront"],
  },
  {
    path: "/",
    title: "Public website home",
    category: "public-website",
    summary: "The storefront homepage introduces Taziva Motor Spares, highlights catalogue categories and gives quick access to search, reservations and support.",
    workflow: [
      "Use the header search to find a spare by part number, filter name or brake reference.",
      "Browse featured categories or select All spares to open the full shop.",
      "Open a product to see compatibility, stock position and collection information.",
      "Use the language selector to switch the website and ERP interface language.",
      "Open Help or Help Centre at any time for detailed procedures and the FAQ assistant.",
    ],
    details: {
      "Live catalogue": "Stock shown on the website comes from branch ERP data. Reserved and sold items may change before checkout.",
      "Collection": "Online orders are prepared for collection from the Rusape branch unless your branch configuration says otherwise.",
      "Need a part not listed": "Use the contact page or ask the FAQ assistant to point you to the reservation process.",
    },
    faqs: ["How do I find a part?", "Is website stock live?", "How do I reserve short-stock parts?"],
    keywords: ["home", "storefront", "website", "search", "catalogue", "language"],
  },
  {
    path: "/about",
    title: "About the business",
    category: "public-website",
    summary: "Read the company background, service promise and branch context before buying or reserving spares online.",
    workflow: [
      "Open About from the public navigation or footer.",
      "Read the company story and service commitments.",
      "Use the Contact link if you need clarification about a part, branch or service.",
      "Return to Products or Services to continue browsing.",
    ],
    details: {
      "Purpose": "This page explains who operates the storefront and what customers can expect.",
      "Not a transaction page": "Purchases and reservations happen in Shop, Cart and Account.",
      "Language": "The language selector changes this page as well as the ERP workspace.",
    },
    faqs: ["Where is the branch?", "Do you sell genuine parts?", "How do I contact the team?"],
    keywords: ["about", "company", "business", "story"],
  },
  {
    path: "/services",
    title: "Services",
    category: "public-website",
    summary: "Services explains the workshop, stock sourcing, reservation and collection support offered alongside the online spares catalogue.",
    workflow: [
      "Open Services from the public navigation.",
      "Review each service card and identify the one that matches your need.",
      "For stock questions, open the catalogue search or reserve flow.",
      "For workshop or fitting questions, use Contact to speak to the branch team.",
    ],
    details: {
      "Stock sourcing": "Short-stock parts can be reserved if the branch has a supplier or transfer route.",
      "Workshop work": "Workshop jobs are tracked internally in the ERP Workshop jobs page, not in the public storefront.",
      "Pricing": "Service pricing is confirmed by the branch before work begins.",
    },
    faqs: ["Do you fit parts?", "Can you source a part that is out of stock?", "How are workshop jobs tracked?"],
    keywords: ["services", "workshop", "fitting", "sourcing"],
  },
  {
    path: "/contact",
    title: "Contact the branch",
    category: "public-website",
    summary: "Use the contact page to ask about parts, orders, reservations, collection or account problems.",
    workflow: [
      "Open Contact from the public navigation or footer.",
      "Choose the quickest channel shown: phone, email or the contact form.",
      "Include the part number, order number or reservation reference if you have one.",
      "Send your message and keep a copy of any reference number for follow-up.",
      "For immediate guided answers, open the FAQ assistant before contacting the team.",
    ],
    details: {
      "Best information to include": "Part number, vehicle model, quantity required and your order or reservation reference.",
      "Response time": "Messages are handled during branch operating hours.",
      "Order changes": "Do not assume a collection or reservation change is complete until the team confirms it.",
    },
    faqs: ["What details should I send?", "How do I change an order?", "When will I get a reply?"],
    keywords: ["contact", "email", "phone", "support", "message"],
  },
  {
    path: "/products",
    title: "Public product catalogue",
    category: "catalogue",
    summary: "Browse the shared public catalogue of spares, filter by category and open a product for detailed stock and reservation information.",
    workflow: [
      "Open Products or All spares from the public navigation.",
      "Use category chips to narrow the catalogue to a group such as brakes or filters.",
      "Use the search field for part numbers, names or compatible vehicle references.",
      "Open a product card to inspect details, stock and collection guidance.",
      "Add available stock to the cart or start a reservation for short-stock items.",
    ],
    details: {
      "Catalogue source": "Public products are curated from ERP product records and shared media.",
      "Stock accuracy": "Live quantities can change between viewing and checkout.",
      "Missing product": "Ask the FAQ assistant how to reserve a part or contact the branch with the part number.",
    },
    faqs: ["How do I filter products?", "Why is a product out of stock?", "Can I reserve a missing product?"],
    keywords: ["products", "catalogue", "spares", "filter", "shop"],
  },
  {
    path: "/shop",
    title: "Shop spares",
    category: "catalogue",
    summary: "The shop is the transactional catalogue where customers search, filter and add spares to the cart for collection.",
    workflow: [
      "Open Shop from the header, footer or homepage.",
      "Search by part number or use category filters to refine results.",
      "Open a product to verify compatibility and available quantity.",
      "Choose a quantity and add the item to the cart.",
      "Review the cart, sign in if prompted and place the collection order.",
    ],
    details: {
      "Quantities": "Available quantity reflects the configured branch stock position at the time of viewing.",
      "Prices": "Prices are shown in the branch currency and confirmed before order completion.",
      "Cart limits": "Very large orders should be discussed with the branch to avoid partial fulfilment.",
    },
    faqs: ["How do I order?", "Can I order more than available stock?", "How do I know the price?"],
    keywords: ["shop", "order", "cart", "buy", "spares"],
  },
  {
    path: "/shop/:slug",
    title: "Product detail",
    category: "catalogue",
    summary: "A product detail page shows the part identity, images, compatibility notes, price and available stock for collection.",
    workflow: [
      "Open a product from search, category or the shop listing.",
      "Check the part number, name and compatibility notes against your vehicle or requirement.",
      "Review stock status and collection information.",
      "Choose a quantity and add to the cart if stock is available.",
      "If stock is short, use the reservation link or contact the branch with the part number.",
    ],
    details: {
      "Compatibility": "Always confirm fitment before purchase. The team can help if the vehicle details are unclear.",
      "Media": "Product photos are illustrative unless the branch has marked them as exact part images.",
      "Stock changes": "Stock is not held until the order or reservation is confirmed.",
    },
    faqs: ["How do I know this part fits?", "What if stock is zero?", "Can I reserve from this page?"],
    keywords: ["product", "detail", "part number", "stock", "fitment"],
  },
  {
    path: "/reserve/:slug",
    title: "Reserve a spare",
    category: "public-website",
    summary: "Reservations hold attention for short-stock parts so the branch can confirm availability, supplier order or transfer options.",
    workflow: [
      "Open the reservation page from a product or the homepage call to action.",
      "Enter your name, email and phone number so the branch can contact you.",
      "Add the part number, quantity and any vehicle details that affect fitment.",
      "Describe how urgently you need the part and whether collection or delivery is preferred.",
      "Submit the request and save the reservation reference shown on the confirmation page.",
    ],
    details: {
      "Not a payment": "A reservation is a request to source or hold stock. Final price and payment are confirmed by the branch.",
      "Reference number": "Keep the reservation reference for status checks and phone enquiries.",
      "Stock sourcing": "If the part is not on hand, the team may arrange a supplier order or inter-branch transfer.",
    },
    faqs: ["Does a reservation hold stock?", "When will I hear back?", "Can I cancel a reservation?"],
    keywords: ["reserve", "reservation", "short stock", "sourcing", "part"],
  },
  {
    path: "/reservation/:token",
    title: "Reservation status",
    category: "public-website",
    summary: "Track a submitted reservation using the private link or token issued after your request.",
    workflow: [
      "Open the status link sent or displayed after submitting a reservation.",
      "Confirm the reference shown matches the reservation you submitted.",
      "Read the current status note for availability, sourcing or collection instructions.",
      "Contact the branch if the status has not changed within the expected response window.",
    ],
    details: {
      "Private link": "Do not share the status token publicly because it can expose your contact and part details.",
      "Status meaning": "Pending means the branch has not finalised availability. Ready means collection details should be available.",
      "Missing link": "Contact the branch with your email and part number to recover the reference.",
    },
    faqs: ["Where is my status link?", "What does pending mean?", "What do I do when it is ready?"],
    keywords: ["reservation", "status", "token", "track", "pending"],
  },
  {
    path: "/pages/:slug",
    title: "Published website page",
    category: "public-website",
    summary: "CMS pages provide approved public information managed from the platform Content studio.",
    workflow: [
      "Open the page from a footer, navigation or search link.",
      "Read the published title, introduction and section content.",
      "Use links inside the page to continue to shop, contact or account flows.",
      "If the page looks outdated, contact the platform content team.",
    ],
    details: {
      "Published content only": "Draft and rolled-back versions are never shown on the public website.",
      "Ownership": "Platform administrators manage these pages in Content studio.",
      "Missing page": "An unpublished or renamed slug will show the not-found page.",
    },
    faqs: ["Who edits this page?", "Why is the page missing?", "Can I suggest a change?"],
    keywords: ["cms", "page", "content", "published", "website"],
  },
  {
    path: "/cart",
    title: "Shopping cart",
    category: "public-website",
    summary: "Review selected spares, change quantities, remove items and continue to checkout or sign in.",
    workflow: [
      "Open Cart from the header or after adding a product.",
      "Check each line item, quantity and unit price.",
      "Change quantities or remove items that are no longer needed.",
      "Sign in or create a customer account if prompted.",
      "Continue through checkout and wait for the order confirmation.",
    ],
    details: {
      "Stock check": "Items in the cart are not reserved until the order is confirmed.",
      "Collection": "Confirmed orders are prepared for collection by the branch.",
      "Empty cart": "If your cart is empty, return to Shop and add the required spares again.",
    },
    faqs: ["Does the cart reserve stock?", "How do I change quantity?", "Why was I asked to sign in?"],
    keywords: ["cart", "checkout", "quantity", "order", "basket"],
  },
  {
    path: "/account",
    title: "Customer account",
    category: "public-website",
    summary: "View your orders, reservations and contact details after signing in as a customer.",
    workflow: [
      "Open Account from the public header or footer.",
      "Sign in with your customer account if you are not already authenticated.",
      "Review the orders list for recent purchases and collection status.",
      "Open the reservations list to check sourcing or collection notes.",
      "Update contact details if the branch needs a new phone number or email.",
    ],
    details: {
      "Scope": "A customer account only shows your own orders and reservations.",
      "Staff accounts": "Staff should use the ERP workspace at /app instead.",
      "Missing records": "Orders placed before an account existed may need to be linked by the branch.",
    },
    faqs: ["Where are my orders?", "Can I see someone else's reservation?", "Why is an order missing?"],
    keywords: ["account", "orders", "reservations", "customer", "profile"],
  },
  {
    path: "/app",
    title: "Branch dashboard",
    category: "workspace",
    summary: "The dashboard is the daily command centre for branch stock, sales, receivables, tasks and live activity.",
    workflow: [
      "Confirm the active branch in the header before reading dashboard figures.",
      "Review the headline cards for sales, cash, stock and outstanding items.",
      "Open the linked lists to investigate a card, for example Sales history or Stock.",
      "Use Jump to or the sidebar to move to a module without losing context.",
      "Open the page guide if a metric or action is unclear.",
    ],
    details: {
      "Branch scope": "Most figures are limited to the active branch. Switch branches in the header if you support more than one.",
      "Permissions": "Cards and links hide automatically when your role does not include the required permission.",
      "Data freshness": "Figures are calculated from posted ERP records and may differ from unverified notes or spreadsheets.",
    },
    faqs: ["Why do my figures differ from another branch?", "How do I switch branch?", "What do the cards mean?"],
    keywords: ["dashboard", "home", "workspace", "metrics", "branch"],
  },
  {
    path: "/app/analytics",
    title: "Financial analytics and forecasting",
    category: "reports",
    summary: "Review daily revenue, cash flow, expenses, product mix and backtested revenue forecasts for the active branch.",
    workflow: [
      "Choose the as-of date that defines the 90-day analysis window.",
      "Read the summary cards for revenue, cash in, cash out, expenses and net cash flow.",
      "Inspect the revenue trend and cash-flow charts, then open the data tables for exact values.",
      "Review expense categories and top products to understand what drives the numbers.",
      "In the forecast section, compare model accuracy and open the rolling-origin evaluation table before acting on predictions.",
    ],
    details: {
      "Model selection": "Models are ranked by MAE from rolling-origin one-step backtests. Lower error is preferred.",
      "Currency": "Mixed currency data is flagged. Values are not converted automatically.",
      "Data quality": "Warnings such as insufficient history or low variance mean the forecast should be treated as indicative.",
    },
    faqs: ["Which forecast model is best?", "Why is my forecast unavailable?", "What does MAE mean?"],
    keywords: ["analytics", "forecast", "revenue", "cash flow", "mae", "backtest"],
  },
  {
    path: "/app/inventory-intelligence",
    title: "Inventory intelligence",
    category: "reports",
    summary: "Use stock intelligence to identify slow movers, low stock, overstock and cash tied up in inventory.",
    workflow: [
      "Confirm the active branch and review the stock health summary.",
      "Filter or sort the product list by movement, available quantity or stock value.",
      "Open a product to inspect its recent sales and stock position.",
      "Prioritise low-stock fast movers for replenishment and slow movers for promotion or transfer.",
      "Export or record decisions and follow up in Stock or Stock transfers.",
    ],
    details: {
      "Forecast basis": "Projections use historical movement and seasonality where enough history exists.",
      "Not automatic purchasing": "The page recommends attention areas but never creates purchase orders by itself.",
      "Data quality": "Incomplete movement history reduces confidence in the intelligence rating.",
    },
    faqs: ["How is stock health calculated?", "What is a slow mover?", "Can this create orders automatically?"],
    keywords: ["inventory", "intelligence", "slow mover", "low stock", "forecast"],
  },
  {
    path: "/app/products",
    title: "ERP products",
    category: "catalogue",
    summary: "Maintain the internal product catalogue used by POS, stock, transfers, reservations and the public storefront.",
    workflow: [
      "Open Products from the workspace navigation.",
      "Search for an existing product by name, SKU or barcode before creating a duplicate.",
      "Open a product to review pricing, stock links, category and storefront visibility.",
      "Create or edit the record with accurate part numbers, units, cost and selling price.",
      "Save and verify the product appears in catalogue search and the relevant stock list.",
    ],
    details: {
      "Single source": "Product records drive both ERP operations and public catalogue content.",
      "Pricing care": "Incorrect selling prices affect POS, quotes and online orders.",
      "Media": "Storefront images are managed through shared public media and CMS content.",
    },
    faqs: ["How do I stop duplicates?", "Why is my product not online?", "What happens if price is wrong?"],
    keywords: ["products", "catalogue", "sku", "barcode", "pricing"],
  },
  {
    path: "/app/catalogue-search",
    title: "Catalogue search",
    category: "catalogue",
    summary: "Fast global product lookup across names, part numbers, barcodes, categories and compatibility references.",
    workflow: [
      "Open Catalogue search from the sidebar or command menu.",
      "Type a partial part number, product name, vehicle reference or barcode.",
      "Use filters to narrow by category, status or branch relevance.",
      "Open the result to inspect stock, price and linked sales history.",
      "Copy the SKU or part number into POS, reservation or transfer work as needed.",
    ],
    details: {
      "Search behaviour": "Partial matches are supported, so short searches may return many results.",
      "Branch context": "Availability is shown for the active branch unless another branch is selected.",
      "No result": "Check spelling, then confirm the product record exists in Products.",
    },
    faqs: ["Can I search by barcode?", "Why do I see many results?", "What if the product is missing?"],
    keywords: ["search", "catalogue", "barcode", "sku", "lookup"],
  },
  {
    path: "/app/customers",
    title: "Customers",
    category: "sales",
    summary: "Manage customer identities, contact details, balances and transaction history for follow-up and support.",
    workflow: [
      "Open Customers and search by name, phone or email.",
      "Open an existing customer before creating a new record to avoid duplicates.",
      "Create a customer with verified contact details and any required notes.",
      "Review linked sales, payments and reservations before following up.",
      "Update stale contact details and save the record.",
    ],
    details: {
      "Identity": "Customer records may link to a storefront account but can also exist without one.",
      "Privacy": "Only use contact details for legitimate branch communication.",
      "Balances": "Outstanding amounts are derived from posted invoices and payments.",
    },
    faqs: ["How do I merge duplicate customers?", "Why is a balance incorrect?", "Can I edit customer contact details?"],
    keywords: ["customers", "contacts", "balance", "sales", "crm"],
  },
  {
    path: "/app/loyalty",
    title: "Loyalty and win-back",
    category: "sales",
    summary: "Identify loyal customers and customers who have not bought recently, then plan targeted follow-up.",
    workflow: [
      "Open Loyalty and review the customer segments shown.",
      "Choose a segment such as top buyers or lapsed customers.",
      "Open a customer to review recent purchase timing, value and favourite products.",
      "Record a follow-up task or contact the customer using approved contact channels.",
      "Monitor whether the follow-up restores purchasing activity.",
    ],
    details: {
      "Signals": "Segments are based on transaction history, not subjective notes.",
      "No automatic messaging": "Campaigns require a person to review and send approved communication.",
      "Accuracy": "Recent unposted sales may not appear until they are finalised.",
    },
    faqs: ["How are segments calculated?", "Does it send messages automatically?", "Why is a customer missing?"],
    keywords: ["loyalty", "win-back", "segments", "customers", "follow up"],
  },
  {
    path: "/app/stock",
    title: "Stock",
    category: "stock",
    summary: "View and adjust branch stock quantities, values and product availability with an auditable trail.",
    workflow: [
      "Confirm the active branch before reviewing quantities.",
      "Search for a product or filter by category, low stock or value.",
      "Open a stock record to inspect quantity, cost, selling price and movement history.",
      "Record a stock adjustment with a clear reason when physical stock differs from the system.",
      "Recheck the list and notify the branch manager if the adjustment materially changes stock value.",
    ],
    details: {
      "Adjustment reasons": "Use accurate reasons so audit and intelligence reports remain meaningful.",
      "Reservations": "Reserved quantities may not be available to sell even when on-hand stock appears positive.",
      "Transfers": "Stock moving between branches should be handled in Stock transfers, not a manual adjustment.",
    },
    faqs: ["Why is stock negative?", "When do I use an adjustment?", "How do I move stock between branches?"],
    keywords: ["stock", "quantity", "adjustment", "valuation", "available"],
  },
  {
    path: "/app/transfers",
    title: "Stock transfers",
    category: "stock",
    summary: "Move stock between branches through a controlled transfer record with dispatch, receipt and status tracking.",
    workflow: [
      "Open Stock transfers and select the source and destination branches.",
      "Add the products and quantities to transfer after confirming availability at the source.",
      "Review the transfer for accuracy and submit it for approval if your role requires it.",
      "When goods leave, mark the transfer dispatched and record any reference numbers.",
      "When the destination receives the stock, confirm receipt so both branch balances update correctly.",
    ],
    details: {
      "Two-sided update": "A transfer is only complete when both dispatch and receipt are recorded.",
      "In transit": "Stock in transit is not available for sale at either branch until received.",
      "Permissions": "Approval and receipt may require different users for separation of duties.",
    },
    faqs: ["Why is the destination not updated?", "Can I cancel a dispatched transfer?", "Who can receive stock?"],
    keywords: ["transfer", "branches", "dispatch", "receive", "in transit"],
  },
  {
    path: "/app/pos",
    title: "Point of sale",
    category: "sales",
    summary: "Build a sale, select or create a customer, take payment and post the transaction to stock and finance records.",
    workflow: [
      "Open POS and confirm the active branch and currency.",
      "Search for products by SKU, barcode or name and add them to the sale.",
      "Set quantities and review prices, discounts and tax before taking payment.",
      "Select or create the customer, then record the payment method and amount received.",
      "Post the sale, print or share the receipt, and confirm stock quantities reduced.",
    ],
    details: {
      "Posting": "A posted sale affects stock, sales history, cash movement and customer balance.",
      "Discounts": "Discounts may require managerial approval depending on configured limits.",
      "Returns": "Handle returns through the approved sales workflow rather than deleting a posted sale.",
    },
    faqs: ["How do I search by barcode?", "What if payment fails?", "Can I edit a posted sale?"],
    keywords: ["pos", "sale", "checkout", "payment", "barcode", "receipt"],
  },
  {
    path: "/app/sales/:saleId/receipt",
    title: "Sale receipt",
    category: "sales",
    summary: "View or print the proof of sale for a posted transaction, including items, totals, payment and branch details.",
    workflow: [
      "Open the receipt from Sales history or immediately after posting a POS sale.",
      "Confirm the sale number, date, branch and customer details match the transaction.",
      "Check item lines, quantities, prices, discounts and total paid.",
      "Print the receipt or share it through the available device share option.",
      "If a detail is wrong, return to Sales history and follow the correction or return process.",
    ],
    details: {
      "Official record": "The receipt reflects the posted sale and should not be altered manually.",
      "Missing receipt": "Open the sale from history using the sale number or customer name.",
      "Tax and branding": "Receipt header and tax details come from branch and platform configuration.",
    },
    faqs: ["Can I reprint a receipt?", "Why is the receipt blank?", "How do I correct a sale?"],
    keywords: ["receipt", "sale", "print", "proof of purchase", "posted"],
  },
  {
    path: "/app/sales",
    title: "Sales history",
    category: "sales",
    summary: "Find posted sales, inspect line items and payments, and open receipts or follow-up actions.",
    workflow: [
      "Open Sales history and set the date range or search term.",
      "Filter by customer, sale number, payment method or branch as needed.",
      "Open a sale to review item lines, totals, payment status and customer details.",
      "Open the receipt when proof of purchase is needed.",
      "Use the customer or related record links for follow-up or returns.",
    ],
    details: {
      "Posted only": "Draft or failed sales do not appear as completed transactions.",
      "Search tips": "Use a partial sale number or customer phone number when exact dates are unclear.",
      "Financial impact": "Sales feed analytics, customer balances and stock movement history.",
    },
    faqs: ["How do I find an old sale?", "Why is a sale missing?", "How do I open the receipt?"],
    keywords: ["sales", "history", "transactions", "receipt", "posted"],
  },
  {
    path: "/app/reservations",
    title: "Online reservations",
    category: "operations",
    summary: "Review customer reservation requests, confirm availability and update customers until the request is complete.",
    workflow: [
      "Open Online reservations and filter by status such as pending, ready or cancelled.",
      "Read the part number, quantity and customer notes carefully.",
      "Check stock, supplier availability or transfer options before confirming.",
      "Update the reservation status with a clear customer-facing note.",
      "Contact the customer with collection details or an honest availability update.",
    ],
    details: {
      "Customer promise": "Only mark a reservation ready when the part can actually be collected.",
      "Stock link": "Confirmed reservations should be reflected in stock availability decisions.",
      "Communication": "The public status page shows the note you record here.",
    },
    faqs: ["How do I confirm a reservation?", "What if the part cannot be sourced?", "Can a customer see my notes?"],
    keywords: ["reservations", "online", "pending", "sourcing", "customer"],
  },
  {
    path: "/app/sync",
    title: "Sync center",
    category: "operations",
    summary: "Monitor offline uploads, conflicts and queue health for branch devices that synchronise with the central ERP.",
    workflow: [
      "Open Sync center and review the current queue status.",
      "Inspect uploaded, pending and failed records.",
      "Open a failed item to read the conflict or validation message.",
      "Resolve duplicates or data conflicts using the documented conflict rules.",
      "Retry the upload and confirm the item disappears from the failed queue.",
    ],
    details: {
      "Offline workflow": "Sales and stock actions taken offline are queued until connectivity returns.",
      "Conflict safety": "Never delete a queued record without understanding whether it reached the server.",
      "Audit": "Sync events are logged so the source of changes can be traced.",
    },
    faqs: ["Why did my upload fail?", "What is a conflict?", "Is it safe to retry?"],
    keywords: ["sync", "offline", "queue", "conflict", "upload"],
  },
  {
    path: "/app/users",
    title: "Users and roles",
    category: "people",
    summary: "Create users, assign branch roles and effective permissions, and deactivate access when staff leave.",
    workflow: [
      "Open Users and roles and search for the person by name or email.",
      "Create a new user with the correct email and full name when needed.",
      "Assign the branch memberships and roles appropriate to the person's duties.",
      "Review effective permissions before saving, not just the role name.",
      "Deactivate users who no longer work at the branch and verify they cannot sign in.",
    ],
    details: {
      "Least privilege": "Give the smallest permission set that allows the person to do the job.",
      "Effective permissions": "A user may inherit multiple roles, so the effective list is the final access set.",
      "Audit": "Permission and membership changes are audit-worthy events.",
    },
    faqs: ["What does effective permission mean?", "How do I disable a user?", "Why can a user still see a page?"],
    keywords: ["users", "roles", "permissions", "membership", "access"],
  },
  {
    path: "/app/employees",
    title: "Employees",
    category: "people",
    summary: "Maintain the employee directory used by HR, payroll, tasks and workshop assignments.",
    workflow: [
      "Open Employees and search for the employee.",
      "Create or open the employee record and confirm identity details.",
      "Add contact, position, department and employment dates where required.",
      "Link the employee to a user account if they need system access.",
      "Save and verify the employee appears in HR and assignment lists.",
    ],
    details: {
      "Directory role": "Employee records are the people master used beyond simple user login.",
      "Sensitive data": "Only authorised staff should view or edit employment details.",
      "User link": "An employee record and a login user are related but not identical.",
    },
    faqs: ["Do I need an employee record for payroll?", "How do I link a login?", "Who can edit employee data?"],
    keywords: ["employees", "directory", "staff", "position", "department"],
  },
  {
    path: "/app/hr",
    title: "HR records",
    category: "people",
    summary: "Manage employment documentation, leave and other HR records while keeping sensitive information controlled.",
    workflow: [
      "Open HR records and select the employee.",
      "Choose the record type you need to create or review.",
      "Enter accurate dates, references and supporting notes.",
      "Save the record and confirm it appears on the employee timeline or list.",
      "Restrict edits to authorised HR users and review historical changes when needed.",
    ],
    details: {
      "Confidentiality": "HR records can contain personal data. Do not share them through public channels.",
      "Dates matter": "Incorrect dates affect leave balances, payroll and reporting.",
      "Corrections": "Use an auditable correction process rather than silently changing history.",
    },
    faqs: ["Who can view HR records?", "How do I correct a record?", "Why is leave balance wrong?"],
    keywords: ["hr", "records", "leave", "employee", "documents"],
  },
  {
    path: "/app/payroll",
    title: "Payroll",
    category: "people",
    summary: "Prepare and review payroll using employee records, statutory rules and approved period data.",
    workflow: [
      "Open Payroll and select the correct pay period.",
      "Confirm that employee records and statutory rules are current.",
      "Review earnings, deductions and net pay for each employee.",
      "Resolve missing or abnormal entries before finalising the run.",
      "Approve or export the payroll run according to your branch process.",
    ],
    details: {
      "Approval": "Payroll should be reviewed by an authorised person before payment.",
      "Statutory rules": "Tax and statutory deductions depend on configured rules and period settings.",
      "Sensitive output": "Payslips and exports contain confidential salary information.",
    },
    faqs: ["Why is an employee missing?", "How are deductions calculated?", "Can I edit a finalised run?"],
    keywords: ["payroll", "payslip", "salary", "deductions", "period"],
  },
  {
    path: "/app/tasks",
    title: "Tasks",
    category: "people",
    summary: "Assign and track follow-up work so operational commitments do not disappear in chat or memory.",
    workflow: [
      "Open Tasks and review items assigned to you or your branch.",
      "Create a task with a clear title, owner, due date and context.",
      "Link the customer, sale, product or job where useful.",
      "Work the task and update its status with notes as progress happens.",
      "Close only when the outcome is complete and evidence is recorded.",
    ],
    details: {
      "Ownership": "Every task should have one accountable owner.",
      "Due dates": "Use realistic dates so the list remains a reliable priority queue.",
      "Escalation": "Overdue tasks should be escalated to the branch manager, not silently ignored.",
    },
    faqs: ["How do I reassign a task?", "What makes a task overdue?", "Can I link a task to a sale?"],
    keywords: ["tasks", "follow up", "owner", "due date", "status"],
  },
  {
    path: "/app/jobs",
    title: "Workshop jobs",
    category: "operations",
    summary: "Track workshop intake, diagnosis, parts, labour, status and completion for customer vehicles or equipment.",
    workflow: [
      "Open Workshop jobs and create a job with customer, vehicle and reported fault details.",
      "Record intake checks and assign a technician or owner.",
      "Add diagnosis notes, required parts and labour estimates.",
      "Update status as work is approved, paused, completed or ready for collection.",
      "Confirm parts usage and payment links before closing the job.",
    ],
    details: {
      "Parts consumption": "Parts used in a job should be recorded so stock and billing remain accurate.",
      "Customer approval": "Additional work should be approved before it is carried out and billed.",
      "Status clarity": "Customers rely on accurate status notes when asking for updates.",
    },
    faqs: ["How do I add parts to a job?", "Who can approve extra work?", "When is a job complete?"],
    keywords: ["workshop", "jobs", "technician", "labour", "diagnosis"],
  },
  {
    path: "/app/assets",
    title: "Assets and maintenance",
    category: "operations",
    summary: "Maintain the branch asset register and schedule or record maintenance work for equipment and vehicles.",
    workflow: [
      "Open Assets and search for the asset by tag, name or serial number.",
      "Create or open the asset record with location, owner and purchase details.",
      "Record maintenance schedule intervals and responsible users.",
      "Log completed maintenance with dates, cost and notes.",
      "Review overdue maintenance and plan the next service.",
    ],
    details: {
      "Asset identity": "A unique asset tag prevents confusion between similar equipment.",
      "Maintenance history": "History supports warranty, safety and budgeting decisions.",
      "Cost capture": "Include parts and labour where possible for accurate operating cost.",
    },
    faqs: ["How do I schedule maintenance?", "What is an asset tag?", "Why is maintenance overdue?"],
    keywords: ["assets", "maintenance", "service", "equipment", "schedule"],
  },
  {
    path: "/app/audit",
    title: "Branch audit log",
    category: "operations",
    summary: "Review who changed important records in the active branch and when the change happened.",
    workflow: [
      "Open Audit log from the Help menu or workspace navigation if your role allows it.",
      "Filter by date, user, module or action type.",
      "Open an event to read the before and after context where available.",
      "Compare the event with the related record to confirm the outcome.",
      "Escalate unexpected changes to the branch manager or platform administrator.",
    ],
    details: {
      "Read-only": "Audit entries cannot be edited or deleted from this page.",
      "Scope": "Branch audit shows branch events. Platform audit shows platform-level events.",
      "Accountability": "Missing or surprising entries may indicate a permission or process problem.",
    },
    faqs: ["Who can view audit logs?", "Can I delete an audit entry?", "What do I do if I see a strange change?"],
    keywords: ["audit", "log", "changes", "history", "security"],
  },
  {
    path: "/platform",
    title: "Platform console",
    category: "platform",
    summary: "The platform console is the central home for branch management, content, platform analytics and audit.",
    workflow: [
      "Confirm you are signed in with platform access.",
      "Review branch status cards and platform alerts.",
      "Open Branch console to approve, suspend or inspect branches.",
      "Open Content studio to manage public pages and media.",
      "Open Forecasting or Audit from the action cards when needed.",
    ],
    details: {
      "Platform scope": "Platform actions affect branches and shared public content, not just one branch workspace.",
      "Permissions": "Platform permissions are separate from branch role permissions.",
      "Impersonation": "Return to the platform from the branch header when finished with a branch session.",
    },
    faqs: ["How do I open a branch workspace?", "What permissions do I need?", "How do I return from impersonation?"],
    keywords: ["platform", "console", "admin", "branches", "content"],
  },
  {
    path: "/platform/analytics",
    title: "Platform portfolio forecasting",
    category: "reports",
    summary: "Compare backtested branch revenue forecasts, accuracy metrics and concentration risk across the platform, grouped by currency.",
    workflow: [
      "Set the as-of date so the history window matches the period you want to analyse.",
      "Review portfolio cards for branches modelled, currency groups and branches needing data.",
      "Open a currency group to inspect aggregated forecast, MAE, RMSE, MAPE and directional accuracy.",
      "Read the concentration table to see which branches dominate a currency forecast.",
      "Open a branch row to compare every evaluated model before making a portfolio decision.",
    ],
    details: {
      "Independent models": "Each branch is trained and backtested separately. Branch forecasts are then summed by currency.",
      "No FX conversion": "Currency groups are kept separate because automatic conversion would hide risk.",
      "Warnings": "Branches with insufficient revenue history are listed and excluded from currency aggregation.",
    },
    faqs: ["How are branches grouped?", "Why is a branch excluded?", "What is concentration risk?"],
    keywords: ["platform", "forecast", "portfolio", "currency", "concentration"],
  },
  {
    path: "/platform/branches",
    title: "Platform branch console",
    category: "platform",
    summary: "Register, approve, suspend, reactivate, archive and inspect the branches connected to the platform.",
    workflow: [
      "Open Branch console and review the branch status summary.",
      "Search for the branch by name, code or status.",
      "Register a new branch with accurate code, slug, timezone and currency.",
      "Approve pending branches before allowing live operation.",
      "Use suspend, activate or archive with a clear reason and verify the resulting status.",
    ],
    details: {
      "Slug and host": "These affect public routing and should be agreed before registration.",
      "Suspension": "Suspended branches cannot operate normally until reactivated.",
      "Impersonation": "Use impersonation only for support and always return to the platform afterwards.",
    },
    faqs: ["How do I approve a branch?", "What does suspend do?", "How do I impersonate safely?"],
    keywords: ["branches", "register", "approve", "suspend", "impersonate"],
  },
  {
    path: "/platform/content",
    title: "Content studio",
    category: "platform",
    summary: "Manage public website pages and media through drafts, versions, publishing and rollback.",
    workflow: [
      "Open Content studio and choose Pages or Media.",
      "Create or edit a page with a clear title, slug and section content.",
      "Preview the draft and check links, images and wording.",
      "Publish when the content is approved for the public website.",
      "Use version history and rollback if a published change causes problems.",
    ],
    details: {
      "Draft safety": "Drafts are not visible to customers until published.",
      "Slug changes": "Changing a slug can break existing links, so add a redirect or update navigation.",
      "Media": "Uploaded media is shared across public pages and product visuals.",
    },
    faqs: ["How do I publish a page?", "Can I undo a publish?", "Why is my page not visible?"],
    keywords: ["content", "cms", "pages", "media", "publish", "rollback"],
  },
  {
    path: "/platform/audit",
    title: "Platform audit log",
    category: "platform",
    summary: "Review platform-level administrative events such as branch status changes, permission changes and published content.",
    workflow: [
      "Open Platform audit from the console or Help menu.",
      "Filter by date, actor, module or event type.",
      "Open an event to inspect context and affected records.",
      "Cross-check high-risk changes such as permissions, branch suspension or publishing.",
      "Escalate unexpected platform events to the platform owner.",
    ],
    details: {
      "Platform scope": "This log records platform administration, not every branch transaction.",
      "Immutable": "Audit records are retained as evidence and are not edited in the UI.",
      "High-risk events": "Permission, impersonation and publishing events deserve regular review.",
    },
    faqs: ["What is included here?", "Who can view this log?", "How do I investigate an event?"],
    keywords: ["platform", "audit", "administration", "security", "events"],
  },
  {
    path: "/docs",
    title: "SULL system documentation",
    category: "getting-started",
    summary: "Search and browse detailed, page-specific procedures for the public website, branch ERP and platform console.",
    workflow: [
      "Use the search field to find a page, task or troubleshooting phrase.",
      "Choose a category to browse related guides.",
      "Open an article for overview, step-by-step workflow, things to know and FAQs.",
      "Use related articles to continue the full business process.",
      "Open the page guide button anywhere in the app to jump directly to the current page's article.",
    ],
    details: {
      "Source of truth": "This help centre is the SULL system documentation for TMS ERP workflows.",
      "Language": "The interface translates common help labels when you change language.",
      "Coverage": "Every product page, workspace page and platform page has an article or a documented fallback.",
    },
    faqs: ["How do I search help?", "Is help available on every page?", "What if my question is not answered?"],
    keywords: ["docs", "documentation", "help centre", "guides", "sull"],
  },
  {
    path: "/help",
    title: "SULL system documentation",
    category: "getting-started",
    summary: "The Help route opens the same SULL system documentation as the Full documentation action.",
    workflow: [
      "The /help address redirects to /docs.",
      "Search or browse the article index from there.",
      "Use the FAQ assistant for quick answers and the Help Centre for complete procedures.",
    ],
    details: {
      "Single help source": "All help actions point to the same documentation to avoid conflicting instructions.",
      "Bookmark": "Bookmark /docs for direct access.",
    },
    faqs: ["Where is the help centre?", "Can I bookmark help?", "Is there a quick assistant?"],
    keywords: ["help", "docs", "redirect", "sull"],
  },
]

const patternHelp: Array<[RegExp, PageHelp]> = [
  [/^\/products\/category\//, helpPages.find((item) => item.path === "/products")!],
  [/^\/shop\/category\//, helpPages.find((item) => item.path === "/shop")!],
  [/^\/shop\/[^/]+$/, helpPages.find((item) => item.path === "/shop/:slug")!],
  [/^\/reserve\//, helpPages.find((item) => item.path === "/reserve/:slug")!],
  [/^\/reservation\//, helpPages.find((item) => item.path === "/reservation/:token")!],
  [/^\/pages\//, helpPages.find((item) => item.path === "/pages/:slug")!],
  [/^\/app\/sales\/[^/]+\/receipt$/, helpPages.find((item) => item.path === "/app/sales/:saleId/receipt")!],
  [/^\/docs\/category\//, helpPages.find((item) => item.path === "/docs")!],
  [/^\/docs\/[^/]+\/[^/]+$/, helpPages.find((item) => item.path === "/docs")!],
]

const fallbackHelp: PageHelp = {
  path: "*",
  title: "System guidance and workflow",
  category: "troubleshooting",
  summary: "This page is part of the TMS ERP system. Use the toolbar actions and filters to manage records securely, then open the full SULL documentation for the exact workflow.",
  workflow: [
    "View and search: use the page search and filters to locate the record you need.",
    "Create and edit: use the primary action button, complete required fields and save carefully.",
    "Check relationships: open linked customer, product, stock or finance records before finalising changes.",
    "Verify the result: confirm the record appears in the relevant list and totals or statuses updated.",
    "Get help: open the page guide or FAQ assistant if an action is unclear.",
  ],
  details: {
    "Single source": "ERP records are authoritative for operations. Notes or screenshots should not replace them.",
    "Permissions": "Actions are protected by role and platform permissions. Missing actions usually mean missing permission.",
    "Support": "Refer to the SULL System Documentation for deep-dive procedures and troubleshooting.",
  },
  faqs: ["Why can I not see an action?", "How do I verify a change?", "Where are the full docs?"],
  keywords: ["help", "guide", "fallback", "workflow", "docs"],
}

export function getPageHelp(pathname: string): PageHelp {
  const cleanPath = pathname.replace(/\/+$/, "") || "/"
  const exact = helpPages.find((item) => item.path === cleanPath)
  if (exact) {
    return exact
  }

  const pattern = patternHelp.find(([expression]) => expression.test(cleanPath))
  return pattern ? pattern[1] : fallbackHelp
}

function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
}

export type HelpArticle = PageHelp & {
  slug: string
  href: string
}

export const helpArticles: HelpArticle[] = helpPages.map((page) => ({
  ...page,
  slug: slugify(page.title),
  href: `${DOCS_BASE_PATH}/${page.category}/${slugify(page.title)}`,
}))

export function findHelpArticle(category: string, slug: string) {
  return helpArticles.find((article) => article.category === category && article.slug === slug)
}

export function getCategory(category: string) {
  return helpCategories.find((item) => item.slug === category)
}

export function articlesInCategory(category: string) {
  return helpArticles.filter((article) => article.category === category)
}

export function searchHelp(query: string): HelpArticle[] {
  const term = query.trim().toLowerCase()
  if (!term) {
    return []
  }

  return helpArticles
    .map((article) => {
      const title = article.title.toLowerCase()
      const summary = article.summary.toLowerCase()
      const keywords = article.keywords.join(" ").toLowerCase()
      const body = [...article.workflow, ...Object.values(article.details), ...article.faqs].join(" ").toLowerCase()
      let score = 0
      if (title.includes(term)) score += 10
      if (summary.includes(term)) score += 5
      if (keywords.includes(term)) score += 4
      if (body.includes(term)) score += 2
      return { article, score }
    })
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score || a.article.title.localeCompare(b.article.title))
    .map((result) => result.article)
}

export function openPageHelp(): void {
  window.dispatchEvent(new Event(HELP_EVENT))
}

export function openAssistant(question?: string): void {
  window.dispatchEvent(new CustomEvent(FAQ_EVENT, { detail: { question: question ?? "" } }))
}

export function openDocs(path = DOCS_BASE_PATH): void {
  window.open(path, "_blank", "noopener,noreferrer")
}
