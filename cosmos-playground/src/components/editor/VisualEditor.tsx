/**
 * VisualEditor Component
 *
 * A form-based editor for visually editing Cosmos schemas without needing
 * to write JSON directly. Provides intuitive forms for field properties,
 * layout configuration, and validation rules.
 */

import React, { useState, useCallback } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { Plus, Trash2, Copy, GripVertical, Settings } from 'lucide-react';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';

import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import useEditorStore from '@/stores/editorStore';
import type { CosmosField, CosmosFieldType, ValidationConfig } from '@/types/cosmos';
import { cn } from '@/lib/utils';

const FIELD_TYPES: { value: CosmosFieldType; label: string; category: string }[] = [
  // Input Fields
  { value: 'input', label: 'Text Input', category: 'Input' },
  { value: 'textarea', label: 'Text Area', category: 'Input' },
  { value: 'email', label: 'Email', category: 'Input' },
  { value: 'password', label: 'Password', category: 'Input' },
  { value: 'number', label: 'Number', category: 'Input' },
  { value: 'tel', label: 'Phone', category: 'Input' },
  { value: 'url', label: 'URL', category: 'Input' },

  // Selection Fields
  { value: 'select', label: 'Select', category: 'Selection' },
  { value: 'multiselect', label: 'Multi Select', category: 'Selection' },
  { value: 'radio', label: 'Radio Group', category: 'Selection' },
  { value: 'checkbox', label: 'Checkbox', category: 'Selection' },

  // Date/Time Fields
  { value: 'date', label: 'Date', category: 'Date & Time' },
  { value: 'datetime', label: 'Date Time', category: 'Date & Time' },
  { value: 'time', label: 'Time', category: 'Date & Time' },

  // Specialized Fields
  { value: 'file', label: 'File Upload', category: 'Specialized' },
  { value: 'image', label: 'Image Upload', category: 'Specialized' },
  { value: 'color', label: 'Color Picker', category: 'Specialized' },
  { value: 'range', label: 'Range/Slider', category: 'Specialized' },
  { value: 'rating', label: 'Rating', category: 'Specialized' },

  // Content Fields
  { value: 'rich-text', label: 'Rich Text', category: 'Content' },
  { value: 'code', label: 'Code Editor', category: 'Content' },
  { value: 'json', label: 'JSON Editor', category: 'Content' },

  // Layout Fields
  { value: 'divider', label: 'Divider', category: 'Layout' },
  { value: 'heading', label: 'Heading', category: 'Layout' },
  { value: 'text', label: 'Static Text', category: 'Layout' },
  { value: 'spacer', label: 'Spacer', category: 'Layout' },
];

const VALIDATION_RULES = [
  { value: 'required', label: 'Required', hasValue: false },
  { value: 'email', label: 'Email Format', hasValue: false },
  { value: 'url', label: 'URL Format', hasValue: false },
  { value: 'min', label: 'Minimum Value', hasValue: true },
  { value: 'max', label: 'Maximum Value', hasValue: true },
  { value: 'minLength', label: 'Minimum Length', hasValue: true },
  { value: 'maxLength', label: 'Maximum Length', hasValue: true },
  { value: 'pattern', label: 'Pattern (Regex)', hasValue: true },
];

interface FieldEditorProps {
  field: CosmosField;
  onUpdate: (updates: Partial<CosmosField>) => void;
  onDelete: () => void;
  onDuplicate: () => void;
}

