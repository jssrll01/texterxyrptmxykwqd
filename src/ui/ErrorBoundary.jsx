import { Component } from 'react'
import { TriangleAlert, RotateCw } from 'lucide-react'

export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Texter error', error, info && info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <main className="fail" role="alert">
        <TriangleAlert size={36} />
        <h1>Something went wrong</h1>
        <p>Your saved texts are untouched. Reload to continue.</p>
        <button className="btn" onClick={() => window.location.reload()}>
          <RotateCw size={18} />
          Reload
        </button>
      </main>
    )
  }
}
