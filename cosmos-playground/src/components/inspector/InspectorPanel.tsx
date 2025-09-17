import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Panel, PanelContent, PanelHeader } from '../ui/Panel';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Separator } from '../ui/Separator';
import { ScrollArea } from '../ui/ScrollArea';
import useEditorStore from '../../stores/editorStore';
import { SourceMap } from '../../types/cosmos';
import { cn } from '@/lib/utils';
import {
  Eye,
  EyeOff,
  MousePointer2,
  Code,
  FileText,
  Layers,
  Hash,
  ChevronRight,
  Copy,
  ExternalLink,
  Check,
  CheckCircle,
} from 'lucide-react';

interface InspectorPanelProps {
  className?: string;
}

export const InspectorPanel: React.FC<InspectorPanelProps> = ({ className }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isJumping, setIsJumping] = useState(false);
  const [jumpSuccess, setJumpSuccess] = useState(false);
  const [visualEditSuccess, setVisualEditSuccess] = useState(false);
  const [jsonEditSuccess, setJsonEditSuccess] = useState(false);
  const {
    editorState,
    sourceMap,
    hoveredComponent,
    selectedComponent,
    schema,
    actions: { toggleInspectorMode, jumpToSource, setActiveFile, setActiveTab, setSelectedField },
  } = useEditorStore();

  const isInspectorActive = editorState.inspectorMode;
  const currentSourceMap = selectedComponent ? sourceMap.get(selectedComponent) : null;
  const hoveredSourceMap = hoveredComponent ? sourceMap.get(hoveredComponent) : null;

  // Check if we're in the full playground context
  const isInFullPlayground = location.pathname === '/';

  const handleJumpToSource = (componentId: string) => {
    const sourceMapEntry = useEditorStore.getState().sourceMap.get(componentId);

    if (sourceMapEntry) {
      setIsJumping(true);
      setJumpSuccess(false);

      const executeJump = () => {
        jumpToSource(componentId);
        setJumpSuccess(true);
        toast.success('Jumped to source location!', {
          id: 'jump-to-source',
          duration: 1500,
        });
        setIsJumping(false);
        setTimeout(() => setJumpSuccess(false), 1500);
      };

      if (!isInFullPlayground) {
        toast.loading('Opening full playground editor...', {
          id: 'jump-to-source',
          duration: 2000,
        });
        navigate('/');
        setTimeout(executeJump, 200);
      } else {
        executeJump();
      }
    } else {
      console.warn('No source map found for component:', componentId);
    }
  };

  const handleVisualEdit = (sourceMap: SourceMap) => {
    setVisualEditSuccess(false);

    const executeEdit = () => {
      setActiveFile(sourceMap.file);
      setActiveTab('visual');
      if (sourceMap.fieldId) {
        setSelectedField(sourceMap.fieldId);
      }
      setVisualEditSuccess(true);
      toast.success('Visual editor opened!', {
        id: 'visual-edit',
        duration: 1500,
      });
      setTimeout(() => setVisualEditSuccess(false), 1500);
    };

    if (!isInFullPlayground) {
      toast.loading('Opening visual editor...', {
        id: 'visual-edit',
        duration: 2000,
      });
      navigate('/playground');
      setTimeout(executeEdit, 200);
    } else {
      executeEdit();
    }
  };

  const handleJsonEdit = (sourceMap: SourceMap) => {
    setJsonEditSuccess(false);

    const executeEdit = () => {
      setActiveFile(sourceMap.file);
      setActiveTab('json');
      setJsonEditSuccess(true);
      toast.success('JSON editor opened!', {
        id: 'json-edit',
        duration: 1500,
      });
      setTimeout(() => setJsonEditSuccess(false), 1500);
    };

    if (!isInFullPlayground) {
      toast.loading('Opening JSON editor...', {
        id: 'json-edit',
        duration: 2000,
      });
      navigate('/playground');
      setTimeout(executeEdit, 200);
    } else {
      executeEdit();
    }
  };

  const handleCopyPath = async (path: string, label: string = 'Path') => {
    try {
      await navigator.clipboard.writeText(path);
      toast.success(
        <div className="flex items-center space-x-2">
          <CheckCircle className="w-4 h-4 text-green-500" />
          <span>{label} copied to clipboard!</span>
        </div>,
        {
          duration: 2000,
          position: 'bottom-right',
        },
      );
    } catch (error) {
      toast.error('Failed to copy to clipboard', {
        duration: 3000,
        position: 'bottom-right',
      });
    }
  };

  const getFieldFromPath = (sourcePath: SourceMap) => {
    if (!schema?.fieldDef) return null;

    const pathParts = sourcePath.schemaPath.split('.');
    if (pathParts[0] === 'fields' && pathParts[1]) {
      const fieldIndex = parseInt(pathParts[1]);
      return schema.fieldDef.fields[fieldIndex];
    }
    return null;
  };

  const formatPath = (path: string) => {
    return path.split('.').map((part, index, array) => (
      <React.Fragment key={index}>
        <span className={`${isNaN(Number(part)) ? 'text-blue-600' : 'text-purple-600'}`}>
          {part}
        </span>
        {index < array.length - 1 && (
          <ChevronRight className="inline-block w-3 h-3 mx-1 text-gray-400" />
        )}
      </React.Fragment>
    ));
  };

  const renderBreadcrumb = (sourceMap: SourceMap) => {
    const field = getFieldFromPath(sourceMap);
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-sm">
          <FileText className="w-4 h-4 text-gray-500" />
          <span className="font-medium">{sourceMap.file}</span>
          <Badge variant="outline" size="sm">
            {sourceMap.file === 'field-def'
              ? 'Fields'
              : sourceMap.file === 'stages'
                ? 'Stages'
                : sourceMap.file === 'layout'
                  ? 'Layout'
                  : 'Registry'}
          </Badge>
        </div>

        <div className="flex items-center gap-1 text-xs text-gray-600 bg-gray-50 p-2 rounded font-mono">
          <Hash className="w-3 h-3" />
          <span className="flex-1 truncate" title={sourceMap.schemaPath}>
            {formatPath(sourceMap.schemaPath)}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto h-6 w-6 p-0 hover:bg-gray-200 hover:scale-110 transition-all duration-150"
            onClick={() => handleCopyPath(sourceMap.schemaPath, 'Schema path')}
            title="Copy schema path to clipboard"
          >
            <Copy className="w-3 h-3" />
          </Button>
        </div>

        {field && (
          <div className="bg-blue-50 p-3 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium text-blue-900">{field.label || field.name}</h4>
              <Badge variant="secondary" size="sm">
                {field.type}
              </Badge>
            </div>
            <div className="text-xs text-blue-700 space-y-1">
              <div>
                <strong>ID:</strong> {field.id}
              </div>
              <div>
                <strong>Name:</strong> {field.name}
              </div>
              {field.description && (
                <div>
                  <strong>Description:</strong> {field.description}
                </div>
              )}
              <div className="pt-1 border-t border-blue-200">
                <div className="flex items-center justify-between">
                  <strong>Schema Path:</strong>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-4 w-4 p-0 hover:bg-blue-200 hover:scale-110 transition-all duration-150"
                    onClick={() => handleCopyPath(sourceMap.schemaPath, 'Field path')}
                    title="Copy field path to clipboard"
                  >
                    <Copy className="w-2.5 h-2.5" />
                  </Button>
                </div>
                <code
                  className="bg-blue-100 px-1 rounded text-xs block truncate"
                  title={sourceMap.schemaPath}
                >
                  {sourceMap.schemaPath}
                </code>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <Panel className={className}>
      <PanelHeader>
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <MousePointer2 className="w-4 h-4" />
            <span className="font-semibold">Inspector</span>
          </div>
          <Button
            variant={isInspectorActive ? 'default' : 'outline'}
            size="sm"
            onClick={toggleInspectorMode}
            className={isInspectorActive ? 'bg-blue-600' : ''}
          >
            {isInspectorActive ? (
              <>
                <Eye className="w-4 h-4 mr-1" />
                Active
              </>
            ) : (
              <>
                <EyeOff className="w-4 h-4 mr-1" />
                Inactive
              </>
            )}
          </Button>
        </div>
      </PanelHeader>

      <PanelContent>
        <ScrollArea className="h-full">
          <div className="space-y-4 p-4">
            {/* Inspector Mode Status */}
            <div
              className={`p-3 rounded-lg border-2 border-dashed ${
                isInspectorActive
                  ? 'border-blue-200 bg-blue-50 text-blue-800'
                  : 'border-gray-200 bg-gray-50 text-gray-600'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Layers className="w-4 h-4" />
                <span className="font-medium">
                  {isInspectorActive ? 'Click to Inspect' : 'Inspector Disabled'}
                </span>
              </div>
              <p className="text-xs">
                {isInspectorActive
                  ? 'Click any field in the preview to see its schema definition'
                  : 'Enable inspector mode to explore component sources'}
              </p>
            </div>

            {/* Context Indicator */}
            <div
              className={`p-3 rounded-lg border ${
                isInFullPlayground
                  ? 'border-green-200 bg-green-50 text-green-800'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                {isInFullPlayground ? (
                  <Code className="w-4 h-4 text-green-600" />
                ) : (
                  <Eye className="w-4 h-4 text-amber-600" />
                )}
                <span className="font-medium">
                  {isInFullPlayground ? 'Full Playground' : 'Demo Mode'}
                </span>
              </div>
              <p className="text-xs">
                {isInFullPlayground
                  ? 'Full editor controls available. Edit buttons will work directly.'
                  : 'Navigation buttons will take you to the full playground editor.'}
              </p>
            </div>

            {/* Debug Information */}
            <div className="bg-gray-100 border border-gray-300 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-2">
                <Code className="w-4 h-4 text-gray-600" />
                <span className="text-sm font-medium text-gray-800">Debug Info</span>
              </div>
              <div className="space-y-1 text-xs text-gray-600 font-mono">
                <div>
                  <strong>Current Route:</strong> {location.pathname}
                </div>
                <div>
                  <strong>Is Full Playground:</strong> {isInFullPlayground ? 'Yes' : 'No'}
                </div>
                <div>
                  <strong>Selected Component:</strong> {selectedComponent || 'None'}
                </div>
                <div>
                  <strong>Hovered Component:</strong> {hoveredComponent || 'None'}
                </div>
              </div>
            </div>

            {/* Store State Monitor */}
            <div className="bg-blue-100 border border-blue-300 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-2">
                <Eye className="w-4 h-4 text-blue-600" />
                <span className="text-sm font-medium text-blue-800">Live Store State</span>
              </div>
              <div className="space-y-1 text-xs text-blue-700 font-mono">
                <div>
                  <strong>activeFile:</strong> {editorState.activeFile}
                </div>
                <div>
                  <strong>activeTab:</strong> {editorState.activeTab}
                </div>
                <div>
                  <strong>selectedField:</strong> {editorState.selectedField || 'none'}
                </div>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1">
                <Button
                  onClick={() => setActiveFile('field-def')}
                  size="sm"
                  variant="outline"
                  className="text-xs"
                >
                  Set Field File
                </Button>
                <Button
                  onClick={() => setActiveTab('visual')}
                  size="sm"
                  variant="outline"
                  className="text-xs"
                >
                  Set Visual Tab
                </Button>
                <Button
                  onClick={() => setActiveTab('json')}
                  size="sm"
                  variant="outline"
                  className="text-xs"
                >
                  Set JSON Tab
                </Button>
                <Button
                  onClick={() => setSelectedField('test-field')}
                  size="sm"
                  variant="outline"
                  className="text-xs"
                >
                  Set Field
                </Button>
              </div>
            </div>

            {/* Quick Navigation */}
            {!isInFullPlayground && (
              <div className="flex gap-2">
                <Button
                  onClick={() => {
                    toast.loading('Loading full playground editor...', { duration: 1500 });
                    navigate('/playground');
                  }}
                  size="sm"
                  className="flex-1"
                  variant="outline"
                >
                  <Code className="w-4 h-4 mr-2" />
                  Open Full Editor
                </Button>
              </div>
            )}

            {isInFullPlayground && (
              <div className="flex gap-2">
                <Button
                  onClick={() => {
                    toast('Returning to demo mode...', { duration: 1000 });
                    navigate('/inspector-demo');
                  }}
                  size="sm"
                  className="flex-1"
                  variant="outline"
                >
                  <Eye className="w-4 h-4 mr-2" />
                  Back to Demo
                </Button>
              </div>
            )}

            {/* Current Editor Context */}
            {isInspectorActive && (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-2">
                  <FileText className="w-4 h-4 text-gray-600" />
                  <span className="text-sm font-medium text-gray-800">Current Editor Context</span>
                </div>
                <div className="space-y-1 text-xs text-gray-600">
                  <div className="flex items-center justify-between">
                    <span>Active File:</span>
                    <Badge variant="outline" size="sm">
                      {editorState.activeFile === 'field-def'
                        ? 'Fields'
                        : editorState.activeFile === 'stages'
                          ? 'Stages'
                          : editorState.activeFile === 'layout'
                            ? 'Layout'
                            : 'Registry'}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Editor Mode:</span>
                    <Badge
                      variant={editorState.activeTab === 'visual' ? 'default' : 'secondary'}
                      size="sm"
                    >
                      {editorState.activeTab === 'visual' ? 'Visual' : 'JSON'}
                    </Badge>
                  </div>
                  {editorState.selectedField && (
                    <div className="flex items-center justify-between">
                      <span>Selected Field:</span>
                      <code className="bg-gray-100 px-1 rounded text-xs">
                        {editorState.selectedField}
                      </code>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Currently Hovered Component */}
            {isInspectorActive && hoveredComponent && hoveredSourceMap && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse" />
                  <span className="text-sm font-medium text-yellow-800">Hovering</span>
                </div>
                <div className="text-xs text-yellow-700">
                  Component: <code className="bg-yellow-100 px-1 rounded">{hoveredComponent}</code>
                </div>
                {renderBreadcrumb(hoveredSourceMap)}
              </div>
            )}

            {/* Selected Component */}
            {selectedComponent && currentSourceMap ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Code className="w-4 h-4 text-green-600" />
                    <span className="font-medium text-green-800">Selected Component</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                    <span className="text-xs text-green-600">Active</span>
                  </div>
                </div>

                {renderBreadcrumb(currentSourceMap)}

                <Separator />

                {/* Contextual Help */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-2">
                  <div className="text-xs text-blue-700">
                    {currentSourceMap.file === 'field-def' && (
                      <>
                        <div className="font-medium mb-1">Field Component:</div>
                        <p className="mb-2">
                          You've selected a form field. You can modify its properties, validation
                          rules, and appearance.
                        </p>
                        <ul className="space-y-0.5">
                          <li>
                            • <strong>Visual Edit:</strong> Use form builder interface
                          </li>
                          <li>
                            • <strong>JSON Edit:</strong> Edit field definition directly
                          </li>
                        </ul>
                      </>
                    )}
                    {currentSourceMap.file === 'stages' && (
                      <>
                        <div className="font-medium mb-1">Multi-Stage Component:</div>
                        <p className="mb-2">
                          This component is part of a multi-step form configuration.
                        </p>
                        <ul className="space-y-0.5">
                          <li>
                            • <strong>JSON Edit:</strong> Modify stage settings and flow
                          </li>
                          <li>• Visual editing not available for stages</li>
                        </ul>
                      </>
                    )}
                    {currentSourceMap.file === 'layout' && (
                      <>
                        <div className="font-medium mb-1">Layout Component:</div>
                        <p className="mb-2">
                          This controls the visual layout and styling of your form.
                        </p>
                        <ul className="space-y-0.5">
                          <li>
                            • <strong>JSON Edit:</strong> Modify layout configuration
                          </li>
                          <li>• Includes spacing, columns, and responsive settings</li>
                        </ul>
                      </>
                    )}
                    {currentSourceMap.file === 'registry' && (
                      <>
                        <div className="font-medium mb-1">Registry Component:</div>
                        <p className="mb-2">
                          This defines reusable components and validation rules.
                        </p>
                        <ul className="space-y-0.5">
                          <li>
                            • <strong>JSON Edit:</strong> Modify component registry
                          </li>
                          <li>• Includes custom components and validators</li>
                        </ul>
                      </>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="space-y-2">
                  <Button
                    onClick={() => handleJumpToSource(selectedComponent)}
                    className={cn(
                      'w-full transition-all duration-200',
                      jumpSuccess && 'border-green-500 bg-green-50 text-green-700 shadow-sm',
                      isJumping && 'opacity-75',
                    )}
                    size="sm"
                    disabled={isJumping}
                    variant={jumpSuccess ? 'default' : 'default'}
                    title={`${!isInFullPlayground ? 'Navigate to playground and ' : ''}open the schema editor for this ${currentSourceMap?.fieldId ? 'field' : 'component'}`}
                  >
                    {jumpSuccess ? (
                      <>
                        <Check className="w-4 h-4 mr-2 text-green-500" />
                        Jumped to Source
                      </>
                    ) : isJumping ? (
                      <>
                        <div className="w-4 h-4 mr-2 border-2 border-current border-t-transparent rounded-full animate-spin opacity-75" />
                        <span className="animate-pulse">Jumping...</span>
                      </>
                    ) : (
                      <>
                        <ExternalLink className="w-4 h-4 mr-2" />
                        Jump to Source
                      </>
                    )}
                  </Button>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleVisualEdit(currentSourceMap)}
                      disabled={currentSourceMap.file !== 'field-def'}
                      title={
                        currentSourceMap.file !== 'field-def'
                          ? 'Visual editing is only available for field definitions. Use JSON Edit for other schema sections.'
                          : `${!isInFullPlayground ? 'Navigate to playground and ' : ''}open the visual form builder to edit this field's properties`
                      }
                      className={cn(
                        'transition-all duration-200',
                        visualEditSuccess &&
                          'border-green-500 bg-green-50 text-green-700 shadow-sm scale-105',
                        currentSourceMap.file !== 'field-def' && 'opacity-60 cursor-not-allowed',
                      )}
                    >
                      {visualEditSuccess ? (
                        <Check className="w-4 h-4 mr-1 text-green-600" />
                      ) : (
                        <Eye className="w-4 h-4 mr-1" />
                      )}
                      {visualEditSuccess ? 'Opened' : 'Visual Edit'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleJsonEdit(currentSourceMap)}
                      title={`${!isInFullPlayground ? 'Navigate to playground and ' : ''}open the JSON editor to directly modify the ${currentSourceMap.file} schema definition`}
                      className={cn(
                        'transition-all duration-200 hover:shadow-sm',
                        jsonEditSuccess &&
                          'border-green-500 bg-green-50 text-green-700 shadow-sm scale-105',
                      )}
                    >
                      {jsonEditSuccess ? (
                        <Check className="w-4 h-4 mr-1 text-green-600" />
                      ) : (
                        <Code className="w-4 h-4 mr-1" />
                      )}
                      {jsonEditSuccess ? 'Opened' : 'JSON Edit'}
                    </Button>
                  </div>
                </div>
              </div>
            ) : isInspectorActive ? (
              <div className="text-center text-gray-500 py-8">
                <MousePointer2 className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                <p className="text-sm">Click a field in the preview to inspect its schema</p>
              </div>
            ) : (
              <div className="text-center text-gray-500 py-8">
                <EyeOff className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                <p className="text-sm">Enable inspector mode to get started</p>
              </div>
            )}

            {/* Source Map Statistics */}
            {isInspectorActive && (
              <>
                <Separator />
                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <Layers className="w-4 h-4 text-gray-600" />
                    <span className="text-sm font-medium text-gray-800">Source Map</span>
                  </div>
                  <div className="text-xs text-gray-600">
                    <div>
                      Components mapped: <strong>{sourceMap.size}</strong>
                    </div>
                    <div>
                      Files:{' '}
                      <strong>
                        {
                          Array.from(sourceMap.values()).reduce(
                            (acc: Set<string>, sm) => acc.add(sm.file),
                            new Set<string>(),
                          ).size
                        }
                      </strong>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </ScrollArea>
      </PanelContent>
    </Panel>
  );
};

export default InspectorPanel;
