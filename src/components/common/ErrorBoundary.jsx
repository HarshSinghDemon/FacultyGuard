/**
 * TOP-LEVEL APPLICATION ERROR BOUNDARY
 * Prevents silent white-screen crashes on corrupt localStorage state or unexpected runtime errors.
 */

import React, { Component } from 'react';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected workspace rendering error.',
    };
  }

  componentDidCatch(error, info) {
    console.error('[Faculty Guard] UI ErrorBoundary caught:', error, info?.componentStack);
  }

  handleResetAndReload = () => {
    try {
      localStorage.removeItem('faculty_guard_user');
      localStorage.removeItem('faculty_guard_token');
    } catch {
      // Ignore storage error
    }
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F1E8] text-[#353528] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl p-6 space-y-4 shadow-sm">
            <div className="text-xs font-mono uppercase tracking-wider text-[#C96A4B]">
              Workspace Recovery
            </div>
            <h1 className="text-xl font-semibold">Faculty Guard hit a temporary display error</h1>
            <p className="text-xs text-[#716F5C] leading-relaxed break-words">
              {this.state.errorMessage}
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] text-xs font-medium cursor-pointer"
              >
                Reload page
              </button>
              <button
                type="button"
                onClick={this.handleResetAndReload}
                className="px-4 py-2 rounded-xl bg-[#68744E] text-white text-xs font-semibold cursor-pointer"
              >
                Reset local session &amp; reload
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
