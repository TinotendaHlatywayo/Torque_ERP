import { Suspense, lazy, useEffect, type ReactNode } from "react"
import { createBrowserRouter, Navigate, Outlet, useParams } from "react-router-dom"
import LoginPage from "./pages/auth/LoginPage"
import SignUpPage from "./pages/auth/SignUpPage"
import PlatformLandingPage from "./pages/platform/LandingPage"
import { ProtectedRoute } from "./components/layout/ProtectedRoute"
import { PlatformShell } from "./components/layout/PlatformShell"
import { CartDrawerHost } from "./components/public/CartDrawer"
import { openCartDrawer } from "./lib/cartDrawer"
import { LoadingState } from "./components/feedback/StateComponents"
import { SystemNotFound } from "./components/feedback/SystemNotFound"
import { HelpDock } from "./components/help/HelpDock"
import { ShellErrorBoundary } from "./components/feedback/ShellErrorBoundary"
import { RouteErrorElement } from "./components/feedback/RouteError"

const HomePage = lazy(() => import("./pages/public/HomePage"))
const ShopPage = lazy(() => import("./pages/public/ShopPage"))
const ProductPage = lazy(() => import("./pages/public/ProductPage"))
const AboutPage = lazy(() => import("./pages/public/AboutPage"))
const ServicesPage = lazy(() => import("./pages/public/ServicesPage"))
const InsurancePage = lazy(() => import("./pages/public/InsurancePage"))
const InsuranceProductPage = lazy(() => import("./pages/public/InsuranceProductPage"))
const ContactPage = lazy(() => import("./pages/public/ContactPage"))
const ReservationPage = lazy(() => import("./pages/public/ReservationPage"))
const ReservationStatusPage = lazy(() => import("./pages/public/ReservationStatusPage"))
const CmsPage = lazy(() => import("./pages/public/CmsPage"))
const NotFoundPage = lazy(() => import("./pages/public/NotFoundPage"))
const AccountPage = lazy(() => import("./pages/public/AccountPage"))

const DashboardPage = lazy(() => import("./pages/app/DashboardPage"))
const AnalyticsPage = lazy(() => import("./pages/app/AnalyticsPage"))
const InventoryIntelligencePage = lazy(() => import("./pages/app/InventoryIntelligencePage"))
const ProductsPage = lazy(() => import("./pages/app/ProductsPage"))
const CustomersPage = lazy(() => import("./pages/app/CustomersPage"))
const StockPage = lazy(() => import("./pages/app/StockPage"))
const PosPage = lazy(() => import("./pages/app/PosPage"))
const ReceiptPage = lazy(() => import("./pages/app/ReceiptPage"))
const SalesHistoryPage = lazy(() => import("./pages/app/SalesHistoryPage"))
const SyncCenterPage = lazy(() => import("./pages/app/SyncCenterPage"))
const ReservationsPage = lazy(() => import("./pages/app/ReservationsPage"))
const CustomerRequestsPage = lazy(() => import("./pages/app/CustomerRequestsPage"))
const UsersPage = lazy(() => import("./pages/app/UsersPage"))
const EmployeesPage = lazy(() => import("./pages/app/EmployeesPage"))
const HrRecordsPage = lazy(() => import("./pages/app/HrRecordsPage"))
const PayrollPage = lazy(() => import("./pages/app/PayrollPage"))
const TasksPage = lazy(() => import("./pages/app/TasksPage"))
const JobsPage = lazy(() => import("./pages/app/JobsPage"))
const TransfersPage = lazy(() => import("./pages/app/TransfersPage"))
const CatalogueSearchPage = lazy(() => import("./pages/app/CatalogueSearchPage"))
const LoyaltyPage = lazy(() => import("./pages/app/LoyaltyPage"))
const AssetsPage = lazy(() => import("./pages/app/AssetsPage"))
const AuditLogPage = lazy(() => import("./pages/app/AuditLogPage"))
const SettingsPage = lazy(() => import("./pages/app/SettingsPage"))
const PlatformAuditLogPage = lazy(() => import("./pages/platform/AuditLogPage"))
const PlatformAnalyticsPage = lazy(() => import("./pages/platform/AnalyticsPage"))
const PlatformBranchesPage = lazy(() => import("./pages/platform/BranchesPage"))
const ContentPage = lazy(() => import("./pages/platform/ContentPage"))
const DocsPage = lazy(() => import("./pages/help/DocsPage"))

