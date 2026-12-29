import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    console.error('Application render error:', error, info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-[70vh] flex-col items-center justify-center bg-[#FAF8F5] px-6 text-center">
          <p className="text-[10px] uppercase tracking-[0.3em] text-[#9A7C45]">Select Dresses</p>
          <h1 className="mt-3 font-serif text-4xl font-light text-[#121211]">Something went wrong</h1>
          <p className="mt-3 max-w-md text-sm leading-6 text-[#756F66]">
            We could not load this page. Please return to the atelier or try again.
          </p>
          <a
            href="/"
            className="mt-7 bg-[#121211] px-7 py-3.5 text-[10px] uppercase tracking-[0.22em] text-[#FAF8F5] hover:bg-[#9A7C45]"
          >
            Return Home
          </a>
        </main>
      )
    }

    return this.props.children
  }
}
