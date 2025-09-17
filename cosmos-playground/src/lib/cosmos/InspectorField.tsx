import React, { useEffect, useMemo } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { useSourceMap, generateFieldPath } from '../../components/inspector';
import { CosmosField } from '../../types/cosmos';
import { cn } from '../utils';

interface InspectorFieldProps {
  field: CosmosField;
  fieldIndex: number;
  isInspectorMode?: boolean;
  stageId?: string;
  layoutId?: string;
}

// Enhanced field wrapper with source mapping
export const InspectorField: React.FC<InspectorFieldProps> = ({
  field,
  fieldIndex,
  isInspectorMode = false,
  stageId,
  layoutId,
}) => {
  const { control } = useFormContext();
  const { generateComponentId, registerComponent } = useSourceMap();

  // Generate unique component ID for this field (memoized to prevent infinite loops)
  const componentId = useMemo(
    () => generateComponentId(field.id, 'field'),
    [generateComponentId, field.id],
  );

  // Memoize the schema path
  const schemaPath = useMemo(() => generateFieldPath(fieldIndex), [fieldIndex]);

  // Register source mapping for inspector
  useEffect(() => {
    if (isInspectorMode) {
      registerComponent(componentId, {
        componentId,
        schemaPath,
        file: 'field-def',
        fieldId: field.id,
        stageId,
        layoutId,
      });
    }

    return () => {
      // Cleanup is handled by the provider
    };
  }, [componentId, schemaPath, field.id, isInspectorMode, registerComponent, stageId, layoutId]);

  return (
    <Controller
      name={field.name}
      control={control}
      defaultValue={field.defaultValue}
      rules={getValidationRules(field)}
      render={({ field: formField, fieldState: { error } }) => (
        <InspectorFieldWrapper
          field={field}
          formField={formField}
          error={error?.message}
          componentId={componentId}
          isInspectorMode={isInspectorMode}
        />
      )}
    />
  );
};

interface InspectorFieldWrapperProps {
  field: CosmosField;
  formField: any;
  error?: string;
  componentId: string;
  isInspectorMode: boolean;
}

const InspectorFieldWrapper: React.FC<InspectorFieldWrapperProps> = ({
  field,
  formField,
  error,
  componentId,
  isInspectorMode,
}) => {
  const FieldComponent = getFieldComponent(field.type);

  const wrapperClasses = cn(
    'cosmos-field-wrapper',
    isInspectorMode && 'inspector-enabled',
    field.props?.className,
  );

  if (!FieldComponent) {
    return (
      <div
        data-cosmos-id={componentId}
        className={cn(wrapperClasses, 'p-4 border-2 border-red-300 rounded-md bg-red-50')}
      >
        <p className="text-red-600 text-sm">
          Unknown field type: <code className="bg-red-100 px-1 rounded">{field.type}</code>
        </p>
        <p className="text-red-500 text-xs mt-1">Field ID: {field.id}</p>
      </div>
    );
  }

  return (
    <div
      data-cosmos-id={componentId}
      data-field-id={field.id}
      data-field-type={field.type}
      className={wrapperClasses}
    >
      <FieldComponent
        field={field}
        value={formField.value}
        onChange={formField.onChange}
        onBlur={formField.onBlur}
        error={error}
        disabled={field.props?.disabled}
        readonly={field.props?.readonly}
        isInspectorMode={isInspectorMode}
      />
    </div>
  );
};

// Field component interface
interface FieldComponentProps {
  field: CosmosField;
  value: any;
  onChange: (value: any) => void;
  onBlur?: () => void;
  error?: string;
  disabled?: boolean;
  readonly?: boolean;
  isInspectorMode?: boolean;
}

// Input field component
const InputField: React.FC<FieldComponentProps> = ({
  field,
  value,
  onChange,
  onBlur,
  error,
  disabled,
  readonly,
}) => (
  <div className="space-y-1">
    {field.label && (
      <label className="block text-sm font-medium text-gray-700">
        {field.label}
        {field.validation?.some((v) => v.rule === 'required') && (
          <span className="text-red-500 ml-1">*</span>
        )}
      </label>
    )}
    <input
      type={field.props?.type || 'text'}
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      placeholder={field.props?.placeholder}
      disabled={disabled}
      readOnly={readonly}
      min={field.props?.min}
      max={field.props?.max}
      step={field.props?.step}
      pattern={field.props?.pattern}
      autoComplete={field.props?.autocomplete}
      className={cn(
        'block w-full rounded-md border-gray-300 shadow-sm',
        'focus:border-blue-500 focus:ring-blue-500 sm:text-sm',
        error && 'border-red-300 focus:border-red-500 focus:ring-red-500',
        disabled && 'bg-gray-50 text-gray-500 cursor-not-allowed',
        readonly && 'bg-gray-50',
      )}
    />
    {field.description && <p className="text-xs text-gray-500">{field.description}</p>}
    {error && <p className="text-xs text-red-600">{error}</p>}
  </div>
);

