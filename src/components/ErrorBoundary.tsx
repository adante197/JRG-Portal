import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-zinc-50/50 backdrop-blur-sm">
          <div className="max-w-md w-full bg-white border border-zinc-100 rounded-[2.5rem] p-12 shadow-2xl shadow-zinc-200/50 space-y-10 text-center relative overflow-hidden">
            {/* Background Accent */}
            <div className="absolute top-0 left-0 right-0 h-2 bg-red-500" />
            
            <div className="inline-flex p-6 bg-red-50 rounded-full">
              <AlertTriangle className="w-12 h-12 text-red-500" />
            </div>

            <div className="space-y-4">
              <h2 className="text-3xl font-black text-zinc-900 tracking-tight leading-tight">
                Oops! Something <br/>Went Wrong
              </h2>
              <p className="text-zinc-500 font-medium leading-relaxed">
                The portal encountered an unexpected error. Don't worry, your data is safe. Try refreshing the page to continue.
              </p>
            </div>

            {this.state.error && (
              <div className="p-4 bg-zinc-50 rounded-2xl border border-zinc-100/50">
                <code className="text-[10px] font-mono text-zinc-400 block text-left break-all opacity-60">
                  ERROR: {this.state.error.message}
                </code>
              </div>
            )}

            <button
              onClick={() => window.location.reload()}
              className="w-full flex items-center justify-center gap-3 py-5 bg-zinc-900 text-white font-black rounded-2xl hover:bg-zinc-800 transition-all hover:scale-[1.02] active:scale-[0.98] shadow-xl shadow-zinc-900/10 group"
            >
              <RefreshCcw className="w-5 h-5 group-hover:rotate-180 transition-transform duration-500" />
              REFRESH PORTAL
            </button>
            
            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
              JRGVC Portal System
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
