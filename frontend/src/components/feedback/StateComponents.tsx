import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { AlertTriangle, ArrowRight, LockKeyhole, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"

const panelClass = "mx-auto flex w-full max-w-xl flex-col items-center justify-center rounded-2xl border border-brand-line bg-card px-6 py-10 text-center shadow-sm"

export function LoadingState({ text = "Loading..." }: { text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center p-8 space-y-4" role="status" aria-live="polite">
      <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" aria-hidden="true" />
      <p className="text-sm text-muted-foreground">{text}</p>
    </div>
  )
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton h-4 w-full ${className}`} aria-hidden="true" />
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className={`${panelClass} space-y-3`}>
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      {description && <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>}
      {action}
    </div>
  )
}

export function ErrorState({ title = "Something went wrong", description = "We could not load this section. Check your connection, try again, and if the problem continues sign out and sign back in or contact your administrator.", retry, action }: { title?: string; description?: string; retry?: () => void; action?: ReactNode }) {
  return (
    <div className={`${panelClass} space-y-4`} role="alert">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive" aria-hidden="true">
        <AlertTriangle className="h-6 w-6" />
      </span>
      <div className="space-y-2">
        <h2 className="text-lg font-semibold text-destructive">{title}</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {retry && (
          <Button type="button" onClick={retry} className="min-h-11 gap-2">
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Try again
          </Button>
        )}
        {action}
      </div>
      <p className="text-xs text-muted-foreground">If retrying does not help, refresh the page or sign in again to restore your session.</p>
    </div>
  )
}

export function SuccessState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className={`${panelClass} space-y-3`} role="status">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      {description && <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>}
      {action}
    </div>
  )
}

export function PermissionDeniedState({ title = "Access denied", description = "Your account does not have permission for this section. Ask your platform or branch administrator to grant the required role, or switch to an account that has access.", action }: { title?: string; description?: string; action?: ReactNode }) {
  return (
    <div className={`${panelClass} space-y-4`} role="alert">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-signal/10 text-brand-signal-deep" aria-hidden="true">
        <LockKeyhole className="h-6 w-6" />
      </span>
      <div className="space-y-2">
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {action ?? (
          <>
            <Link to="/app" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-ink px-4 text-sm font-bold text-white transition-colors hover:bg-brand-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal">
              Go to workspace <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/login" className="inline-flex min-h-11 items-center rounded-lg border border-brand-line bg-background px-4 text-sm font-bold text-foreground transition-colors hover:border-brand-signal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-signal">
              Switch account
            </Link>
          </>
        )}
      </div>
    </div>
  )
}
