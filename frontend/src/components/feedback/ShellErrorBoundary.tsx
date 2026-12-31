import { Component, type ErrorInfo, type ReactNode } from "react"
import { RouteError } from "./RouteError"

const HOOK_DISPATCHER_ERROR = /Cannot read properties of null \(reading '[a-zA-Z]+'\)/

export class ShellErrorBoundary extends Component<{ children: ReactNode }, { error: unknown }> {
  state: { error: unknown } = { error: null }

  static getDerivedStateFromError(error: unknown) {
    return { error }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error("Route render error:", error, info)
    if (HOOK_DISPATCHER_ERROR.test(error instanceof Error ? error.message : String(error))) {
      if (!sessionStorage.getItem("tms-route-error-reloaded")) {
        sessionStorage.setItem("tms-route-error-reloaded", "1")
        window.location.reload()
      }
    }
  }

  render() {
    if (this.state.error) {
      return <RouteError error={this.state.error} reset={() => this.setState({ error: null })} />
    }
    return this.props.children
  }
}
