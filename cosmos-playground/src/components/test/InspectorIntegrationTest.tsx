import React, { useState } from 'react';

import { HoverHighlight, InspectorPanel, SourceMapProvider } from '../inspector';
import { CosmosRenderer } from '../../lib/cosmos/renderer';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/Tabs';
import useEditorStore from '../../stores/editorStore';
import { CosmosSchema } from '../../types/cosmos';
import { Play, Square, RotateCcw, Eye, EyeOff, Monitor } from 'lucide-react';

// Comprehensive test schema with multiple field types
const testSchema: CosmosSchema = {
  fieldDef: {
    version: '1.0.0',
    name: 'Inspector Integration Test',
    description: 'Comprehensive test for inspector functionality with various field types',
    fields: [
      {
        id: 'personalInfo',
        type: 'heading',
        name: 'personalInfo',
        label: 'Personal Information',
        description: 'Basic information about yourself',
      },
      {
        id: 'firstName',
        type: 'input',
        name: 'firstName',
        label: 'First Name',
        description: 'Your legal first name',
        validation: [{ rule: 'required', message: 'First name is required' }],
        props: {
          placeholder: 'Enter your first name',
        },
      },
      {
        id: 'lastName',
        type: 'input',
        name: 'lastName',
        label: 'Last Name',
        description: 'Your legal last name',
        validation: [{ rule: 'required', message: 'Last name is required' }],
        props: {
          placeholder: 'Enter your last name',
        },
      },
      {
        id: 'email',
        type: 'email',
        name: 'email',
        label: 'Email Address',
        description: 'We will use this to contact you',
        validation: [
          { rule: 'required', message: 'Email is required' },
          { rule: 'email', message: 'Please enter a valid email address' },
        ],
        props: {
          placeholder: 'john.doe@example.com',
        },
      },
      {
        id: 'phone',
        type: 'tel',
        name: 'phone',
        label: 'Phone Number',
        description: 'Optional phone number for urgent matters',
        props: {
          placeholder: '+1 (555) 123-4567',
        },
      },
      {
        id: 'divider1',
        type: 'divider',
        name: 'divider1',
        label: 'Contact Preferences',
      },
      {
        id: 'contactMethod',
        type: 'radio',
        name: 'contactMethod',
        label: 'Preferred Contact Method',
        description: 'How would you like us to contact you?',
        validation: [{ rule: 'required', message: 'Please select a contact method' }],
        props: {
          options: [
            { label: 'Email', value: 'email' },
            { label: 'Phone', value: 'phone' },
            { label: 'SMS', value: 'sms' },
            { label: 'Mail', value: 'mail' },
          ],
        },
      },
      {
        id: 'interests',
        type: 'select',
        name: 'interests',
        label: 'Areas of Interest',
        description: 'Select your primary area of interest',
        props: {
          placeholder: 'Choose an option',
          options: [
            { label: 'Technology', value: 'tech' },
            { label: 'Healthcare', value: 'health' },
            { label: 'Education', value: 'education' },
            { label: 'Finance', value: 'finance' },
            { label: 'Arts & Culture', value: 'arts' },
          ],
        },
      },
      {
        id: 'bio',
        type: 'textarea',
        name: 'bio',
        label: 'Tell us about yourself',
        description: 'Brief description about your background and interests',
        validation: [
          { rule: 'minLength', value: 10, message: 'Please provide at least 10 characters' },
        ],
        props: {
          placeholder: 'Share something about yourself...',
        },
      },
      {
        id: 'newsletter',
        type: 'checkbox',
        name: 'newsletter',
        label: 'Subscribe to our newsletter',
        description: 'Get updates about new features and content',
      },
      {
        id: 'age',
        type: 'number',
        name: 'age',
        label: 'Age',
        description: 'Your age in years',
        validation: [
          { rule: 'min', value: 13, message: 'Must be at least 13 years old' },
          { rule: 'max', value: 120, message: 'Age must be realistic' },
        ],
        props: {
          min: 13,
          max: 120,
        },
      },
    ],
  },
  layout: {
    version: '1.0.0',
    name: 'Test Layout',
    description: 'Responsive layout for inspector test',
    root: {
      id: 'root',
      type: 'stack',
      title: 'Inspector Test Form',
      description: 'This form demonstrates various field types and inspector functionality',
      children: [
        {
          id: 'personalSection',
          type: 'card',
          title: 'Personal Details',
          children: [
            {
              id: 'nameGroup',
              type: 'grid',
              columns: 2,
              fields: ['firstName', 'lastName'],
            },
            {
              id: 'contactGroup',
              type: 'grid',
              columns: 2,
              fields: ['email', 'phone'],
            },
          ],
        },
        {
          id: 'preferencesSection',
          type: 'card',
          title: 'Preferences',
          fields: ['contactMethod', 'interests'],
        },
        {
          id: 'additionalSection',
          type: 'card',
          title: 'Additional Information',
          fields: ['bio', 'age', 'newsletter'],
        },
      ],
    },
  },
  registry: {
    version: '1.0.0',
    name: 'Test Components',
    description: 'Standard field components for testing',
    components: [
      { type: 'input', component: 'InputField', category: 'input' },
      { type: 'email', component: 'EmailField', category: 'input' },
      { type: 'tel', component: 'TelField', category: 'input' },
      { type: 'number', component: 'NumberField', category: 'input' },
      { type: 'textarea', component: 'TextareaField', category: 'input' },
      { type: 'select', component: 'SelectField', category: 'selection' },
      { type: 'checkbox', component: 'CheckboxField', category: 'selection' },
      { type: 'radio', component: 'RadioField', category: 'selection' },
      { type: 'heading', component: 'HeadingField', category: 'layout' },
      { type: 'divider', component: 'DividerField', category: 'layout' },
    ],
  },
};

