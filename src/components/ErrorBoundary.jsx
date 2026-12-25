import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Something unexpected happened.',
    };
  }

  componentDidCatch(error, info) {
    console.error('Anchor ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Anchor ran into a connection or permission issue while syncing.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) {
          friendly = `Sync error (${parsed.operationType || 'operation'}): ${parsed.error}`;
        }
      } catch {
        if (this.state.message) {
          friendly = this.state.message;
        }
      }

      return (
        <div className="min-h-screen bg-[#050507] text-[#f4f4f5] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl border border-white/[0.1] bg-[#111114] p-6 space-y-4">
            <h1 className="font-display text-lg font-semibold text-[#f4f4f5]">
              Something interrupted Anchor
            </h1>
            <p className="text-sm leading-relaxed text-[#a1a1aa]">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg bg-[#f4f4f5] px-4 py-2 text-xs font-semibold text-[#050507] hover:bg-amber-200 transition-colors"
            >
              Reload Anchor
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
