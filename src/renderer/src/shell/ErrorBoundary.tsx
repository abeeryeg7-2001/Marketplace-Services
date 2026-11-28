import { Component, type ReactNode } from 'react'

/** Keeps one broken screen from blanking the whole app. */
export class ErrorBoundary extends Component<{ children: ReactNode; title: string; retry: string; resetKey: string }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  componentDidUpdate(prev: { resetKey: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null })
  }
  componentDidCatch(error: Error) {
    console.error(error)
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div role="alert" className="rounded-lg border border-danger/30 bg-danger-soft p-6">
        <p className="font-semibold text-text">{this.props.title}</p>
        <p className="mt-1 text-sm text-muted" dir="ltr">{this.state.error.message}</p>
        <button type="button" className="mt-3 h-10 rounded-full border border-border bg-surface px-4 text-sm font-semibold hover:bg-surface-2" onClick={() => this.setState({ error: null })}>{this.props.retry}</button>
      </div>
    )
  }
}
