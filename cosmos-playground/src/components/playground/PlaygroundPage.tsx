/**
 * PlaygroundPage Component
 *
 * Clean, modern playground interface with improved UI/UX:
 * - Organized header with project controls and view switching
 * - Modular content components for different view modes
 * - Better visual hierarchy and status indicators
 * - Keyboard shortcuts and accessibility improvements
 */

import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Layout, FileText, Play, Bug, Info } from 'lucide-react';

import useEditorStore from '@/stores/editorStore';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { Button } from '@/components/ui/Button';
import PlaygroundHeader from '@/components/layout/PlaygroundHeader';
import ViewModeContent from '@/components/layout/ViewModeContent';
import { cn } from '@/lib/utils';

type ViewMode = 'split' | 'editor' | 'preview';

const PlaygroundPage: React.FC = () => {
  const { projectId } = useParams<{ projectId?: string }>();
  const { currentProject, schema, isLoading, error, editorState, actions } = useEditorStore();

  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [isInitialized, setIsInitialized] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showKeyboardHelp, setShowKeyboardHelp] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);

  // Load project if projectId is provided
  useEffect(() => {
    if (projectId && projectId !== currentProject?.id) {
      console.log('Loading project:', projectId);
      // In a real app, this would load the project from an API
    }
  }, [projectId, currentProject?.id]);

  // Initialize with sample data if no project is loaded
  useEffect(() => {
    if (!isLoading && !currentProject && !isInitialized) {
      setIsInitialized(true);
      actions.createNewProject('Contact Form', 'A sample contact form with various field types');
    }
  }, [isLoading, currentProject, isInitialized, actions]);

  // Disable inspector when switching away from preview mode
  useEffect(() => {
    if (viewMode !== 'preview' && editorState.inspectorMode) {
      actions.toggleInspectorMode();
    }
  }, [viewMode, editorState.inspectorMode, actions]);

  const handleSave = async () => {
    try {
      await actions.saveProject();
    } catch (error) {
      console.error('Failed to save project:', error);
    }
  };

  const handleExport = () => {
    if (schema) {
      const dataStr = JSON.stringify(schema, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${currentProject?.name || 'schema'}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Escape key handling
      if (e.key === 'Escape') {
        if (showKeyboardHelp) {
          setShowKeyboardHelp(false);
          return;
        }
        if (showWelcome) {
          setShowWelcome(false);
          return;
        }
      }

      if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
          case 's':
            e.preventDefault();
            handleSave();
            break;
          case '1':
            e.preventDefault();
            setViewMode('split');
            break;
          case '2':
            e.preventDefault();
            setViewMode('editor');
            break;
          case '3':
            e.preventDefault();
            setViewMode('preview');
            break;

          case '/':
            e.preventDefault();
            setShowKeyboardHelp(!showKeyboardHelp);
            break;
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [showKeyboardHelp, showWelcome]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full bg-white">
        <LoadingSpinner text="Loading playground..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full bg-white">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 bg-red-100 rounded-lg flex items-center justify-center mx-auto mb-4">
            <Bug className="h-8 w-8 text-red-500" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Something went wrong</h3>
          <p className="text-red-600 mb-4 text-sm">{error}</p>
          <div className="flex items-center justify-center space-x-3">
            <Button onClick={() => actions.clearError()} variant="outline" size="sm">
              Dismiss
            </Button>
            <Button onClick={() => window.location.reload()} size="sm">
              Reload Page
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('h-full flex flex-col bg-white', isFullscreen && 'fixed inset-0 z-50')}>
      {/* Top Navigation Bar */}
      <PlaygroundHeader
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        isFullscreen={isFullscreen}
        onToggleFullscreen={() => setIsFullscreen(!isFullscreen)}
        onSave={handleSave}
        onExport={handleExport}
      />

      {/* Main Content Area */}
      <div className="flex-1 min-h-0">
        <ViewModeContent viewMode={viewMode} />
      </div>

      {/* Welcome Screen */}
      {!schema && !isLoading && showWelcome && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/95 backdrop-blur-sm z-40">
          <div className="text-center max-w-lg p-8 relative">
            <button
              onClick={() => setShowWelcome(false)}
              className="absolute top-2 right-2 text-gray-400 hover:text-gray-600 transition-colors"
              aria-label="Close welcome screen"
            >
              ×
            </button>
            <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-purple-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Layout className="h-10 w-10 text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Welcome to Cosmos Playground</h2>
            <p className="text-gray-600 mb-8 leading-relaxed">
              Create beautiful, interactive forms with our visual schema editor. Start with a
              template or build from scratch.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center space-y-3 sm:space-y-0 sm:space-x-4">
              <Button
                onClick={() => {
                  actions.createNewProject('Contact Form', 'A sample contact form with validation');
                  setShowWelcome(false);
                }}
                variant="outline"
                className="flex items-center space-x-2 w-full sm:w-auto"
              >
                <FileText className="h-4 w-4" />
                <span>Sample Form</span>
              </Button>
              <Button
                onClick={() => {
                  actions.createNewProject('New Form', 'Start with a blank form');
                  setShowWelcome(false);
                }}
                className="flex items-center space-x-2 w-full sm:w-auto"
              >
                <Play className="h-4 w-4" />
                <span>Start Building</span>
              </Button>
            </div>
            <div className="mt-8 text-sm text-gray-500">
              <p>💡 Tip: Use Ctrl+1-4 to switch views quickly</p>
            </div>
          </div>
        </div>
      )}

      {/* Keyboard Shortcuts Help Toggle */}
      {currentProject && !error && (
        <div className="fixed bottom-4 right-4 z-30">
          {!showKeyboardHelp ? (
            <Button
              onClick={() => setShowKeyboardHelp(true)}
              variant="outline"
              size="sm"
              className="bg-white/90 backdrop-blur-sm border-gray-200 shadow-lg hover:shadow-xl transition-shadow"
              title="Show keyboard shortcuts"
            >
              <Info className="h-4 w-4" />
            </Button>
          ) : (
            <div className="bg-white/95 backdrop-blur-sm border border-gray-200 rounded-lg shadow-lg max-w-xs">
              <div className="flex items-center justify-between p-3 border-b border-gray-100">
                <div className="flex items-center space-x-2">
                  <Info className="h-4 w-4 text-blue-500" />
                  <span className="font-medium text-gray-900 text-sm">Shortcuts</span>
                </div>
                <button
                  onClick={() => setShowKeyboardHelp(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                  aria-label="Close shortcuts help"
                >
                  ×
                </button>
              </div>
              <div className="p-3">
                <ul className="space-y-1 text-xs font-mono text-gray-600">
                  <li>Ctrl+S - Save project</li>
                  <li>• Ctrl+1 - Split view</li>
                  <li>• Ctrl+2 - Editor only</li>
                  <li>• Ctrl+3 - Preview only</li>
                  <li>• Ctrl+/ - Toggle this help</li>
                  <li>Esc - Close dialogs</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PlaygroundPage;
