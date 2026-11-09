import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Trash2, ChevronDown, ChevronUp } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  showDetails: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
    showDetails: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error caught by ErrorBoundary:', error, errorInfo);
    this.setState({ errorInfo });
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetAndReload = () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch (e) {
      console.warn('Could not clear storage:', e);
    }
    window.location.href = window.location.pathname;
  };

  private toggleDetails = () => {
    this.setState((prev) => ({ showDetails: !prev.showDetails }));
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen bg-[#0c0c10] text-[#f4f4f6] flex items-center justify-center p-4 selection:bg-[#e05d38]">
          <div className="w-full max-w-md rounded-3xl border border-[#242432] bg-[#13131a] p-6 sm:p-8 shadow-2xl text-center">
            {/* Warning Icon */}
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e05d38]/10 border border-[#e05d38]/30 text-[#e05d38] shadow-lg shadow-[#e05d38]/10">
              <AlertTriangle className="h-7 w-7" />
            </div>

            <h2 className="text-xl font-bold tracking-tight text-white mb-2">
              Something went wrong
            </h2>
            <p className="text-xs text-[#8c8c9e] mb-6 leading-relaxed">
              An unexpected runtime error occurred while rendering the workspace. You can refresh the view or reset local cache to restore application state.
            </p>

            {/* Action buttons */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full h-11 rounded-xl bg-gradient-to-r from-[#e05d38] to-[#c74d29] hover:from-[#e86742] hover:to-[#d0532d] text-white font-semibold text-xs shadow-lg shadow-[#e05d38]/20 flex items-center justify-center gap-2 transition active:scale-[0.99] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reload Application</span>
              </button>

              <button
                type="button"
                onClick={this.handleResetAndReload}
                className="w-full h-11 rounded-xl bg-[#1c1c27] hover:bg-[#252533] border border-[#2e2e3e] text-[#8c8c9e] hover:text-white font-medium text-xs flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Local Cache & Restart</span>
              </button>
            </div>

            {/* Error stack trace toggle */}
            <div className="mt-6 border-t border-[#242432] pt-4 text-left">
              <button
                type="button"
                onClick={this.toggleDetails}
                className="flex items-center justify-between w-full text-[11px] text-[#8c8c9e] hover:text-zinc-300 transition"
              >
                <span>Error details</span>
                {this.state.showDetails ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              {this.state.showDetails && (
                <div className="mt-2 p-3 rounded-xl bg-[#0a0a0e] border border-[#1e1e28] text-[10px] font-mono text-rose-300/90 overflow-x-auto max-h-48 whitespace-pre-wrap break-all">
                  <div className="font-bold text-rose-400 mb-1">
                    {this.state.error?.name}: {this.state.error?.message}
                  </div>
                  {this.state.error?.stack}
                  {this.state.errorInfo?.componentStack}
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
