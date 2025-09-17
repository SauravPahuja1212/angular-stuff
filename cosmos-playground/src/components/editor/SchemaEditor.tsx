/**
 * SchemaEditor Component
 *
 * Main schema editor that provides tabbed interface for switching between
 * visual form-based editing and raw JSON editing with Monaco Editor.
 * Includes validation, error highlighting, and live preview integration.
 */

import React, { useState, useCallback, useEffect } from 'react';
import { AlertTriangle, CheckCircle, XCircle, FileText, Eye } from 'lucide-react';

import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { ScrollArea } from '@/components/ui/ScrollArea';
import MonacoEditor from './MonacoEditor';
import VisualEditor from './VisualEditor';
import useEditorStore from '@/stores/editorStore';

const SchemaEditor: React.FC = () => {
  const { schema, editorState, validationResult, isValidating, isDirty, actions } =
    useEditorStore();

  const [jsonValue, setJsonValue] = useState('');
  const [validationErrors, setValidationErrors] = useState<any[]>([]);
  const [isJsonValid, setIsJsonValid] = useState(true);

  // Update JSON value when schema changes (from visual editor)
  useEffect(() => {
    if (schema && editorState.activeTab === 'json') {
      const jsonString = JSON.stringify(getActiveSchemaSection(), null, 2);
      if (jsonString !== jsonValue) {
        setJsonValue(jsonString);
      }
    }
  }, [schema, editorState.activeFile, editorState.activeTab]);

  // Get the active schema section based on active file
  const getActiveSchemaSection = useCallback(() => {
    if (!schema) return {};

    switch (editorState.activeFile) {
      case 'field-def':
        return schema.fieldDef;
      case 'stages':
        return schema.stages || {};
      case 'layout':
        return schema.layout;
      case 'registry':
        return schema.registry;
      default:
        return schema.fieldDef;
    }
  }, [schema, editorState.activeFile]);

  // Handle JSON editor changes
  const handleJsonChange = useCallback(
    (value: string | undefined) => {
      if (value !== undefined) {
        setJsonValue(value);

        try {
          const parsed = JSON.parse(value);
          setIsJsonValid(true);

          // Update the appropriate schema section
          switch (editorState.activeFile) {
            case 'field-def':
              actions.updateFieldDef(parsed);
              break;
            case 'stages':
              actions.updateStages(parsed);
              break;
            case 'layout':
              actions.updateLayout(parsed);
              break;
            case 'registry':
              actions.updateRegistry(parsed);
              break;
          }
        } catch (error) {
          setIsJsonValid(false);
        }
      }
    },
    [editorState.activeFile, actions],
  );

  // Handle validation errors from Monaco
  const handleValidationChange = useCallback((errors: any[]) => {
    setValidationErrors(errors);
  }, []);

  // Format JSON
  const handleFormatJson = useCallback(() => {
    try {
      const parsed = JSON.parse(jsonValue);
      const formatted = JSON.stringify(parsed, null, 2);
      setJsonValue(formatted);
    } catch (error) {
      console.error('Cannot format invalid JSON');
    }
  }, [jsonValue]);

  // Validate schema
  const handleValidate = useCallback(async () => {
    await actions.validateSchema();
  }, [actions]);

  // File tab navigation
  const fileLabels = {
    'field-def': 'Fields',
    stages: 'Stages',
    layout: 'Layout',
    registry: 'Registry',
  };

  if (!schema) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <p className="text-gray-500 mb-4">No schema loaded</p>
          <Button onClick={() => actions.createNewProject('New Form', 'Getting started')}>
            Create New Schema
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white">
      {/* File Navigation */}
      <div className="flex-shrink-0 border-b border-gray-200 bg-gray-50">
        <div className="px-6 py-3">
          <div className="flex items-center justify-between">
            <Tabs
              value={editorState.activeFile}
              onValueChange={(value) => actions.setActiveFile(value as any)}
            >
              <TabsList>
                {Object.entries(fileLabels).map(([key, label]) => (
                  <TabsTrigger key={key} value={key}>
                    <FileText className="h-4 w-4 mr-2" />
                    {label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>

            <div className="flex items-center space-x-2">
              {/* Validation Status */}
              {validationResult && (
                <div className="flex items-center space-x-1">
                  {validationResult.valid ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-500" />
                  )}
                  <span className="text-xs text-gray-600">
                    {validationResult.errors.length} errors
                  </span>
                </div>
              )}

              {/* Dirty State Indicator */}
              {isDirty && (
                <div className="flex items-center space-x-1">
                  <div className="h-2 w-2 bg-orange-400 rounded-full" />
                  <span className="text-xs text-gray-600">Unsaved</span>
                </div>
              )}

              {/* Actions */}
              <Button onClick={handleValidate} size="sm" variant="outline" loading={isValidating}>
                Validate
              </Button>

              <Button onClick={() => actions.saveProject()} size="sm" disabled={!isDirty}>
                Save
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Editor Content */}
      <div className="flex-1 flex flex-col min-h-0">
        <Tabs
          value={editorState.activeTab}
          onValueChange={(value) => actions.setActiveTab(value as any)}
          className="flex-1 flex flex-col"
        >
          {/* Tab Navigation */}
          <div className="flex-shrink-0 border-b border-gray-200 px-6 pt-4">
            <TabsList>
              <TabsTrigger value="visual">
                <Eye className="h-4 w-4 mr-2" />
                Visual Editor
              </TabsTrigger>
              <TabsTrigger value="json">
                <FileText className="h-4 w-4 mr-2" />
                JSON Editor
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Tab Content */}
          <div className="flex-1 min-h-0">
            <TabsContent value="visual" className="h-full m-0 p-0">
              {(() => {
                switch (editorState.activeFile) {
                  case 'field-def':
                    return (
                      <ScrollArea className="h-full">
                        <VisualEditor />
                      </ScrollArea>
                    );
                  case 'stages':
                    return (
                      <ScrollArea className="h-full">
                        <></>
                      </ScrollArea>
                    );
                  case 'layout':
                    return (
                      <ScrollArea className="h-full">
                        <></>
                      </ScrollArea>
                    );
                  case 'registry':
                    return (
                      <ScrollArea className="h-full">
                        <></>
                      </ScrollArea>
                    );
                  default:
                    return (
                      <div className="flex items-center justify-center h-full">
                        <div className="text-center">
                          <p className="text-gray-500 mb-2">
                            Visual editor for {fileLabels[editorState.activeFile]} coming soon
                          </p>
                          <p className="text-sm text-gray-400">Use the JSON editor for now</p>
                        </div>
                      </div>
                    );
                }
              })()}
            </TabsContent>

            <TabsContent value="json" className="h-full m-0 p-0">
              <div className="h-full flex">
                <div className="flex-1">
                  <MonacoEditor
                    value={jsonValue}
                    onChange={handleJsonChange}
                    onValidationChange={handleValidationChange}
                    language="json"
                    theme="vs"
                    path={`${editorState.activeFile}.json`}
                    className="h-full"
                  />
                </div>

                {/* JSON Editor Sidebar */}
                <div className="w-80 border-l border-gray-200 bg-gray-50 flex flex-col">
                  {/* Actions */}
                  <div className="p-4 border-b border-gray-200">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-medium">JSON Tools</h3>
                      <div className="flex items-center space-x-1">
                        {isJsonValid ? (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-500" />
                        )}
                        <span className="text-xs text-gray-600">
                          {isJsonValid ? 'Valid JSON' : 'Invalid JSON'}
                        </span>
                      </div>
                    </div>

                    <Button
                      onClick={handleFormatJson}
                      size="sm"
                      variant="outline"
                      className="w-full"
                      disabled={!isJsonValid}
                    >
                      Format JSON
                    </Button>
                  </div>

                  {/* Validation Errors */}
                  <div className="flex-1 overflow-auto">
                    <div className="p-4">
                      <h4 className="text-sm font-medium mb-3">Validation Issues</h4>

                      {validationErrors.length === 0 && isJsonValid && (
                        <p className="text-sm text-green-600">No issues found</p>
                      )}

                      {!isJsonValid && (
                        <Card className="mb-3">
                          <CardContent className="p-3">
                            <div className="flex items-start space-x-2">
                              <XCircle className="h-4 w-4 text-red-500 mt-0.5" />
                              <div>
                                <p className="text-sm font-medium text-red-700">
                                  JSON Syntax Error
                                </p>
                                <p className="text-xs text-red-600 mt-1">
                                  Fix the JSON syntax before continuing
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      {validationErrors.map((error, index) => (
                        <Card key={index} className="mb-3">
                          <CardContent className="p-3">
                            <div className="flex items-start space-x-2">
                              {error.severity === 'error' && (
                                <XCircle className="h-4 w-4 text-red-500 mt-0.5" />
                              )}
                              {error.severity === 'warning' && (
                                <AlertTriangle className="h-4 w-4 text-yellow-500 mt-0.5" />
                              )}

                              <div className="flex-1">
                                <p className="text-sm font-medium">
                                  {error.severity === 'error' ? 'Error' : 'Warning'}
                                </p>
                                <p className="text-xs text-gray-600 mt-1">
                                  Line {error.startLineNumber}: {error.message}
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}

                      {validationResult && validationResult.errors.length > 0 && (
                        <>
                          <h5 className="text-sm font-medium mt-4 mb-2">Schema Validation</h5>
                          {validationResult.errors.map((error, index) => (
                            <Card key={index} className="mb-2">
                              <CardContent className="p-3">
                                <div className="flex items-start space-x-2">
                                  <XCircle className="h-4 w-4 text-red-500 mt-0.5" />
                                  <div>
                                    <p className="text-sm font-medium text-red-700">{error.path}</p>
                                    <p className="text-xs text-red-600 mt-1">{error.message}</p>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  );
};

export default SchemaEditor;
