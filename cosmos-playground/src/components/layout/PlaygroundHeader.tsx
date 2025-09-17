/**
 * PlaygroundHeader Component
 *
 * Top navigation header for the playground with project controls,
 * view mode switching, and status indicators
 */

import React from 'react';
import {
  Layout,
  FileText,
  Info,
  Code,
  Eye,
  Bug,
  Save,
  Download,
  Upload,
  Maximize2,
  Minimize2,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import useEditorStore from '@/stores/editorStore';
import { cn } from '@/lib/utils';

type ViewMode = 'split' | 'editor' | 'preview';

interface PlaygroundHeaderProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onSave: () => void;
  onExport: () => void;
  onImport?: () => void;
}

export const PlaygroundHeader: React.FC<PlaygroundHeaderProps> = ({
  viewMode,
  onViewModeChange,
  isFullscreen,
  onToggleFullscreen,
  onSave,
  onExport,
  onImport,
}) => {
  const { currentProject, schema, isDirty, validationResult, editorState, actions } =
    useEditorStore();

  const getValidationStatus = () => {
    if (!validationResult) return null;

    if (validationResult.valid) {
      return {
        icon: <CheckCircle className="h-4 w-4 text-green-500" />,
        text: 'Valid',
        variant: 'success' as const,
      };
    }

    return {
      icon: <AlertCircle className="h-4 w-4 text-red-500" />,
      text: `${validationResult.errors.length} error${validationResult.errors.length !== 1 ? 's' : ''}`,
      variant: 'destructive' as const,
    };
  };

  const validationStatus = getValidationStatus();

  return (
    <div className="flex-shrink-0 bg-white border-b border-gray-200 shadow-sm">
      <div className="px-6 py-3">
        <div className="flex items-center justify-between">
          {/* Left: Project Info */}
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-100 to-purple-100 rounded-lg flex items-center justify-center">
                <Layout className="h-4 w-4 text-blue-600" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-gray-900 truncate max-w-48">
                  {currentProject?.name || 'Untitled Project'}
                </h1>
                <p className="text-xs text-gray-500 truncate max-w-48">
                  {currentProject?.description || 'No description'}
                </p>
              </div>
            </div>

            {/* Project Stats */}
            <div className="hidden md:flex items-center space-x-3 text-xs text-gray-500">
              {schema && (
                <>
                  <span className="flex items-center space-x-1">
                    <FileText className="h-3 w-3" />
                    <span>{schema.fieldDef.fields.length} fields</span>
                  </span>
                  {schema.stages && (
                    <span className="flex items-center space-x-1">
                      <Info className="h-3 w-3" />
                      <span>{schema.stages.stages.length} stages</span>
                    </span>
                  )}
                  <span className="flex items-center space-x-1">
                    <div className="h-1 w-1 bg-gray-400 rounded-full" />
                    <span>v{schema.fieldDef.version}</span>
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Center: View Mode Tabs */}
          <div className="flex-1 flex justify-center">
            <Tabs value={viewMode} onValueChange={(value) => onViewModeChange(value as ViewMode)}>
              <TabsList className="grid w-full grid-cols-3 max-w-md">
                <TabsTrigger value="split" className="flex items-center space-x-2">
                  <Layout className="h-4 w-4" />
                  <span className="hidden sm:inline">Split</span>
                </TabsTrigger>
                <TabsTrigger value="editor" className="flex items-center space-x-2">
                  <Code className="h-4 w-4" />
                  <span className="hidden sm:inline">Editor</span>
                </TabsTrigger>
                <TabsTrigger value="preview" className="flex items-center space-x-2">
                  <Eye className="h-4 w-4" />
                  <span className="hidden sm:inline">Preview</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Right: Actions & Status */}
          <div className="flex items-center space-x-3">
            {/* Status Indicators */}
            <div className="flex items-center space-x-2">
              {isDirty && (
                <Badge variant="outline" size="sm" className="text-orange-600 border-orange-300">
                  <div className="w-2 h-2 bg-orange-400 rounded-full mr-1" />
                  Unsaved
                </Badge>
              )}
              {validationStatus && (
                <Badge
                  variant={validationStatus.variant}
                  size="sm"
                  className="flex items-center space-x-1"
                >
                  {validationStatus.icon}
                  <span>{validationStatus.text}</span>
                </Badge>
              )}
              {viewMode === 'preview' && editorState.inspectorMode && (
                <Badge variant="info" size="sm" className="flex items-center space-x-1">
                  <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
                  Inspector
                </Badge>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center space-x-1">
              {/* Import Button */}
              {onImport && (
                <Button
                  onClick={onImport}
                  variant="ghost"
                  size="sm"
                  className="text-gray-600 hover:text-gray-900"
                >
                  <Upload className="h-4 w-4" />
                </Button>
              )}

              {/* Export Button */}
              <Button
                onClick={onExport}
                variant="ghost"
                size="sm"
                className="text-gray-600 hover:text-gray-900"
                title="Export schema"
              >
                <Download className="h-4 w-4" />
              </Button>

              {/* Save Button */}
              <Button
                onClick={onSave}
                variant="ghost"
                size="sm"
                disabled={!isDirty}
                className={cn(
                  'text-gray-600 hover:text-gray-900',
                  isDirty && 'text-blue-600 hover:text-blue-700',
                )}
                title={isDirty ? 'Save changes (Ctrl+S)' : 'No changes to save'}
              >
                <Save className="h-4 w-4" />
              </Button>

              {/* Inspector Toggle - Only in Preview Mode */}
              {viewMode === 'preview' && (
                <Button
                  onClick={() => actions.toggleInspectorMode()}
                  variant={editorState.inspectorMode ? 'default' : 'ghost'}
                  size="sm"
                  className={cn(
                    'text-gray-600 hover:text-gray-900',
                    editorState.inspectorMode && 'bg-blue-600 text-white hover:bg-blue-700',
                  )}
                  title={editorState.inspectorMode ? 'Hide inspector' : 'Show inspector'}
                >
                  <Bug className="h-4 w-4" />
                </Button>
              )}

              {/* Settings/Fullscreen Toggle */}
              <Button
                onClick={onToggleFullscreen}
                variant="ghost"
                size="sm"
                className="text-gray-600 hover:text-gray-900"
                title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlaygroundHeader;
