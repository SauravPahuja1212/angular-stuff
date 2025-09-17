/**
 * ViewModeContent Component
 *
 * Renders different view modes for the playground with clean transitions
 * and optimized layouts for each mode
 */

import React from 'react';
import { Monitor, Tablet, Smartphone, Bug, Code, Eye } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from '@/components/ui/ResizablePanels';
import SchemaEditor from '@/components/editor/SchemaEditor';
import LivePreview from '@/components/preview/LivePreview';
import { InspectorPanel } from '@/components/inspector';
import useEditorStore from '@/stores/editorStore';
import { cn } from '@/lib/utils';

type ViewMode = 'split' | 'editor' | 'preview';

interface ViewModeContentProps {
  viewMode: ViewMode;
}

export const ViewModeContent: React.FC<ViewModeContentProps> = ({ viewMode }) => {
  const { editorState, actions } = useEditorStore();

  const renderPanelHeader = (title: string, icon: React.ReactNode, children?: React.ReactNode) => (
    <div className="flex-shrink-0 bg-gray-50 border-b border-gray-200 px-4 py-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-900 flex items-center space-x-2">
          {icon}
          <span>{title}</span>
        </h3>
        {children && <div className="flex items-center space-x-2">{children}</div>}
      </div>
    </div>
  );

  const renderPreviewControls = () => (
    <div className="flex items-center space-x-1 bg-white rounded-md border border-gray-200 p-1">
      <button
        onClick={() => actions.setPreviewMode('desktop')}
        className={cn(
          'p-1 rounded text-xs transition-colors',
          editorState.previewMode === 'desktop'
            ? 'bg-blue-100 text-blue-700'
            : 'text-gray-600 hover:bg-gray-100',
        )}
        title="Desktop view"
      >
        <Monitor className="h-3 w-3" />
      </button>
      <button
        onClick={() => actions.setPreviewMode('tablet')}
        className={cn(
          'p-1 rounded text-xs transition-colors',
          editorState.previewMode === 'tablet'
            ? 'bg-blue-100 text-blue-700'
            : 'text-gray-600 hover:bg-gray-100',
        )}
        title="Tablet view"
      >
        <Tablet className="h-3 w-3" />
      </button>
      <button
        onClick={() => actions.setPreviewMode('mobile')}
        className={cn(
          'p-1 rounded text-xs transition-colors',
          editorState.previewMode === 'mobile'
            ? 'bg-blue-100 text-blue-700'
            : 'text-gray-600 hover:bg-gray-100',
        )}
        title="Mobile view"
      >
        <Smartphone className="h-3 w-3" />
      </button>
    </div>
  );

  switch (viewMode) {
    case 'split':
      return (
        <ResizablePanelGroup direction="horizontal" className="h-full" id="playground-split-layout">
          {/* Editor Panel */}
          <ResizablePanel defaultSize={50} minSize={30} collapsible>
            <div className="h-full flex flex-col">
              {renderPanelHeader(
                'Schema Editor',
                <Code className="h-4 w-4" />,
                <Button
                  onClick={() => actions.validateSchema()}
                  variant="ghost"
                  size="sm"
                  className="text-xs"
                >
                  Validate
                </Button>,
              )}
              <div className="flex-1 min-h-0 overflow-auto">
                <SchemaEditor />
              </div>
            </div>
          </ResizablePanel>

          <ResizableHandle withHandle className="bg-gray-200 hover:bg-gray-300 transition-colors" />

          {/* Preview Panel - No inspector controls in split mode */}
          <ResizablePanel defaultSize={50} minSize={30} collapsible>
            <div className="h-full flex flex-col">
              {renderPanelHeader(
                'Live Preview',
                <Eye className="h-4 w-4" />,
                renderPreviewControls(),
              )}
              <div className="flex-1 min-h-0 overflow-auto">
                <LivePreview showInspectorControls={false} />
              </div>
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      );

    case 'editor':
      return (
        <div className="h-full flex flex-col">
          {renderPanelHeader(
            'Schema Editor',
            <Code className="h-4 w-4" />,
            <div className="flex items-center space-x-2">
              <Button
                onClick={() => actions.validateSchema()}
                variant="outline"
                size="sm"
                className="text-xs"
              >
                Validate Schema
              </Button>
              <div className="h-4 w-px bg-gray-300" />
              <span className="text-xs text-gray-500">Active File: {editorState.activeFile}</span>
            </div>,
          )}
          <div className="flex-1 min-h-0 overflow-auto">
            <SchemaEditor />
          </div>
        </div>
      );

    case 'preview':
      return (
        <div className={cn('h-full', editorState.inspectorMode ? 'flex' : 'block')}>
          {/* Main Preview Area */}
          <div className={cn('flex flex-col', editorState.inspectorMode ? 'flex-1' : 'h-full')}>
            {renderPanelHeader(
              'Live Preview',
              <Eye className="h-4 w-4" />,
              <div className="flex items-center space-x-2">
                {renderPreviewControls()}
                {editorState.inspectorMode && (
                  <>
                    <div className="h-4 w-px bg-gray-300" />
                    <span className="text-xs text-green-600 font-medium">Inspector Active</span>
                  </>
                )}
              </div>,
            )}
            <div className="flex-1 min-h-0 overflow-auto">
              <LivePreview showInspectorControls={true} />
            </div>
          </div>

          {/* Inspector Sidebar - Only visible when inspector mode is active */}
          {editorState.inspectorMode && (
            <div className="w-96 border-l border-gray-200 bg-gray-50 flex flex-col shadow-lg">
              <div className="flex-shrink-0 bg-gray-50 border-b border-gray-200 px-4 py-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium text-gray-900 flex items-center space-x-2">
                    <Bug className="h-4 w-4 text-blue-500" />
                    <span>Inspector Panel</span>
                  </h3>
                  <div className="flex items-center space-x-1">
                    <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
                    <span className="text-xs text-gray-500">Active</span>
                  </div>
                </div>
              </div>
              <div className="flex-1 min-h-0 overflow-auto p-4">
                <InspectorPanel />
              </div>
            </div>
          )}
        </div>
      );

    default:
      return (
        <div className="h-full flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center mx-auto mb-4">
              <Eye className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Invalid View Mode</h3>
            <p className="text-gray-500">Please select a valid view mode.</p>
          </div>
        </div>
      );
  }
};

export default ViewModeContent;
