import React, { Component, ErrorInfo, ReactNode } from 'react';
import { ChmsuSeal } from './ChmsuSeal';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
  isPermissionError: boolean;
  path: string | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
    isPermissionError: false,
    path: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    let errorMessage = error.message || 'An unexpected application error occurred.';
    let isPermissionError = false;
    let path: string | null = null;

    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        errorMessage = parsed.error;
        path = parsed.path || null;
        isPermissionError =
          parsed.error.toLowerCase().includes('permission') ||
          parsed.error.toLowerCase().includes('insufficient');
      }
    } catch {
      // plain error message
    }

    return {
      hasError: true,
      errorMessage,
      isPermissionError,
      path,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-white border border-[#e2e8f0] rounded-lg shadow-md p-6 space-y-4 text-center">
            <div className="flex justify-center">
              <ChmsuSeal size={56} />
            </div>
            <h2 className="text-lg font-extrabold text-[#161c26]">
              {this.state.isPermissionError
                ? 'Access Permission Denied by Security Policy'
                : 'Something Went Wrong'}
            </h2>
            <p className="text-xs text-[#5b6472] leading-relaxed">
              {this.state.isPermissionError
                ? 'Your current institutional role does not have permission to perform that database action. Contact the CHMSU System Administrator to update your assigned role.'
                : this.state.errorMessage}
            </p>
            {this.state.path && (
              <div className="text-[11px] font-mono bg-[#f8fafc] border border-[#e2e8f0] rounded px-3 py-1.5 text-[#5b6472]">
                Resource: {this.state.path}
              </div>
            )}
            <div className="pt-2 flex justify-center gap-2">
              <button
                onClick={() => this.setState({ hasError: false, errorMessage: '', isPermissionError: false, path: null })}
                className="px-4 py-2 bg-[#007528] hover:bg-[#005c20] text-white text-xs font-bold rounded cursor-pointer"
              >
                Try Again
              </button>
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-white border border-[#e2e8f0] hover:bg-[#f8fafc] text-[#161c26] text-xs font-semibold rounded cursor-pointer"
              >
                Reload System
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
