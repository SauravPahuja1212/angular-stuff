/**
 * Main App Component
 *
 * This is the root component that sets up the overall application structure,
 * including routing, layout, and global providers.
 */

import React, { useEffect, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from 'react-error-boundary';
import { Toaster } from 'react-hot-toast';

// Components
import { AppLayout } from './components/layout/AppLayout';
import { LoadingSpinner } from './components/ui/LoadingSpinner';
import { ErrorFallback } from './components/ui/ErrorFallback';

// Pages (lazy loaded)
const PlaygroundPage = React.lazy(() => import('./components/playground/PlaygroundPage'));
const ProjectsPage = React.lazy(() => import('./components/projects/ProjectsPage'));
const SettingsPage = React.lazy(() => import('./components/settings/SettingsPage'));
const SimpleInspectorDemo = React.lazy(() => import('./components/playground/SimpleInspectorDemo'));

// Store
import useEditorStore from './stores/editorStore';

// Styles
import './App.css';

// Create QueryClient instance
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
    mutations: {
      retry: 1,
    },
  },
});

const App: React.FC = () => {
  const { actions } = useEditorStore();

  // Initialize app
  useEffect(() => {
    // Set default user for demo purposes
    actions.setUser({
      id: 'demo-user',
      name: 'Demo User',
      role: 'admin',
    });

    // Load any persisted state or sample project
    const initializeApp = async () => {
      try {
        // Check if there's a project in localStorage
        const savedProject = localStorage.getItem('cosmos-current-project');
        if (savedProject) {
          const project = JSON.parse(savedProject);
          actions.loadProject(project);
        } else {
          // Create a sample project for demonstration
          actions.createNewProject('Sample Form', 'A demonstration form with various field types');
        }
      } catch (error) {
        console.error('Failed to initialize app:', error);
        // Create a fallback project
        actions.createNewProject('New Form', 'Getting started with Cosmos');
      }
    };

    initializeApp();
  }, [actions]);

  return (
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary FallbackComponent={ErrorFallback}>
        <Router>
          <div className="app min-h-screen bg-gray-50">
            <Routes>
              {/* Inspector Demo route */}
              <Route
                path="/inspector-demo"
                element={
                  <AppLayout>
                    <Suspense fallback={<LoadingSpinner />}>
                      <SimpleInspectorDemo />
                    </Suspense>
                  </AppLayout>
                }
              />

              {/* Main playground route */}
              <Route
                path="/"
                element={
                  <AppLayout>
                    <Suspense fallback={<LoadingSpinner />}>
                      <PlaygroundPage />
                    </Suspense>
                  </AppLayout>
                }
              />

              {/* Playground with project ID */}
              <Route
                path="/playground/:projectId?"
                element={
                  <AppLayout>
                    <Suspense fallback={<LoadingSpinner />}>
                      <PlaygroundPage />
                    </Suspense>
                  </AppLayout>
                }
              />

              {/* Projects management */}
              <Route
                path="/projects"
                element={
                  <AppLayout>
                    <Suspense fallback={<LoadingSpinner />}>
                      <ProjectsPage />
                    </Suspense>
                  </AppLayout>
                }
              />

              {/* Settings */}
              <Route
                path="/settings"
                element={
                  <AppLayout>
                    <Suspense fallback={<LoadingSpinner />}>
                      <SettingsPage />
                    </Suspense>
                  </AppLayout>
                }
              />

              {/* Redirect unknown routes to home */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>

            {/* Global Toast Notifications */}
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 4000,
                style: {
                  background: '#ffffff',
                  color: '#374151',
                  border: '1px solid #e5e7eb',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  padding: '0.75rem 1rem',
                  boxShadow:
                    '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
                },
                success: {
                  iconTheme: {
                    primary: '#10b981',
                    secondary: '#ffffff',
                  },
                },
                error: {
                  iconTheme: {
                    primary: '#ef4444',
                    secondary: '#ffffff',
                  },
                },
              }}
            />
          </div>
        </Router>
      </ErrorBoundary>
    </QueryClientProvider>
  );
};

export default App;
