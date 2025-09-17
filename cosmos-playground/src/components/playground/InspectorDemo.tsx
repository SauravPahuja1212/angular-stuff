import React, { useState } from 'react';
import { HoverHighlight, InspectorPanel } from '../inspector';
import { InspectorCosmosRenderer } from '../../lib/cosmos/InspectorRenderer';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/Tabs';
import useEditorStore from '../../stores/editorStore';
import { CosmosSchema } from '../../types/cosmos';
import { Play, Square, RotateCcw, Download, Code, Eye, Settings } from 'lucide-react';

// Sample schema for demonstration
const sampleSchema: CosmosSchema = {
  fieldDef: {
    version: '1.0.0',
    name: 'Contact Form Demo',
    description: 'A sample contact form to demonstrate inspector functionality',
    fields: [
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
        id: 'phone',
        type: 'tel',
        name: 'phone',
        label: 'Phone Number',
        description: 'Optional phone number',
        props: {
          placeholder: '+1 (555) 123-4567',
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
      {
        id: 'priority',
        type: 'radio',
        name: 'priority',
        label: 'Priority Level',
        props: {
          options: [
            { label: 'Low', value: 'low' },
            { label: 'Medium', value: 'medium' },
            { label: 'High', value: 'high' },
            { label: 'Urgent', value: 'urgent' },
          ],
        },
      },
    ],
  },
  layout: {
    version: '1.0.0',
    name: 'Contact Form Layout',
    description: 'Responsive layout for contact form',
    root: {
      id: 'root',
      type: 'stack',
      title: 'Contact Information',
      description: 'Please fill out this form and we will get back to you shortly.',
      children: [
        {
          id: 'nameSection',
          type: 'grid',
          title: 'Personal Information',
          columns: 2,
          fields: ['firstName', 'lastName'],
        },
        {
          id: 'contactSection',
          type: 'grid',
          title: 'Contact Details',
          columns: 2,
          fields: ['email', 'phone'],
        },
        {
          id: 'inquirySection',
          type: 'card',
          title: 'Your Inquiry',
          fields: ['subject', 'message'],
        },
        {
          id: 'preferencesSection',
          type: 'flex',
          title: 'Preferences',
          direction: 'column',
          children: [
            {
              id: 'newsletterContainer',
              type: 'section',
              fields: ['newsletter'],
            },
            {
              id: 'priorityContainer',
              type: 'section',
              fields: ['priority'],
            },
          ],
        },
      ],
    },
  },
  registry: {
    version: '1.0.0',
    name: 'Default Components',
    description: 'Standard field components',
    components: [
      { type: 'input', component: 'InputField', category: 'input' },
      { type: 'email', component: 'EmailField', category: 'input' },
      { type: 'tel', component: 'TelField', category: 'input' },
      { type: 'textarea', component: 'TextareaField', category: 'input' },
      { type: 'select', component: 'SelectField', category: 'selection' },
      { type: 'checkbox', component: 'CheckboxField', category: 'selection' },
      { type: 'radio', component: 'RadioField', category: 'selection' },
    ],
  },
};

interface InspectorDemoProps {
  className?: string;
}

export const InspectorDemo: React.FC<InspectorDemoProps> = ({ className }) => {
  const [formData, setFormData] = useState({});
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeTab, setActiveTab] = useState('preview');

  const {
    editorState,
    schema,
    actions: { toggleInspectorMode, updateSchema },
  } = useEditorStore();

  React.useEffect(() => {
    // Load demo schema into store
    updateSchema(sampleSchema, 'Load demo schema');
  }, [updateSchema]);

  const handleFormSubmit = (data: any) => {
    console.log('Form submitted:', data);
    setFormData(data);
  };

  const handleFieldChange = (fieldName: string, value: any) => {
    setFormData((prev) => ({ ...prev, [fieldName]: value }));
  };

  const handlePlayDemo = () => {
    setIsPlaying(true);
    // Auto-enable inspector mode for demo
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
  };

  const exportFormData = () => {
    const dataStr = JSON.stringify(formData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'form-data.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={`inspector-demo h-full ${className || ''}`}>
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

                <Button
                  variant="outline"
                  size="sm"
                  onClick={exportFormData}
                  disabled={Object.keys(formData).length === 0}
                >
                  <Download className="w-4 h-4 mr-1" />
                  Export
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
          <div className="flex-1 flex">
            <div className="flex-1 p-6">
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="mb-4">
                  <TabsTrigger value="preview">
                    <Eye className="w-4 h-4 mr-2" />
                    Live Preview
                  </TabsTrigger>
                  <TabsTrigger value="schema">
                    <Code className="w-4 h-4 mr-2" />
                    Schema JSON
                  </TabsTrigger>
                  <TabsTrigger value="data">
                    <Settings className="w-4 h-4 mr-2" />
                    Form Data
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
                          • Use <strong>Jump to Source</strong> to navigate to the schema definition
                        </li>
                      </ul>
                    </div>
                  )}

                  <Card className="p-6">
                    <HoverHighlight>
                      <InspectorCosmosRenderer
                        schema={schema || sampleSchema}
                        onSubmit={handleFormSubmit}
                        onFieldChange={handleFieldChange}
                        initialData={formData}
                        isInspectorMode={editorState.inspectorMode}
                        showInspectorUI={true}
                      />
                    </HoverHighlight>
                  </Card>
                </TabsContent>

                <TabsContent value="schema">
                  <Card className="p-4">
                    <pre className="text-xs text-gray-700 bg-gray-50 p-4 rounded overflow-auto max-h-96">
                      {JSON.stringify(schema || sampleSchema, null, 2)}
                    </pre>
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
              </Tabs>
            </div>
          </div>
        </div>

        {/* Inspector Panel */}
        <div className="w-80 border-l border-gray-200 bg-gray-50">
          <InspectorPanel />
        </div>
      </div>
    </div>
  );
};

export default InspectorDemo;