const FieldEditor: React.FC<FieldEditorProps> = ({ field, onUpdate, onDelete, onDuplicate }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const { control } = useForm({
    defaultValues: {
      id: field.id,
      type: field.type,
      name: field.name,
      label: field.label || '',
      description: field.description || '',
      helpText: field.helpText || '',
      tooltip: field.tooltip || '',
      defaultValue: field.defaultValue || '',
      placeholder: field.props?.placeholder || '',
      disabled: field.props?.disabled || false,
      readonly: field.props?.readonly || false,
      validation: field.validation || [],
    },
  });

  const handleFieldUpdate = useCallback(
    (updates: any) => {
      onUpdate({
        ...updates,
        props: {
          ...field.props,
          placeholder: updates.placeholder,
          disabled: updates.disabled,
          readonly: updates.readonly,
        },
      });
    },
    [field.props, onUpdate],
  );

  const addValidationRule = useCallback(() => {
    const newRule: ValidationConfig = {
      rule: 'required',
      message: '',
    };
    const updatedValidation = [...(field.validation || []), newRule];
    onUpdate({ validation: updatedValidation });
  }, [field.validation, onUpdate]);

  const updateValidationRule = useCallback(
    (index: number, updates: Partial<ValidationConfig>) => {
      const updatedValidation = [...(field.validation || [])];
      updatedValidation[index] = { ...updatedValidation[index], ...updates };
      onUpdate({ validation: updatedValidation });
    },
    [field.validation, onUpdate],
  );

  const removeValidationRule = useCallback(
    (index: number) => {
      const updatedValidation = [...(field.validation || [])];
      updatedValidation.splice(index, 1);
      onUpdate({ validation: updatedValidation });
    },
    [field.validation, onUpdate],
  );

  return (
    <Card className="mb-4">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <GripVertical className="h-4 w-4 text-gray-400 cursor-grab" />
            <div>
              <CardTitle className="text-sm font-medium">
                {field.label || field.name || 'Untitled Field'}
              </CardTitle>
              <p className="text-xs text-gray-500 mt-1">
                {field.type} • {field.name}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-1">
            <Button variant="ghost" size="sm" onClick={() => setIsExpanded(!isExpanded)}>
              <Settings className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={onDuplicate}>
              <Copy className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={onDelete}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>

      {isExpanded && (
        <CardContent className="pt-0">
          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="basic">Basic</TabsTrigger>
              <TabsTrigger value="properties">Properties</TabsTrigger>
              <TabsTrigger value="validation">Validation</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Field ID</label>
                  <Controller
                    control={control}
                    name="id"
                    render={({ field: formField }) => (
                      <input
                        {...formField}
                        onChange={(e) => {
                          formField.onChange(e);
                          handleFieldUpdate({ id: e.target.value });
                        }}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                        placeholder="fieldId"
                      />
                    )}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">Field Type</label>
                  <Controller
                    control={control}
                    name="type"
                    render={({ field: formField }) => (
                      <select
                        {...formField}
                        onChange={(e) => {
                          formField.onChange(e);
                          handleFieldUpdate({ type: e.target.value as CosmosFieldType });
                        }}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                      >
                        {FIELD_TYPES.map((type) => (
                          <option key={type.value} value={type.value}>
                            {type.label}
                          </option>
                        ))}
                      </select>
                    )}
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Name</label>
                <Controller
                  control={control}
                  name="name"
                  render={({ field: formField }) => (
                    <input
                      {...formField}
                      onChange={(e) => {
                        formField.onChange(e);
                        handleFieldUpdate({ name: e.target.value });
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                      placeholder="Field name (for form data)"
                    />
                  )}
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Label</label>
                <Controller
                  control={control}
                  name="label"
                  render={({ field: formField }) => (
                    <input
                      {...formField}
                      onChange={(e) => {
                        formField.onChange(e);
                        handleFieldUpdate({ label: e.target.value });
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                      placeholder="Display label"
                    />
                  )}
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Description</label>
                <Controller
                  control={control}
                  name="description"
                  render={({ field: formField }) => (
                    <textarea
                      {...formField}
                      onChange={(e) => {
                        formField.onChange(e);
                        handleFieldUpdate({ description: e.target.value });
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                      rows={2}
                      placeholder="Field description"
                    />
                  )}
                />
              </div>
            </TabsContent>

            <TabsContent value="properties" className="space-y-4 mt-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Placeholder</label>
                <Controller
                  control={control}
                  name="placeholder"
                  render={({ field: formField }) => (
                    <input
                      {...formField}
                      onChange={(e) => {
                        formField.onChange(e);
                        handleFieldUpdate({ placeholder: e.target.value });
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                      placeholder="Placeholder text"
                    />
                  )}
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Default Value</label>
                <Controller
                  control={control}
                  name="defaultValue"
                  render={({ field: formField }) => (
                    <input
                      {...formField}
                      onChange={(e) => {
                        formField.onChange(e);
                        handleFieldUpdate({ defaultValue: e.target.value });
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                      placeholder="Default value"
                    />
                  )}
                />
              </div>

              <div className="flex items-center space-x-4">
                <label className="flex items-center">
                  <Controller
                    control={control}
                    name="disabled"
                    render={({ field: formField }) => (
                      <input
                        type="checkbox"
                        checked={formField.value}
                        onChange={(e) => {
                          formField.onChange(e.target.checked);
                          handleFieldUpdate({ disabled: e.target.checked });
                        }}
                        className="mr-2"
                      />
                    )}
                  />
                  <span className="text-sm">Disabled</span>
                </label>

                <label className="flex items-center">
                  <Controller
                    control={control}
                    name="readonly"
                    render={({ field: formField }) => (
                      <input
                        type="checkbox"
                        checked={formField.value}
                        onChange={(e) => {
                          formField.onChange(e.target.checked);
                          handleFieldUpdate({ readonly: e.target.checked });
                        }}
                        className="mr-2"
                      />
                    )}
                  />
                  <span className="text-sm">Read Only</span>
                </label>
              </div>
            </TabsContent>

            <TabsContent value="validation" className="space-y-4 mt-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium">Validation Rules</h4>
                <Button onClick={addValidationRule} size="sm">
                  <Plus className="h-4 w-4 mr-1" />
                  Add Rule
                </Button>
              </div>

              {field.validation?.map((rule, index) => {
                const ruleConfig = VALIDATION_RULES.find((r) => r.value === rule.rule);
                return (
                  <div
                    key={index}
                    className="flex items-center space-x-2 p-3 bg-gray-50 rounded-md"
                  >
                    <select
                      value={rule.rule}
                      onChange={(e) => updateValidationRule(index, { rule: e.target.value as any })}
                      className="px-2 py-1 border border-gray-300 rounded text-sm"
                    >
                      {VALIDATION_RULES.map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                    </select>

                    {ruleConfig?.hasValue && (
                      <input
                        type="text"
                        value={rule.value || ''}
                        onChange={(e) => updateValidationRule(index, { value: e.target.value })}
                        placeholder="Value"
                        className="px-2 py-1 border border-gray-300 rounded text-sm"
                      />
                    )}

                    <input
                      type="text"
                      value={rule.message || ''}
                      onChange={(e) => updateValidationRule(index, { message: e.target.value })}
                      placeholder="Error message"
                      className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm"
                    />

                    <Button onClick={() => removeValidationRule(index)} variant="ghost" size="sm">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                );
              })}

              {(!field.validation || field.validation.length === 0) && (
                <p className="text-sm text-gray-500 text-center py-4">
                  No validation rules. Click "Add Rule" to add validation.
                </p>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      )}
    </Card>
  );
};

interface FieldPaletteProps {
  onAddField: (type: CosmosFieldType) => void;
}

const FieldPalette: React.FC<FieldPaletteProps> = ({ onAddField }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('Input');

  const categories = Array.from(new Set(FIELD_TYPES.map((f) => f.category)));
  const filteredFields = FIELD_TYPES.filter((f) => f.category === selectedCategory);

  return (
    <div className="bg-white border-r border-gray-200 w-64 flex-shrink-0 h-full flex flex-col">
      <div className="p-4 flex-shrink-0">
        <h3 className="font-medium text-sm mb-3">Field Palette</h3>

        <div className="space-y-2 mb-4">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={cn(
                'w-full text-left px-3 py-2 text-sm rounded-md transition-colors',
                selectedCategory === category
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-600 hover:bg-gray-100',
              )}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-auto px-4 pb-4">
        <div className="space-y-2">
          {filteredFields.map((fieldType) => (
            <button
              key={fieldType.value}
              onClick={() => onAddField(fieldType.value)}
              className="w-full text-left px-3 py-2 text-sm rounded-md bg-gray-50 hover:bg-gray-100 transition-colors"
            >
              {fieldType.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

const VisualEditor: React.FC = () => {
  const { schema, actions } = useEditorStore();

  const handleFieldReorder = useCallback(
    (result: any) => {
      if (!result.destination || !schema) return;

      const fields = Array.from(schema.fieldDef.fields);
      const [reorderedField] = fields.splice(result.source.index, 1);
      fields.splice(result.destination.index, 0, reorderedField);

      actions.updateFieldDef({
        ...schema.fieldDef,
        fields,
      });
    },
    [schema, actions],
  );

  const handleAddField = useCallback(
    (type: CosmosFieldType) => {
      const newField: CosmosField = {
        id: `field_${Date.now()}`,
        type,
        name: `${type}_${Date.now()}`,
        label: `New ${type} field`,
        validation: [],
      };

      actions.addField(newField);
    },
    [actions],
  );

  const handleUpdateField = useCallback(
    (fieldId: string, updates: Partial<CosmosField>) => {
      actions.updateField(fieldId, updates);
    },
    [actions],
  );

  const handleDeleteField = useCallback(
    (fieldId: string) => {
      actions.removeField(fieldId);
    },
    [actions],
  );

  const handleDuplicateField = useCallback(
    (fieldId: string) => {
      actions.duplicateField(fieldId);
    },
    [actions],
  );

  if (!schema) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-500">No schema loaded</p>
      </div>
    );
  }

  return (
    <div className="h-full flex">
      <FieldPalette onAddField={handleAddField} />

      <div className="flex-1">
        <div className="p-6">
          <div className="mb-6">
            <h2 className="text-lg font-semibold mb-2">Visual Schema Editor</h2>
            <p className="text-sm text-gray-600">
              Edit your form fields using visual controls. Drag to reorder fields.
            </p>
          </div>

          <DragDropContext onDragEnd={handleFieldReorder}>
            <Droppable droppableId="fields">
              {(provided) => (
                <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-4">
                  {schema.fieldDef.fields.map((field, index) => (
                    <Draggable key={field.id} draggableId={field.id} index={index}>
                      {(provided) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                        >
                          <FieldEditor
                            field={field}
                            onUpdate={(updates) => handleUpdateField(field.id, updates)}
                            onDelete={() => handleDeleteField(field.id)}
                            onDuplicate={() => handleDuplicateField(field.id)}
                          />
                        </div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>

          {schema.fieldDef.fields.length === 0 && (
            <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
              <p className="text-gray-500 mb-4">No fields in your form yet</p>
              <p className="text-sm text-gray-400">
                Select a field type from the palette on the left to get started
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VisualEditor;