function AppFrame() {
  return (
    <ShellErrorBoundary>
      <Outlet />
      <CartDrawerHost />
      <HelpDock />
    </ShellErrorBoundary>
  )
}

const routeErrorElement = <RouteErrorElement />

function CategoryRedirect() {
  const { categorySlug } = useParams()
  return <Navigate to={categorySlug ? `/shop/category/${categorySlug}` : "/shop"} replace />
}

function CartRedirect() {
  useEffect(() => {
    openCartDrawer()
  }, [])

  return <Navigate to="/" replace />
}

const SYSTEM_ROUTE_PREFIXES = ["platform", "app", "admin", "console", "dashboard", "workspace", "system", "erp", "tms", "pos", "inventory", "branches"]

function SystemRouteFallback() {
  const path = window.location.pathname.replace(/^\/+/, "")
  const prefix = path.split("/")[0]
  const isSystemRoute = SYSTEM_ROUTE_PREFIXES.includes(prefix)

  if (!isSystemRoute) {
    return withSuspense(<NotFoundPage />)
  }

  const area = prefix === "app" ? "workspace" : prefix === "platform" ? "platform" : "general"
  return <ProtectedRoute platformOnly={prefix === "platform"}><SystemNotFound area={area} /></ProtectedRoute>
}

function routeLoading() {
  return <LoadingState text="Loading page..." />
}

function withSuspense(node: ReactNode) {
  return <Suspense fallback={routeLoading()}>{node}</Suspense>
}

function protectedPage(node: ReactNode, options?: { platformOnly?: boolean; platformPermission?: string }) {
  return <ProtectedRoute {...options}>{withSuspense(node)}</ProtectedRoute>
}

