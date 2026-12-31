function messageFrom(error: unknown) {
  if (error && typeof error === "object" && "status" in error) {
    const status = (error as { status?: unknown }).status
    const statusText = (error as { statusText?: unknown }).statusText
    const msg = `${status ?? ""} ${String(statusText ?? "")}`.trim()
    if (msg) return msg
  }
  if (error instanceof Error) return error.message
  if (typeof error === "string") return error
  return "A rendering error occurred."
}

export function RouteError({ error, reset }: { error?: unknown; reset?: () => void }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-2xl font-bold tracking-tight">Something went wrong</h1>
      <p className="max-w-xl text-sm text-muted-foreground">{messageFrom(error)}</p>
      <div className="flex gap-2">
        {reset ? <button type="button" onClick={reset} className="rounded-lg border px-4 py-2 text-sm font-medium">Try again</button> : null}
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-lg bg-brand-green px-4 py-2 text-sm font-bold text-white"
        >
          Reload
        </button>
      </div>
    </div>
  )
}

export function RouteErrorElement() {
  return <RouteError />
}
