/**
 * Error Fallback Component
 *
 * A fallback UI component for error boundaries that displays error information
 * and provides options for recovery
 */

import React from 'react';
import { FallbackProps } from 'react-error-boundary';
import { AlertTriangle, RefreshCw, Home, Bug } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ErrorFallbackProps extends FallbackProps {
  minimal?: boolean;
}

export const ErrorFallback: React.FC<ErrorFallbackProps> = ({
  error,
  resetErrorBoundary,
  minimal = false
}) => {
  const isDevelopment = import.meta.env.DEV;

  // Extract useful error information
  const errorMessage = error?.message || 'An unexpected error occurred';
  const errorStack = error?.stack;
  const errorName = error?.name || 'Error';

  const handleReload = () => {
    window.location.reload();
  };

  const handleGoHome = () => {
    window.location.href = '/';
  };

  const handleReportError = () => {
    // In a real app, this would send error reports to your error tracking service
    console.error('Error reported:', { error, errorMessage, errorStack });

    // For demo purposes, copy error to clipboard
    if (navigator.clipboard) {
      const errorReport = `
Error Name: ${errorName}
Error Message: ${errorMessage}
Stack Trace: ${errorStack || 'Not available'}
User Agent: ${navigator.userAgent}
URL: ${window.location.href}
Timestamp: ${new Date().toISOString()}
`.trim();

      navigator.clipboard.writeText(errorReport).then(() => {
        alert('Error details copied to clipboard');
      });
    }
  };

  if (minimal) {
    return (
      <div className="flex items-center justify-center p-4 bg-red-50 border border-red-200 rounded-md">
        <AlertTriangle className="w-5 h-5 text-red-600 mr-2" />
        <span className="text-sm text-red-800">Something went wrong</span>
        <button
          onClick={resetErrorBoundary}
          className="ml-2 text-sm text-red-700 hover:text-red-900 underline"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
      <div className="max-w-md w-full bg-white shadow-lg rounded-lg p-8 text-center">
        {/* Error Icon */}
        <div className="mb-6">
          <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-red-600" />
          </div>
        </div>

        {/* Error Title */}
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Oops! Something went wrong
        </h1>

        {/* Error Message */}
        <p className="text-gray-600 mb-6">
          {errorMessage}
        </p>

        {/* Development Error Details */}
        {isDevelopment && errorStack && (
          <details className="mb-6 text-left">
            <summary className="text-sm font-medium text-gray-700 cursor-pointer hover:text-gray-900 mb-2">
              Show technical details
            </summary>
            <div className="bg-gray-50 border border-gray-200 rounded p-3 text-xs font-mono text-gray-600 overflow-auto max-h-32">
              <pre className="whitespace-pre-wrap">{errorStack}</pre>
            </div>
          </details>
        )}

        {/* Action Buttons */}
        <div className="space-y-3">
          <button
            onClick={resetErrorBoundary}
            className={cn(
              "w-full inline-flex items-center justify-center px-4 py-2 text-sm font-medium rounded-md",
              "bg-blue-600 text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2",
              "transition-colors"
            )}
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Try Again
          </button>

          <div className="flex space-x-3">
            <button
              onClick={handleReload}
              className={cn(
                "flex-1 inline-flex items-center justify-center px-4 py-2 text-sm font-medium rounded-md",
                "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50",
                "focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2",
                "transition-colors"
              )}
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Reload Page
            </button>

            <button
              onClick={handleGoHome}
              className={cn(
                "flex-1 inline-flex items-center justify-center px-4 py-2 text-sm font-medium rounded-md",
                "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50",
                "focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2",
                "transition-colors"
              )}
            >
              <Home className="w-4 h-4 mr-2" />
              Go Home
            </button>
          </div>

          <button
            onClick={handleReportError}
            className={cn(
              "w-full inline-flex items-center justify-center px-4 py-2 text-sm font-medium rounded-md",
              "text-gray-600 hover:text-gray-800",
              "transition-colors"
            )}
          >
            <Bug className="w-4 h-4 mr-2" />
            Report this error
          </button>
        </div>

        {/* Footer */}
        <div className="mt-8 pt-6 border-t border-gray-200">
          <p className="text-xs text-gray-500">
            If this problem persists, please contact support or check the console for more details.
          </p>
        </div>
      </div>

      {/* Additional Debug Info for Development */}
      {isDevelopment && (
        <div className="mt-8 max-w-2xl w-full">
          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <Bug className="w-5 h-5 mr-2 text-red-600" />
              Debug Information
            </h3>

            <div className="space-y-4 text-sm">
              <div>
                <label className="block font-medium text-gray-700 mb-1">Error Name:</label>
                <code className="bg-gray-100 px-2 py-1 rounded text-gray-900">{errorName}</code>
              </div>

              <div>
                <label className="block font-medium text-gray-700 mb-1">Error Message:</label>
                <code className="bg-gray-100 px-2 py-1 rounded text-gray-900 block">{errorMessage}</code>
              </div>

              <div>
                <label className="block font-medium text-gray-700 mb-1">Component Stack:</label>
                <div className="bg-gray-100 p-3 rounded text-xs font-mono max-h-40 overflow-auto">
                  <pre className="whitespace-pre-wrap text-gray-700">
                    {error?.componentStack || 'Not available'}
                  </pre>
                </div>
              </div>

              <div>
                <label className="block font-medium text-gray-700 mb-1">Error Boundary:</label>
                <div className="bg-gray-100 p-3 rounded text-xs">
                  <p className="text-gray-600">
                    This error was caught by an Error Boundary. The application has been prevented from crashing.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ErrorFallback;