interface InspectorIntegrationTestProps {
  className?: string;
}

export const InspectorIntegrationTest: React.FC<InspectorIntegrationTestProps> = ({
  className,
}) => {
  const [formData, setFormData] = useState({});
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeTab, setActiveTab] = useState('preview');
  const [submissionCount, setSubmissionCount] = useState(0);

  const {
    editorState,
    schema,
    sourceMap,
    hoveredComponent,
    selectedComponent,
    actions: { toggleInspectorMode, updateSchema },
  } = useEditorStore();

  React.useEffect(() => {
    // Load test schema into store
    updateSchema(testSchema, 'Load inspector test schema');
  }, [updateSchema]);

  const handleFormSubmit = (data: any) => {
    console.log('Test form submitted:', data);
    setFormData(data);
    setSubmissionCount((prev) => prev + 1);
  };

  const handleFieldChange = (fieldName: string, value: any) => {
    setFormData((prev) => ({ ...prev, [fieldName]: value }));
  };

  const handlePlayTest = () => {
    setIsPlaying(true);
    if (!editorState.inspectorMode) {
      toggleInspectorMode();
    }
  };

  const handleStopTest = () => {
    setIsPlaying(false);
  };

  const handleResetTest = () => {
    setFormData({});
    setSubmissionCount(0);
    setIsPlaying(false);
  };

  const getInspectorStats = () => {
    return {
      totalFields: testSchema.fieldDef.fields.length,
      mappedComponents: sourceMap.size,
      hoveredField: hoveredComponent ? sourceMap.get(hoveredComponent)?.fieldId : null,
      selectedField: selectedComponent ? sourceMap.get(selectedComponent)?.fieldId : null,
    };
  };

  const stats = getInspectorStats();

  return (
    <SourceMapProvider>
      <div className={`inspector-integration-test h-full ${className || ''}`}>
        <div className="flex h-full">
          {/* Main Content Area */}
          <div className="flex-1 flex flex-col">
            {/* Test Header */}
            <div className="bg-white border-b border-gray-200 px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">
                      Inspector Integration Test
                    </h2>
                    <p className="text-sm text-gray-500">
                      Comprehensive test for inspector functionality with{' '}
                      {testSchema.fieldDef.fields.length} different field types
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Badge variant={isPlaying ? 'success' : 'secondary'}>
                      {isPlaying ? 'Testing' : 'Stopped'}
                    </Badge>
                    <Badge variant={editorState.inspectorMode ? 'info' : 'outline'}>
                      Inspector: {editorState.inspectorMode ? 'Active' : 'Inactive'}
                    </Badge>
                    <Badge variant="outline">Fields: {stats.totalFields}</Badge>
                    <Badge variant="outline">Mapped: {stats.mappedComponents}</Badge>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={handleResetTest}>
                    <RotateCcw className="w-4 h-4 mr-1" />
                    Reset
                  </Button>

                  <Button variant="outline" size="sm" onClick={toggleInspectorMode}>
                    {editorState.inspectorMode ? (
                      <>
                        <EyeOff className="w-4 h-4 mr-1" />
                        Disable Inspector
                      </>
                    ) : (
                      <>
                        <Eye className="w-4 h-4 mr-1" />
                        Enable Inspector
                      </>
                    )}
                  </Button>

                  {!isPlaying ? (
                    <Button onClick={handlePlayTest}>
                      <Play className="w-4 h-4 mr-1" />
                      Start Test
                    </Button>
                  ) : (
                    <Button variant="outline" onClick={handleStopTest}>
                      <Square className="w-4 h-4 mr-1" />
                      Stop Test
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* Test Content */}
            <div className="flex-1 flex">
              <div className="flex-1 p-6">
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <TabsList className="mb-4">
                    <TabsTrigger value="preview">
                      <Monitor className="w-4 h-4 mr-2" />
                      Live Test
                    </TabsTrigger>
                    <TabsTrigger value="stats">Inspector Stats</TabsTrigger>
                    <TabsTrigger value="schema">Test Schema</TabsTrigger>
                  </TabsList>

                  <TabsContent value="preview" className="space-y-4">
                    {isPlaying && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <h3 className="font-medium text-blue-900 mb-2">
                          🧪 Inspector Integration Test Active
                        </h3>
                        <div className="text-sm text-blue-800 space-y-1">
                          <p>
                            • <strong>Hover Test:</strong> Move your mouse over different form
                            fields to see highlighting
                          </p>
                          <p>
                            • <strong>Click Test:</strong> Click on any field to select it and view
                            source mapping details
                          </p>
                          <p>
                            • <strong>Navigation Test:</strong> Use "Jump to Source" in the
                            Inspector Panel
                          </p>
                          <p>
                            • <strong>Multi-field Test:</strong> Test various field types (input,
                            select, radio, checkbox, etc.)
                          </p>
                          {stats.hoveredField && (
                            <p className="text-blue-600">
                              • <strong>Currently Hovering:</strong> {stats.hoveredField}
                            </p>
                          )}
                          {stats.selectedField && (
                            <p className="text-blue-700">
                              • <strong>Currently Selected:</strong> {stats.selectedField}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    <Card className="p-6">
                      <HoverHighlight>
                        <CosmosRenderer
                          schema={schema || testSchema}
                          onSubmit={handleFormSubmit}
                          onFieldChange={handleFieldChange}
                          initialData={formData}
                          isInspectorMode={editorState.inspectorMode}
                          className="space-y-6"
                        />
                      </HoverHighlight>
                    </Card>

                    {submissionCount > 0 && (
                      <Card className="p-4 border-green-200 bg-green-50">
                        <h4 className="font-medium text-green-900 mb-2">
                          ✅ Form Submitted {submissionCount} time{submissionCount !== 1 ? 's' : ''}
                        </h4>
                        <pre className="text-xs text-green-700 bg-green-100 p-2 rounded overflow-auto max-h-32">
                          {JSON.stringify(formData, null, 2)}
                        </pre>
                      </Card>
                    )}
                  </TabsContent>

                  <TabsContent value="stats">
                    <Card className="p-6">
                      <h3 className="text-lg font-medium mb-4">Inspector Statistics</h3>

                      <div className="grid grid-cols-2 gap-6">
                        <div>
                          <h4 className="font-medium mb-3">Field Mapping</h4>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span>Total Fields:</span>
                              <span className="font-medium">{stats.totalFields}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Mapped Components:</span>
                              <span className="font-medium">{stats.mappedComponents}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Coverage:</span>
                              <span className="font-medium">
                                {stats.totalFields > 0
                                  ? Math.round((stats.mappedComponents / stats.totalFields) * 100)
                                  : 0}
                                %
                              </span>
                            </div>
                          </div>
                        </div>

                        <div>
                          <h4 className="font-medium mb-3">Current State</h4>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span>Inspector Mode:</span>
                              <Badge
                                variant={editorState.inspectorMode ? 'success' : 'outline'}
                                size="sm"
                              >
                                {editorState.inspectorMode ? 'Active' : 'Inactive'}
                              </Badge>
                            </div>
                            <div className="flex justify-between">
                              <span>Hovered Field:</span>
                              <span className="font-medium">{stats.hoveredField || 'None'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Selected Field:</span>
                              <span className="font-medium">{stats.selectedField || 'None'}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {editorState.inspectorMode && sourceMap.size > 0 && (
                        <div className="mt-6">
                          <h4 className="font-medium mb-3">Source Map Details</h4>
                          <div className="max-h-60 overflow-auto">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="border-b">
                                  <th className="text-left p-2">Component ID</th>
                                  <th className="text-left p-2">Field ID</th>
                                  <th className="text-left p-2">Schema Path</th>
                                  <th className="text-left p-2">File</th>
                                </tr>
                              </thead>
                              <tbody>
                                {Array.from(sourceMap.entries()).map(([componentId, mapping]) => (
                                  <tr key={componentId} className="border-b border-gray-100">
                                    <td className="p-2 font-mono text-xs">{componentId}</td>
                                    <td className="p-2">{mapping.fieldId}</td>
                                    <td className="p-2 font-mono text-xs">{mapping.schemaPath}</td>
                                    <td className="p-2">{mapping.file}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </Card>
                  </TabsContent>

                  <TabsContent value="schema">
                    <Card className="p-4">
                      <h3 className="text-lg font-medium mb-4">Test Schema Structure</h3>
                      <pre className="text-xs text-gray-700 bg-gray-50 p-4 rounded overflow-auto max-h-96">
                        {JSON.stringify(testSchema, null, 2)}
                      </pre>
                    </Card>
                  </TabsContent>
                </Tabs>
              </div>
            </div>

            {/* Test Footer */}
            <div className="flex-shrink-0 border-t border-gray-200 bg-gray-50 px-6 py-3">
              <div className="flex items-center justify-between text-sm text-gray-600">
                <div className="flex items-center space-x-4">
                  <span>Test Status: {isPlaying ? 'Running' : 'Stopped'}</span>
                  <span>Form Submissions: {submissionCount}</span>
                  <span>Filled Fields: {Object.keys(formData).length}</span>
                </div>

                <div className="flex items-center space-x-4">
                  {editorState.inspectorMode && (
                    <>
                      <span className="text-blue-600">Inspector Active</span>
                      {stats.mappedComponents > 0 && (
                        <span>{stats.mappedComponents} components mapped</span>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Inspector Panel */}
          {editorState.inspectorMode && (
            <div className="w-80 border-l border-gray-200 bg-gray-50">
              <InspectorPanel />
            </div>
          )}
        </div>
      </div>
    </SourceMapProvider>
  );
};

export default InspectorIntegrationTest;
