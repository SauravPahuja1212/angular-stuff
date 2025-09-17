import React, { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { HoverHighlight, SourceMapProvider } from '../inspector';
import { InspectorField } from '../../lib/cosmos/InspectorField';
import { Button } from '../ui/Button';
import useEditorStore from '../../stores/editorStore';
import { CosmosField } from '../../types/cosmos';

// Simple test field
const testField: CosmosField = {
  id: 'testField',
  type: 'input',
  name: 'testField',
  label: 'Test Field',
  description: 'A simple test field to verify inspector functionality',
  validation: [{ rule: 'required', message: 'This field is required' }],
  props: {
    placeholder: 'Enter some text...',
  },
};

interface InspectorTestProps {
  className?: string;
}

export const InspectorTest: React.FC<InspectorTestProps> = ({ className }) => {
  const [formData, setFormData] = useState({});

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
    console.log('Test form submitted:', data);
    setFormData(data);
  };

  return (
    <SourceMapProvider>
      <div className={`inspector-test p-8 max-w-md mx-auto ${className || ''}`}>
        <div className="mb-6">
          <h2 className="text-xl font-semibold mb-2">Inspector Toggle Test</h2>
          <p className="text-gray-600 text-sm mb-4">
            This is a minimal test to verify the inspector toggle doesn't cause infinite loops.
          </p>

          <div className="flex items-center gap-4 mb-6">
            <Button
              variant={editorState.inspectorMode ? 'default' : 'outline'}
              onClick={toggleInspectorMode}
              className="flex items-center gap-2"
            >
              {editorState.inspectorMode ? '✓ Inspector On' : 'Enable Inspector'}
            </Button>

            <div className="text-sm text-gray-500">
              Mode: {editorState.inspectorMode ? 'Active' : 'Inactive'}
            </div>
          </div>
        </div>

        <div className="border rounded-lg p-4 bg-white shadow-sm">
          <HoverHighlight>
            <FormProvider {...form}>
              <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
                <InspectorField
                  field={testField}
                  fieldIndex={0}
                  isInspectorMode={editorState.inspectorMode}
                />

                <Button type="submit" className="w-full">
                  Submit Test
                </Button>
              </form>
            </FormProvider>
          </HoverHighlight>
        </div>

        {Object.keys(formData).length > 0 && (
          <div className="mt-4 p-3 bg-gray-50 rounded text-sm">
            <strong>Form Data:</strong>
            <pre className="mt-1">{JSON.stringify(formData, null, 2)}</pre>
          </div>
        )}

        {editorState.inspectorMode && (
          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded text-sm text-blue-800">
            <strong>Inspector Active:</strong> Try hovering and clicking on the input field above.
          </div>
        )}
      </div>
    </SourceMapProvider>
  );
};

export default InspectorTest;