// Textarea field component
const TextareaField: React.FC<FieldComponentProps> = ({
  field,
  value,
  onChange,
  onBlur,
  error,
  disabled,
  readonly,
}) => (
  <div className="space-y-1">
    {field.label && (
      <label className="block text-sm font-medium text-gray-700">
        {field.label}
        {field.validation?.some((v) => v.rule === 'required') && (
          <span className="text-red-500 ml-1">*</span>
        )}
      </label>
    )}
    <textarea
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      placeholder={field.props?.placeholder}
      disabled={disabled}
      readOnly={readonly}
      rows={4}
      className={cn(
        'block w-full rounded-md border-gray-300 shadow-sm',
        'focus:border-blue-500 focus:ring-blue-500 sm:text-sm',
        error && 'border-red-300 focus:border-red-500 focus:ring-red-500',
        disabled && 'bg-gray-50 text-gray-500 cursor-not-allowed',
        readonly && 'bg-gray-50',
      )}
    />
    {field.description && <p className="text-xs text-gray-500">{field.description}</p>}
    {error && <p className="text-xs text-red-600">{error}</p>}
  </div>
);

// Select field component
const SelectField: React.FC<FieldComponentProps> = ({
  field,
  value,
  onChange,
  onBlur,
  error,
  disabled,
  readonly,
}) => (
  <div className="space-y-1">
    {field.label && (
      <label className="block text-sm font-medium text-gray-700">
        {field.label}
        {field.validation?.some((v) => v.rule === 'required') && (
          <span className="text-red-500 ml-1">*</span>
        )}
      </label>
    )}
    <select
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      disabled={disabled || readonly}
      className={cn(
        'block w-full rounded-md border-gray-300 shadow-sm',
        'focus:border-blue-500 focus:ring-blue-500 sm:text-sm',
        error && 'border-red-300 focus:border-red-500 focus:ring-red-500',
        disabled && 'bg-gray-50 text-gray-500 cursor-not-allowed',
      )}
    >
      <option value="">{field.props?.placeholder || 'Select an option'}</option>
      {field.props?.options?.map((option) => (
        <option key={option.value} value={option.value} disabled={option.disabled}>
          {option.label}
        </option>
      ))}
    </select>
    {field.description && <p className="text-xs text-gray-500">{field.description}</p>}
    {error && <p className="text-xs text-red-600">{error}</p>}
  </div>
);

// Checkbox field component
const CheckboxField: React.FC<FieldComponentProps> = ({
  field,
  value,
  onChange,
  onBlur,
  error,
  disabled,
  readonly,
}) => (
  <div className="space-y-1">
    <div className="flex items-center">
      <input
        type="checkbox"
        checked={!!value}
        onChange={(e) => onChange(e.target.checked)}
        onBlur={onBlur}
        disabled={disabled || readonly}
        className={cn(
          'h-4 w-4 text-blue-600 border-gray-300 rounded',
          'focus:ring-blue-500 focus:ring-2',
          error && 'border-red-300',
          disabled && 'text-gray-400 cursor-not-allowed',
        )}
      />
      {field.label && (
        <label className="ml-2 block text-sm text-gray-700">
          {field.label}
          {field.validation?.some((v) => v.rule === 'required') && (
            <span className="text-red-500 ml-1">*</span>
          )}
        </label>
      )}
    </div>
    {field.description && <p className="text-xs text-gray-500 ml-6">{field.description}</p>}
    {error && <p className="text-xs text-red-600 ml-6">{error}</p>}
  </div>
);

// Radio field component
const RadioField: React.FC<FieldComponentProps> = ({
  field,
  value,
  onChange,
  onBlur,
  error,
  disabled,
  readonly,
}) => (
  <div className="space-y-1">
    {field.label && (
      <label className="block text-sm font-medium text-gray-700">
        {field.label}
        {field.validation?.some((v) => v.rule === 'required') && (
          <span className="text-red-500 ml-1">*</span>
        )}
      </label>
    )}
    <div className="space-y-2">
      {field.props?.options?.map((option) => (
        <div key={option.value} className="flex items-center">
          <input
            type="radio"
            name={field.name}
            value={option.value}
            checked={value === option.value}
            onChange={(e) => onChange(e.target.value)}
            onBlur={onBlur}
            disabled={disabled || readonly || option.disabled}
            className={cn(
              'h-4 w-4 text-blue-600 border-gray-300',
              'focus:ring-blue-500 focus:ring-2',
              error && 'border-red-300',
              disabled && 'text-gray-400 cursor-not-allowed',
            )}
          />
          <label className="ml-2 block text-sm text-gray-700">{option.label}</label>
        </div>
      ))}
    </div>
    {field.description && <p className="text-xs text-gray-500">{field.description}</p>}
    {error && <p className="text-xs text-red-600">{error}</p>}
  </div>
);

