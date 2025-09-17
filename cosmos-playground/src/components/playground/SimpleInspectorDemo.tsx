import React, { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { HoverHighlight, InspectorPanel, SourceMapProvider } from '../inspector';
import { InspectorField } from '../../lib/cosmos/InspectorField';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/Tabs';
import useEditorStore from '../../stores/editorStore';
import { CosmosField } from '../../types/cosmos';
import { Play, Square, RotateCcw, Eye, Code, Settings } from 'lucide-react';

// Simple field definitions for demo
const demoFields: CosmosField[] = [
  {
    id: 'firstName',
    type: 'input',
    name: 'firstName',
    label: 'First Name',
    description: 'Enter your first name',
    validation: [{ rule: 'required', message: 'First name is required' }],
    props: {
      placeholder: 'John',
    },
  },
  {
    id: 'lastName',
    type: 'input',
    name: 'lastName',
    label: 'Last Name',
    description: 'Enter your last name',
    validation: [{ rule: 'required', message: 'Last name is required' }],
    props: {
      placeholder: 'Doe',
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
    id: 'subject',
    type: 'select',
    name: 'subject',
    label: 'Subject',
    validation: [{ rule: 'required', message: 'Please select a subject' }],
    props: {
      placeholder: 'Select a subject',
      options: [
        { label: 'General Inquiry', value: 'general' },
        { label: 'Technical Support', value: 'support' },
        { label: 'Sales', value: 'sales' },
        { label: 'Feedback', value: 'feedback' },
      ],
    },
  },
  {
    id: 'message',
    type: 'textarea',
    name: 'message',
    label: 'Message',
    description: 'Tell us how we can help you',
    validation: [
      { rule: 'required', message: 'Message is required' },
      { rule: 'minLength', value: 10, message: 'Message must be at least 10 characters' },
    ],
    props: {
      placeholder: 'Type your message here...',
    },
  },
  {
    id: 'newsletter',
    type: 'checkbox',
    name: 'newsletter',
    label: 'Subscribe to our newsletter',
    description: 'Get updates about our products and services',
  },
];

interface SimpleInspectorDemoProps {
  className?: string;
}

export const SimpleInspectorDemo: React.FC<SimpleInspectorDemoProps> = ({ className }) => {
  const [formData, setFormData] = useState({});
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeTab, setActiveTab] = useState('preview');

  const {
    editorState,
    actions: { toggleInspectorMode },
  } = useEditorStore();

  const form = useForm({
    defaultValues: {},
    mode: 'onChange',
  });

  const { handleSubmit, watch } = form;

  // Watch for field changes
  React.useEffect(() => {
    const subscription = watch((value, { name }) => {
      if (name) {
        setFormData((prev) => ({ ...prev, [name]: value[name] }));
      }
    });
    return () => subscription.unsubscribe();
  }, [watch]);

  const handleFormSubmit = (data: any) => {
    console.log('Form submitted:', data);
    setFormData(data);
  };

  const handlePlayDemo = () => {
    setIsPlaying(true);
    if (!editorState.inspectorMode) {
      toggleInspectorMode();
    }
  };

  const handleStopDemo = () => {
    setIsPlaying(false);
  };

  const handleResetDemo = () => {
    setFormData({});
    setIsPlaying(false);
    form.reset();
  };

  return (
    <SourceMapProvider>
      <div className={`simple-inspector-demo h-full ${className || ''}`}>
        <div className="flex h-full">
          {/* Main Content Area */}
          <div className="flex-1 flex flex-col">
            {/* Demo Controls */}
            <div className="bg-white border-b border-gray-200 px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <h2 className="text-lg font-semibold text-gray-900">Inspector Demo</h2>
                  <Badge variant={isPlaying ? 'success' : 'secondary'}>
                    {isPlaying ? 'Playing' : 'Stopped'}
                  </Badge>
                  <Badge variant={editorState.inspectorMode ? 'info' : 'outline'}>
                    Inspector: {editorState.inspectorMode ? 'On' : 'Off'}
                  </Badge>
                </div>

                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={handleResetDemo}>
                    <RotateCcw className="w-4 h-4 mr-1" />
                    Reset
                  </Button>

                  <Button variant="outline" size="sm" onClick={toggleInspectorMode}>
                    <Eye className="w-4 h-4 mr-1" />
                    {editorState.inspectorMode ? 'Disable' : 'Enable'} Inspector
                  </Button>

                  {!isPlaying ? (
                    <Button onClick={handlePlayDemo}>
                      <Play className="w-4 h-4 mr-1" />
                      Start Demo
                    </Button>
                  ) : (
                    <Button variant="outline" onClick={handleStopDemo}>
                      <Square className="w-4 h-4 mr-1" />
                      Stop Demo
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* Demo Content */}
            <div className="flex-1 p-6">
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="mb-4">
                  <TabsTrigger value="preview">
                    <Eye className="w-4 h-4 mr-2" />
                    Live Preview
                  </TabsTrigger>
                  <TabsTrigger value="data">
                    <Settings className="w-4 h-4 mr-2" />
                    Form Data
                  </TabsTrigger>
                  <TabsTrigger value="fields">
                    <Code className="w-4 h-4 mr-2" />
                    Field Config
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="preview" className="space-y-4">
                  {isPlaying && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <h3 className="font-medium text-blue-900 mb-2">
                        🎯 Inspector Demo Instructions
                      </h3>
                      <ul className="text-sm text-blue-800 space-y-1">
                        <li>
                          • <strong>Hover</strong> over any form field to see it highlighted
                        </li>
                        <li>
                          • <strong>Click</strong> on any field to select it and view details
                        </li>
                        <li>
                          • Check the <strong>Inspector Panel</strong> on the right for source
                          mapping
                        </li>
                        <li>
                          • Use <strong>Jump to Source</strong> to navigate to the field definition
                        </li>
                      </ul>
                    </div>
                  )}

                  <Card className="p-6">
                    <div className="mb-6">
                      <h3 className="text-xl font-semibold text-gray-900">Contact Form Demo</h3>
                      <p className="text-gray-600 mt-1">
                        Please fill out this form to see the inspector in action
                      </p>
                    </div>

                    <HoverHighlight>
                      <FormProvider {...form}>
                        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
                          {/* Name Section */}
                          <div className="grid grid-cols-2 gap-4">
                            <InspectorField
                              field={demoFields[0]}
                              fieldIndex={0}
                              isInspectorMode={editorState.inspectorMode}
                            />
                            <InspectorField
                              field={demoFields[1]}
                              fieldIndex={1}
                              isInspectorMode={editorState.inspectorMode}
                            />
                          </div>

                          {/* Email */}
                          <InspectorField
                            field={demoFields[2]}
                            fieldIndex={2}
                            isInspectorMode={editorState.inspectorMode}
                          />

                          {/* Subject */}
                          <InspectorField
                            field={demoFields[3]}
                            fieldIndex={3}
                            isInspectorMode={editorState.inspectorMode}
                          />

                          {/* Message */}
                          <InspectorField
                            field={demoFields[4]}
                            fieldIndex={4}
                            isInspectorMode={editorState.inspectorMode}
                          />

                          {/* Newsletter */}
                          <InspectorField
                            field={demoFields[5]}
                            fieldIndex={5}
                            isInspectorMode={editorState.inspectorMode}
                          />

                          <Button type="submit" className="w-full">
                            Submit Form
                          </Button>
                        </form>
                      </FormProvider>
                    </HoverHighlight>
                  </Card>
                </TabsContent>

                <TabsContent value="data">
                  <Card className="p-4">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-medium">Current Form Data</h3>
                        <Badge variant="outline">{Object.keys(formData).length} fields</Badge>
                      </div>

                      {Object.keys(formData).length > 0 ? (
                        <pre className="text-xs text-gray-700 bg-gray-50 p-4 rounded overflow-auto max-h-80">
                          {JSON.stringify(formData, null, 2)}
                        </pre>
                      ) : (
                        <div className="text-center text-gray-500 py-8">
                          <p>No form data yet. Start filling out the form to see live updates.</p>
                        </div>
                      )}
                    </div>
                  </Card>
                </TabsContent>

                <TabsContent value="fields">
                  <Card className="p-4">
                    <div className="space-y-4">
                      <h3 className="text-lg font-medium">Field Definitions</h3>
                      <pre className="text-xs text-gray-700 bg-gray-50 p-4 rounded overflow-auto max-h-80">
                        {JSON.stringify(demoFields, null, 2)}
                      </pre>
                    </div>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>
          </div>

          {/* Inspector Panel */}
          <div className="w-80 border-l border-gray-200 bg-gray-50">
            <InspectorPanel />
          </div>
        </div>
      </div>
    </SourceMapProvider>
  );
};

export default SimpleInspectorDemo;
