/**
 * LivePreview Component
 *
 * Real-time preview of Cosmos forms with responsive design modes,
 * form interaction, and state persistence. Integrates with the
 * CosmosRenderer to show live updates as schemas are edited.
 */

import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  Monitor,
  Tablet,
  Smartphone,
  RotateCcw,
  Play,
  Pause,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { CosmosRenderer } from '@/lib/cosmos/renderer';
import { HoverHighlight, SourceMapProvider } from '@/components/inspector';
import useEditorStore from '@/stores/editorStore';
import { cn } from '@/lib/utils';

type PreviewMode = 'desktop' | 'tablet' | 'mobile';

interface PreviewModeConfig {
  label: string;
  width: string;
  height: string;
  icon: React.ReactNode;
}

const PREVIEW_MODES: Record<PreviewMode, PreviewModeConfig> = {
  desktop: {
    label: 'Desktop',
    width: '100%',
    height: '100%',
    icon: <Monitor className="h-4 w-4" />,
  },
  tablet: {
    label: 'Tablet',
    width: '768px',
    height: '1024px',
    icon: <Tablet className="h-4 w-4" />,
  },
  mobile: {
    label: 'Mobile',
    width: '375px',
    height: '812px',
    icon: <Smartphone className="h-4 w-4" />,
  },
};

interface FormData {
  [key: string]: any;
}

interface LivePreviewProps {
  showInspectorControls?: boolean;
}