export const router = createBrowserRouter([
  {
    element: <AppFrame />,
    errorElement: routeErrorElement,
    children: [
  {
    path: "/",
    element: withSuspense(<HomePage />),
  },
  {
    path: "/about",
    element: withSuspense(<AboutPage />),
  },
  {
    path: "/services",
    element: withSuspense(<ServicesPage />),
  },
  {
    path: "/insurance",
    element: withSuspense(<InsurancePage />),
  },
  {
    path: "/insurance/:slug",
    element: withSuspense(<InsuranceProductPage />),
  },
  {
    path: "/contact",
    element: withSuspense(<ContactPage />),
  },
  {
    path: "/products",
    element: <Navigate to="/shop" replace />,
  },
  {
    path: "/products/category/:categorySlug",
    element: <CategoryRedirect />,
  },
  {
    path: "/shop",
    element: withSuspense(<ShopPage />),
  },
  {
    path: "/shop/category/:categorySlug",
    element: withSuspense(<ShopPage />),
  },
  {
    path: "/shop/:slug",
    element: withSuspense(<ProductPage />),
  },
  {
    path: "/reserve/:slug",
    element: withSuspense(<ReservationPage />),
  },
  {
    path: "/reservation/:token",
    element: withSuspense(<ReservationStatusPage />),
  },
  {
    path: "/pages/:slug",
    element: withSuspense(<CmsPage />),
  },
  {
    path: "/cart",
    element: <CartRedirect />,
  },
  {
    path: "/account",
    element: withSuspense(<AccountPage />),
  },
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/signup",
    element: <SignUpPage />,
  },
  {
    path: "/help",
    element: <Navigate to="/docs" replace />,
  },
  {
    path: "/docs",
    element: withSuspense(<DocsPage />),
  },
  {
    path: "/docs/search",
    element: withSuspense(<DocsPage />),
  },
  {
    path: "/docs/category/:category",
    element: withSuspense(<DocsPage />),
  },
  {
    path: "/docs/:category/:slug",
    element: withSuspense(<DocsPage />),
  },
  {
    path: "/app",
    element: protectedPage(<DashboardPage />),
  },
  {
    path: "/app/analytics",
    element: protectedPage(<AnalyticsPage />),
  },
  {
    path: "/app/inventory-intelligence",
    element: protectedPage(<InventoryIntelligencePage />),
  },
  {
    path: "/app/products",
    element: protectedPage(<ProductsPage />),
  },
  {
    path: "/app/catalogue-search",
    element: protectedPage(<CatalogueSearchPage />),
  },
  {
    path: "/app/customers",
    element: protectedPage(<CustomersPage />),
  },
  {
    path: "/app/stock",
    element: protectedPage(<StockPage />),
  },
  {
    path: "/app/pos",
    element: protectedPage(<PosPage />),
  },
  {
    path: "/app/sales/:saleId/receipt",
    element: protectedPage(<ReceiptPage />),
  },
  {
    path: "/app/sales",
    element: protectedPage(<SalesHistoryPage />),
  },
  {
    path: "/app/reservations",
    element: protectedPage(<ReservationsPage />),
  },
  {
    path: "/app/customer-requests",
    element: protectedPage(<CustomerRequestsPage />),
  },
  {
    path: "/app/sync",
    element: protectedPage(<SyncCenterPage />),
  },
  {
    path: "/app/users",
    element: protectedPage(<UsersPage />),
  },
  {
    path: "/app/employees",
    element: protectedPage(<EmployeesPage />),
  },
  {
    path: "/app/hr",
    element: protectedPage(<HrRecordsPage />),
  },
  {
    path: "/app/payroll",
    element: protectedPage(<PayrollPage />),
  },
  {
    path: "/app/tasks",
    element: protectedPage(<TasksPage />),
  },
  {
    path: "/app/jobs",
    element: protectedPage(<JobsPage />),
  },
  {
    path: "/app/transfers",
    element: protectedPage(<TransfersPage />),
  },
  {
    path: "/app/loyalty",
    element: protectedPage(<LoyaltyPage />),
  },
  {
    path: "/app/assets",
    element: protectedPage(<AssetsPage />),
  },
  {
    path: "/app/audit",
    element: protectedPage(<AuditLogPage />),
  },
  {
    path: "/app/settings",
    element: protectedPage(<SettingsPage />),
  },
  {
    path: "/app/*",
    element: <ProtectedRoute><SystemNotFound area="workspace" /></ProtectedRoute>,
  },
  {
    element: <PlatformShell />,
    children: [
      {
        path: "/platform",
        element: protectedPage(<PlatformLandingPage />, { platformOnly: true }),
      },
      {
        path: "/platform/analytics",
        element: protectedPage(<PlatformAnalyticsPage />, { platformPermission: "platform.reports.view" }),
      },
      {
        path: "/platform/branches",
        element: protectedPage(<PlatformBranchesPage />, { platformPermission: "platform.branches.view" }),
      },
      {
        path: "/platform/content",
        element: protectedPage(<ContentPage />, { platformPermission: "platform.content.manage" }),
      },
      {
        path: "/platform/audit",
        element: protectedPage(<PlatformAuditLogPage />, { platformPermission: "platform.audit.view" }),
      },
      {
        path: "*",
        element: <ProtectedRoute platformOnly><SystemNotFound area="platform" /></ProtectedRoute>,
      },
    ],
  },
  {
    path: "*",
    element: <SystemRouteFallback />,
  },
    ],
  },
], {
  future: {
    v7_relativeSplatPath: true,
  },
})