// Number field component
const NumberField: React.FC<FieldComponentProps> = ({
  field,
  value,
  onChange,
  onBlur,
  error,
  disabled,
  readonly,
}) => (
  <div className="space-y-1">
    {field.label && (
      <label className="block text-sm font-medium text-gray-700">
        {field.label}
        {field.validation?.some((v) => v.rule === 'required') && (
          <span className="text-red-500 ml-1">*</span>
        )}
      </label>
    )}
    <input
      type="number"
      value={value || ''}
      onChange={(e) => onChange(e.target.value ? Number(e.target.value) : '')}
      onBlur={onBlur}
      placeholder={field.props?.placeholder}
      disabled={disabled}
      readOnly={readonly}
      min={field.props?.min}
      max={field.props?.max}
      step={field.props?.step}
      className={cn(
        'block w-full rounded-md border-gray-300 shadow-sm',
        'focus:border-blue-500 focus:ring-blue-500 sm:text-sm',
        error && 'border-red-300 focus:border-red-500 focus:ring-red-500',
        disabled && 'bg-gray-50 text-gray-500 cursor-not-allowed',
        readonly && 'bg-gray-50',
      )}
    />
    {field.description && <p className="text-xs text-gray-500">{field.description}</p>}
    {error && <p className="text-xs text-red-600">{error}</p>}
  </div>
);

// Field component registry
const fieldComponents: Record<string, React.FC<FieldComponentProps>> = {
  input: InputField,
  textarea: TextareaField,
  select: SelectField,
  checkbox: CheckboxField,
  radio: RadioField,
  number: NumberField,
  email: (props) => (
    <InputField
      {...props}
      field={{ ...props.field, props: { ...props.field.props, type: 'email' } }}
    />
  ),
  password: (props) => (
    <InputField
      {...props}
      field={{ ...props.field, props: { ...props.field.props, type: 'password' } }}
    />
  ),
  url: (props) => (
    <InputField
      {...props}
      field={{ ...props.field, props: { ...props.field.props, type: 'url' } }}
    />
  ),
  tel: (props) => (
    <InputField
      {...props}
      field={{ ...props.field, props: { ...props.field.props, type: 'tel' } }}
    />
  ),
  date: (props) => (
    <InputField
      {...props}
      field={{ ...props.field, props: { ...props.field.props, type: 'date' } }}
    />
  ),
  datetime: (props) => (
    <InputField
      {...props}
      field={{ ...props.field, props: { ...props.field.props, type: 'datetime-local' } }}
    />
  ),
  time: (props) => (
    <InputField
      {...props}
      field={{ ...props.field, props: { ...props.field.props, type: 'time' } }}
    />
  ),
};

// Get field component by type
const getFieldComponent = (type: string): React.FC<FieldComponentProps> | null => {
  return fieldComponents[type] || null;
};

// Generate validation rules from field configuration
const getValidationRules = (field: CosmosField) => {
  const rules: any = {};

  field.validation?.forEach((validation) => {
    switch (validation.rule) {
      case 'required':
        rules.required = validation.message || 'This field is required';
        break;
      case 'email':
        rules.pattern = {
          value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
          message: validation.message || 'Invalid email address',
        };
        break;
      case 'min':
        rules.min = {
          value: validation.value,
          message: validation.message || `Minimum value is ${validation.value}`,
        };
        break;
      case 'max':
        rules.max = {
          value: validation.value,
          message: validation.message || `Maximum value is ${validation.value}`,
        };
        break;
      case 'minLength':
        rules.minLength = {
          value: validation.value,
          message: validation.message || `Minimum length is ${validation.value}`,
        };
        break;
      case 'maxLength':
        rules.maxLength = {
          value: validation.value,
          message: validation.message || `Maximum length is ${validation.value}`,
        };
        break;
      case 'pattern':
        rules.pattern = {
          value: new RegExp(validation.value),
          message: validation.message || 'Invalid format',
        };
        break;
      default:
        break;
    }
  });

  return rules;
};

export default InspectorField;