const LivePreview: React.FC<LivePreviewProps> = ({ showInspectorControls = false }) => {
  const { schema, editorState, currentProject, actions } = useEditorStore();

  const [formData, setFormData] = useState<FormData>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isInteractive, setIsInteractive] = useState(true);
  const [submissionResult, setSubmissionResult] = useState<any>(null);
  const [currentStage] = useState(0);
  const [isDebugCollapsed, setIsDebugCollapsed] = useState(false);
  const [isErrorsCollapsed, setIsErrorsCollapsed] = useState(false);

  const previewRef = useRef<HTMLDivElement>(null);

  // Handle preview mode changes
  const handlePreviewModeChange = useCallback(
    (mode: PreviewMode) => {
      actions.setPreviewMode(mode);
    },
    [actions],
  );

  // Handle form field changes
  const handleFieldChange = useCallback(
    (fieldName: string, value: any) => {
      setFormData((prev) => ({
        ...prev,
        [fieldName]: value,
      }));

      // Clear field error when value changes
      if (formErrors[fieldName]) {
        setFormErrors((prev) => {
          const newErrors = { ...prev };
          delete newErrors[fieldName];
          return newErrors;
        });
      }

      // Persist form data to localStorage
      if (currentProject?.id) {
        const storageKey = `cosmos-form-data-${currentProject.id}`;
        const updatedData = { ...formData, [fieldName]: value };
        localStorage.setItem(storageKey, JSON.stringify(updatedData));
      }
    },
    [formData, formErrors, currentProject?.id],
  );

  // Handle form submission
  const handleFormSubmit = useCallback(
    (data: FormData) => {
      console.log('Form submitted:', data);

      setSubmissionResult({
        success: true,
        data,
        timestamp: new Date().toISOString(),
      });

      // Clear form after successful submission
      setTimeout(() => {
        setFormData({});
        setSubmissionResult(null);
        if (currentProject?.id) {
          const storageKey = `cosmos-form-data-${currentProject.id}`;
          localStorage.removeItem(storageKey);
        }
      }, 3000);
    },
    [currentProject?.id],
  );

  // Handle form validation errors

  // Reset form data
  const handleResetForm = useCallback(() => {
    setFormData({});
    setFormErrors({});
    setSubmissionResult(null);
    if (currentProject?.id) {
      const storageKey = `cosmos-form-data-${currentProject.id}`;
      localStorage.removeItem(storageKey);
    }
  }, [currentProject?.id]);

  // Load persisted form data
  useEffect(() => {
    if (currentProject?.id) {
      const storageKey = `cosmos-form-data-${currentProject.id}`;
      const savedData = localStorage.getItem(storageKey);
      if (savedData) {
        try {
          const parsedData = JSON.parse(savedData);
          setFormData(parsedData);
        } catch (error) {
          console.error('Error loading form data:', error);
        }
      }
    }
  }, [currentProject?.id]);

  // Handle stage navigation for multi-step forms

  const currentMode = PREVIEW_MODES[editorState.previewMode];

  if (!schema) {
    return (
      <div className="h-full flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center mx-auto mb-4">
            <Monitor className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Preview Available</h3>
          <p className="text-sm text-gray-500 mb-4">Load a schema to see the live preview</p>
          <Button onClick={() => actions.createNewProject('Sample Form', 'Demo form')}>
            Create Sample Form
          </Button>
        </div>
      </div>
    );
  }

  return (
    <SourceMapProvider>
      <div className="h-full flex bg-white">
        {/* Main Preview Area */}
        <div className="flex-1 flex flex-col">
          {/* Preview Header */}
          <div className="flex-shrink-0 border-b border-gray-200 bg-gray-50">
            <div className="px-6 py-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Live Preview</h2>
                  <p className="text-sm text-gray-500">{currentProject?.name || 'Untitled Form'}</p>
                </div>

                <div className="flex items-center space-x-4">
                  {/* Responsive Mode Selector */}
                  <div className="flex items-center space-x-1 bg-white rounded-lg border border-gray-200 p-1">
                    {Object.entries(PREVIEW_MODES).map(([mode, config]) => (
                      <button
                        key={mode}
                        onClick={() => handlePreviewModeChange(mode as PreviewMode)}
                        className={cn(
                          'flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                          editorState.previewMode === mode
                            ? 'bg-blue-100 text-blue-700'
                            : 'text-gray-600 hover:bg-gray-100',
                        )}
                      >
                        {config.icon}
                        <span className="hidden sm:inline">{config.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Preview Controls */}
                  <div className="flex items-center space-x-2">
                    {showInspectorControls && (
                      <Button
                        onClick={actions.toggleInspectorMode}
                        variant={editorState.inspectorMode ? 'default' : 'outline'}
                        size="sm"
                      >
                        {editorState.inspectorMode ? (
                          <>
                            <Eye className="h-4 w-4 mr-2" />
                            Inspector On
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-4 w-4 mr-2" />
                            Inspector Off
                          </>
                        )}
                      </Button>
                    )}

                    <Button
                      onClick={() => setIsInteractive(!isInteractive)}
                      variant="outline"
                      size="sm"
                    >
                      {isInteractive ? (
                        <>
                          <Pause className="h-4 w-4 mr-2" />
                          Pause
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 mr-2" />
                          Resume
                        </>
                      )}
                    </Button>

                    <Button onClick={handleResetForm} variant="outline" size="sm">
                      <RotateCcw className="h-4 w-4 mr-2" />
                      Reset
                    </Button>
                  </div>
                </div>
              </div>

              {/* Multi-stage Progress */}
              {schema.stages && schema.stages.stages && schema.stages.stages.length > 1 && (
                <div className="mt-4">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-medium text-gray-500">Progress:</span>
                    <div className="flex items-center space-x-1">
                      {schema.stages.stages.map((stage, index) => (
                        <React.Fragment key={stage.id}>
                          <div
                            className={cn(
                              'w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition-colors',
                              index <= currentStage
                                ? 'bg-blue-600 text-white'
                                : 'bg-gray-200 text-gray-600',
                            )}
                          >
                            {index + 1}
                          </div>
                          {index < schema.stages!.stages.length - 1 && (
                            <div
                              className={cn(
                                'w-8 h-0.5 transition-colors',
                                index < currentStage ? 'bg-blue-600' : 'bg-gray-200',
                              )}
                            />
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                    <span className="text-xs text-gray-500 ml-2">
                      Step {currentStage + 1} of {schema.stages.stages.length}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Preview Content */}
          <div className="flex-1 overflow-auto bg-gray-50">
            <div className="h-full flex flex-col p-6 space-y-6">
              {/* Main Form Preview Area */}
              <div className="flex items-center justify-center">
                <div
                  ref={previewRef}
                  className="relative"
                  style={{
                    width: currentMode.width,
                    maxWidth: '100%',
                    height: editorState.previewMode === 'desktop' ? 'auto' : currentMode.height,
                    maxHeight: editorState.previewMode === 'desktop' ? 'none' : '100%',
                  }}
                >
                  {/* Device Frame for Mobile/Tablet */}
                  {editorState.previewMode !== 'desktop' && (
                    <div className="absolute inset-0 border border-gray-300 rounded-lg shadow-lg bg-white -z-10" />
                  )}

                  {/* Form Container - Only main form content */}
                  <div
                    className={cn(
                      'relative h-full overflow-auto',
                      editorState.previewMode !== 'desktop' && 'p-4',
                    )}
                  >
                    {/* Submission Success Message */}
                    {submissionResult && (
                      <Card className="mb-6 border-green-200 bg-green-50">
                        <CardContent className="p-4">
                          <div className="flex items-center space-x-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                            <p className="text-sm font-medium text-green-800">
                              Form submitted successfully!
                            </p>
                          </div>
                          <pre className="text-xs text-green-700 mt-2 overflow-auto max-h-32">
                            {JSON.stringify(submissionResult.data, null, 2)}
                          </pre>
                        </CardContent>
                      </Card>
                    )}

                    {/* Cosmos Renderer with Inspector */}
                    <HoverHighlight>
                      <CosmosRenderer
                        schema={schema}
                        onSubmit={handleFormSubmit}
                        onFieldChange={handleFieldChange}
                        initialData={formData}
                        isInspectorMode={editorState.inspectorMode}
                        className="bg-white rounded-lg shadow-sm border border-gray-200 p-5 mb-5"
                      />
                    </HoverHighlight>
                  </div>
                </div>
              </div>

              {/* Debug Panels - Outside device constraints */}
              <div className="flex-shrink-0 space-y-4 max-w-4xl mx-auto w-full">
                {/* Form Data Debug Panel */}
                {Object.keys(formData).length > 0 && (
                  <Card className="mb-5">
                    <CardHeader
                      className="cursor-pointer hover:bg-gray-50 transition-colors"
                      onClick={() => setIsDebugCollapsed(!isDebugCollapsed)}
                    >
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm">Form Data (Debug)</CardTitle>
                        {isDebugCollapsed ? (
                          <ChevronDown className="h-4 w-4 text-gray-500" />
                        ) : (
                          <ChevronUp className="h-4 w-4 text-gray-500" />
                        )}
                      </div>
                    </CardHeader>
                    {!isDebugCollapsed && (
                      <CardContent>
                        <pre className="text-xs text-gray-600 overflow-auto max-h-40">
                          {JSON.stringify(formData, null, 2)}
                        </pre>
                      </CardContent>
                    )}
                  </Card>
                )}

                {/* Validation Errors */}
                {Object.keys(formErrors).length > 0 && (
                  <Card className="border-red-200 bg-red-50">
                    <CardHeader
                      className="cursor-pointer hover:bg-red-100 transition-colors"
                      onClick={() => setIsErrorsCollapsed(!isErrorsCollapsed)}
                    >
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm text-red-800">Validation Errors</CardTitle>
                        {isErrorsCollapsed ? (
                          <ChevronDown className="h-4 w-4 text-red-600" />
                        ) : (
                          <ChevronUp className="h-4 w-4 text-red-600" />
                        )}
                      </div>
                    </CardHeader>
                    {!isErrorsCollapsed && (
                      <CardContent>
                        <div className="space-y-2">
                          {Object.entries(formErrors).map(([field, error]) => (
                            <div key={field} className="text-xs">
                              <span className="font-medium text-red-700">{field}:</span>
                              <span className="text-red-600 ml-2">{error}</span>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    )}
                  </Card>
                )}
              </div>
            </div>
          </div>

          {/* Preview Footer */}
          <div className="flex-shrink-0 border-t border-gray-200 bg-gray-50 px-6 py-3">
            <div className="flex items-center justify-between text-sm text-gray-600">
              <div className="flex items-center space-x-4">
                <span>Fields: {schema.fieldDef.fields.length}</span>
                {schema.stages && schema.stages.stages && (
                  <span>Stages: {schema.stages.stages.length}</span>
                )}
                <span>Mode: {currentMode.label}</span>
                {editorState.inspectorMode && (
                  <span className="text-blue-600">Inspector: Active</span>
                )}
              </div>

              <div className="flex items-center space-x-4">
                {isInteractive ? (
                  <span className="text-green-600">Interactive</span>
                ) : (
                  <span className="text-gray-500">Preview Only</span>
                )}

                {Object.keys(formData).length > 0 && (
                  <span>{Object.keys(formData).length} field(s) filled</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </SourceMapProvider>
  );
};

export default LivePreview;
