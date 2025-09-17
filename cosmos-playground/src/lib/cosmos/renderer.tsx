/**
 * Core Cosmos Rendering Engine
 *
 * This module contains the main rendering logic that transforms Cosmos JSON schemas
 * into React components. It handles field rendering, layout management, validation,
 * and state management using react-hook-form.
 */

import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { useForm, FormProvider, useFormContext, Controller } from 'react-hook-form';
import type {
  CosmosSchema,
  CosmosField,
  CosmosStage,
  LayoutItem,
  CosmosFieldType,
  ConditionalLogic,
} from '@/types/cosmos';

import { useSourceMap, generateFieldPath } from '@/components/inspector';
import { cn } from '@/lib/utils';

// Field component registry
interface FieldComponentProps {
  field: CosmosField;
  value: any;
  onChange: (value: any) => void;
  error?: string;
  disabled?: boolean;
  className?: string;
  sourceMapId?: string;
}

type FieldComponent = React.FC<FieldComponentProps>;

// Default field components
const defaultFieldComponents: Record<CosmosFieldType, FieldComponent> = {
  input: ({ field, value, onChange, error, disabled, className, sourceMapId }) => (
    <div
      className={cn('cosmos-field', className)}
      data-cosmos-id={sourceMapId}
      data-field-id={field.id}
      data-field-type={field.type}
    >
      {field.label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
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
        placeholder={field.props?.placeholder}
        disabled={disabled || field.props?.disabled}
        className={cn(
          'w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
          error && 'border-red-300 focus:border-red-500 focus:ring-red-500',
          field.props?.className,
        )}
        min={field.props?.min}
        max={field.props?.max}
        step={field.props?.step}
        pattern={field.props?.pattern}
        autoComplete={field.props?.autocomplete}
        autoFocus={field.props?.autoFocus}
        readOnly={field.props?.readonly}
      />
      {field.helpText && <p className="mt-1 text-sm text-gray-500">{field.helpText}</p>}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  ),

  textarea: ({ field, value, onChange, error, disabled, className, sourceMapId }) => (
    <div
      className={cn('cosmos-field', className)}
      data-cosmos-id={sourceMapId}
      data-field-id={field.id}
      data-field-type={field.type}
    >
      {field.label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {field.label}
          {field.validation?.some((v) => v.rule === 'required') && (
            <span className="text-red-500 ml-1">*</span>
          )}
        </label>
      )}
      <textarea
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={field.props?.placeholder}
        disabled={disabled || field.props?.disabled}
        rows={field.props?.height ? Math.floor(field.props.height / 24) : 4}
        className={cn(
          'w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-vertical',
          error && 'border-red-300 focus:border-red-500 focus:ring-red-500',
          field.props?.className,
        )}
        autoFocus={field.props?.autoFocus}
        readOnly={field.props?.readonly}
      />
      {field.helpText && <p className="mt-1 text-sm text-gray-500">{field.helpText}</p>}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  ),

  select: ({ field, value, onChange, error, disabled, className, sourceMapId }) => (
    <div className={cn('cosmos-field', className)} data-cosmos-id={sourceMapId}>
      {field.label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {field.label}
          {field.validation?.some((v) => v.rule === 'required') && (
            <span className="text-red-500 ml-1">*</span>
          )}
        </label>
      )}
      <select
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled || field.props?.disabled}
        className={cn(
          'w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
          error && 'border-red-300 focus:border-red-500 focus:ring-red-500',
          field.props?.className,
        )}
        autoFocus={field.props?.autoFocus}
      >
        <option value="">{field.props?.placeholder || 'Select an option...'}</option>
        {field.props?.options?.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
      {field.helpText && <p className="mt-1 text-sm text-gray-500">{field.helpText}</p>}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  ),

  multiselect: ({ field, value, onChange, error, disabled, className, sourceMapId }) => {
    const selectedValues = Array.isArray(value) ? value : [];

    const handleOptionToggle = (optionValue: any) => {
      const newValues = selectedValues.includes(optionValue)
        ? selectedValues.filter((v) => v !== optionValue)
        : [...selectedValues, optionValue];
      onChange(newValues);
    };

    return (
      <div className={cn('cosmos-field', className)} data-cosmos-id={sourceMapId}>
        {field.label && (
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {field.label}
            {field.validation?.some((v) => v.rule === 'required') && (
              <span className="text-red-500 ml-1">*</span>
            )}
          </label>
        )}
        <div className="space-y-2 border border-gray-300 rounded-md p-3 max-h-48 overflow-y-auto">
          {field.props?.options?.map((option) => (
            <label key={option.value} className="flex items-center">
              <input
                type="checkbox"
                checked={selectedValues.includes(option.value)}
                onChange={() => handleOptionToggle(option.value)}
                disabled={disabled || field.props?.disabled || option.disabled}
                className="mr-2 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className={cn('text-sm', option.disabled && 'text-gray-400')}>
                {option.label}
              </span>
            </label>
          ))}
        </div>
        {field.helpText && <p className="mt-1 text-sm text-gray-500">{field.helpText}</p>}
        {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
      </div>
    );
  },

  checkbox: ({ field, value, onChange, error, disabled, className, sourceMapId }) => (
    <div className={cn('cosmos-field', className)} data-cosmos-id={sourceMapId}>
      <label className="flex items-center">
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
          disabled={disabled || field.props?.disabled}
          className="mr-2 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          autoFocus={field.props?.autoFocus}
        />
        <span className="text-sm font-medium text-gray-700">
          {field.label || field.name}
          {field.validation?.some((v) => v.rule === 'required') && (
            <span className="text-red-500 ml-1">*</span>
          )}
        </span>
      </label>
      {field.helpText && <p className="mt-1 text-sm text-gray-500 ml-6">{field.helpText}</p>}
      {error && <p className="mt-1 text-sm text-red-600 ml-6">{error}</p>}
    </div>
  ),

  radio: ({ field, value, onChange, error, disabled, className, sourceMapId }) => (
    <div className={cn('cosmos-field', className)} data-cosmos-id={sourceMapId}>
      {field.label && (
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {field.label}
          {field.validation?.some((v) => v.rule === 'required') && (
            <span className="text-red-500 ml-1">*</span>
          )}
        </label>
      )}
      <div className="space-y-2">
        {field.props?.options?.map((option) => (
          <label key={option.value} className="flex items-center">
            <input
              type="radio"
              name={field.name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              disabled={disabled || field.props?.disabled || option.disabled}
              className="mr-2 border-gray-300 text-blue-600 focus:ring-blue-500"
              autoFocus={field.props?.autoFocus && option.value === field.defaultValue}
            />
            <span className={cn('text-sm', option.disabled && 'text-gray-400')}>
              {option.label}
            </span>
          </label>
        ))}
      </div>
      {field.helpText && <p className="mt-1 text-sm text-gray-500">{field.helpText}</p>}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  ),

  switch: ({ field, value, onChange, error, disabled, className, sourceMapId }) => (
    <div
      className={cn('cosmos-field flex items-center justify-between', className)}
      data-cosmos-id={sourceMapId}
    >
      <div className="flex-1">
        {field.label && (
          <label className="block text-sm font-medium text-gray-700">
            {field.label}
            {field.validation?.some((v) => v.rule === 'required') && (
              <span className="text-red-500 ml-1">*</span>
            )}
          </label>
        )}
        {field.helpText && <p className="text-sm text-gray-500">{field.helpText}</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
      <div className="ml-4">
        <button
          type="button"
          onClick={() => onChange(!value)}
          disabled={disabled || field.props?.disabled}
          className={cn(
            'relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
            value ? 'bg-blue-600' : 'bg-gray-200',
            disabled && 'opacity-50 cursor-not-allowed',
          )}
        >
          <span
            className={cn(
              'inline-block h-4 w-4 transform rounded-full bg-white transition-transform',
              value ? 'translate-x-6' : 'translate-x-1',
            )}
          />
        </button>
      </div>
    </div>
  ),

  // Simplified implementations for remaining field types
  slider: ({ field, value, onChange, error, disabled, className, sourceMapId }) => (
    <div className={cn('cosmos-field', className)} data-cosmos-id={sourceMapId}>
      {field.label && (
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {field.label}: {value || field.defaultValue || field.props?.min || 0}
        </label>
      )}
      <input
        type="range"
        value={value || field.defaultValue || field.props?.min || 0}
        onChange={(e) => onChange(Number(e.target.value))}
        min={field.props?.min || 0}
        max={field.props?.max || 100}
        step={field.props?.step || 1}
        disabled={disabled || field.props?.disabled}
        className="w-full"
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  ),

  date: ({ field, value, onChange, error, disabled, className, sourceMapId }) => (
    <div className={cn('cosmos-field', className)} data-cosmos-id={sourceMapId}>
      {field.label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
      )}
      <input
        type="date"
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled || field.props?.disabled}
        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  ),

  datetime: ({ field, value, onChange, error, disabled, className, sourceMapId }) => (
    <div className={cn('cosmos-field', className)} data-cosmos-id={sourceMapId}>
      {field.label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
      )}
      <input
        type="datetime-local"
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled || field.props?.disabled}
        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  ),

  time: ({ field, value, onChange, error, disabled, className, sourceMapId }) => (
    <div className={cn('cosmos-field', className)} data-cosmos-id={sourceMapId}>
      {field.label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
      )}
      <input
        type="time"
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled || field.props?.disabled}
        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  ),

  number: ({ field, value, onChange, error, disabled, className, sourceMapId }) => (
    <div className={cn('cosmos-field', className)} data-cosmos-id={sourceMapId}>
      {field.label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
      )}
      <input
        type="number"
        value={value || ''}
        onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
        placeholder={field.props?.placeholder}
        disabled={disabled || field.props?.disabled}
        min={field.props?.min}
        max={field.props?.max}
        step={field.props?.step}
        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  ),

  email: (props) =>
    defaultFieldComponents.input({
      ...props,
      field: { ...props.field, props: { ...props.field.props, type: 'email' } },
    }),
  password: (props) =>
    defaultFieldComponents.input({
      ...props,
      field: { ...props.field, props: { ...props.field.props, type: 'password' } },
    }),
  url: (props) =>
    defaultFieldComponents.input({
      ...props,
      field: { ...props.field, props: { ...props.field.props, type: 'url' } },
    }),
  tel: (props) =>
    defaultFieldComponents.input({
      ...props,
      field: { ...props.field, props: { ...props.field.props, type: 'tel' } },
    }),
  color: (props) =>
    defaultFieldComponents.input({
      ...props,
      field: { ...props.field, props: { ...props.field.props, type: 'color' } },
    }),
  range: (props) => defaultFieldComponents.slider(props),

  // Placeholder implementations for complex components
  file: ({ field, onChange, error, disabled, className, sourceMapId }) => (
    <div className={cn('cosmos-field', className)} data-cosmos-id={sourceMapId}>
      {field.label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
      )}
      <input
        type="file"
        onChange={(e) => onChange(e.target.files)}
        disabled={disabled}
        className="w-full"
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  ),

  image: ({ field, onChange, error, disabled, className, sourceMapId }) => (
    <div className={cn('cosmos-field', className)} data-cosmos-id={sourceMapId}>
      {field.label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
      )}
      <input
        type="file"
        accept="image/*"
        onChange={(e) => onChange(e.target.files)}
        disabled={disabled}
        className="w-full"
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  ),

  rating: ({ field, value, onChange, error, disabled, className, sourceMapId }) => (
    <div className={cn('cosmos-field', className)} data-cosmos-id={sourceMapId}>
      {field.label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
      )}
      <div className="flex space-x-1">
        {[1, 2, 3, 4, 5].map((rating) => (
          <button
            key={rating}
            type="button"
            onClick={() => onChange(rating)}
            disabled={disabled}
            className={cn(
              'w-6 h-6 text-yellow-400',
              value >= rating ? 'fill-current' : 'stroke-current fill-none',
            )}
          >
            ★
          </button>
        ))}
      </div>
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  ),

  'rich-text': ({ field, value, onChange, error, disabled, className, sourceMapId }) => (
    <div className={cn('cosmos-field', className)} data-cosmos-id={sourceMapId}>
      {field.label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
      )}
      <textarea
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="w-full px-3 py-2 border border-gray-300 rounded-md min-h-[120px]"
        placeholder="Rich text editor would go here..."
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  ),

  code: ({ field, value, onChange, error, disabled, className, sourceMapId }) => (
    <div className={cn('cosmos-field', className)} data-cosmos-id={sourceMapId}>
      {field.label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
      )}
      <textarea
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="w-full px-3 py-2 border border-gray-300 rounded-md font-mono text-sm min-h-[120px]"
        placeholder="Code editor would go here..."
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  ),

  json: ({ field, value, onChange, error, disabled, className, sourceMapId }) => (
    <div className={cn('cosmos-field', className)} data-cosmos-id={sourceMapId}>
      {field.label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
      )}
      <textarea
        value={typeof value === 'string' ? value : JSON.stringify(value || {}, null, 2)}
        onChange={(e) => {
          try {
            onChange(JSON.parse(e.target.value));
          } catch {
            onChange(e.target.value);
          }
        }}
        disabled={disabled}
        className="w-full px-3 py-2 border border-gray-300 rounded-md font-mono text-sm min-h-[120px]"
        placeholder="{}"
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  ),

  // Layout components
  divider: ({ className, sourceMapId }) => (
    <hr className={cn('my-4 border-gray-200', className)} data-cosmos-id={sourceMapId} />
  ),

  heading: ({ field, className, sourceMapId }) => {
    const HeadingTag =
      `h${Math.min(6, Math.max(1, (field.props as any)?.level || 2))}` as keyof JSX.IntrinsicElements;
    return (
      <HeadingTag
        className={cn('text-lg font-semibold text-gray-900 mb-2', className)}
        data-cosmos-id={sourceMapId}
      >
        {field.label || field.name}
      </HeadingTag>
    );
  },

  text: ({ field, className, sourceMapId }) => (
    <p className={cn('text-gray-700', className)} data-cosmos-id={sourceMapId}>
      {field.label || field.description || field.name}
    </p>
  ),

  spacer: ({ field, className, sourceMapId }) => (
    <div
      className={cn('', className)}
      style={{ height: field.props?.height || 16 }}
      data-cosmos-id={sourceMapId}
    />
  ),

  // Complex components (simplified)
  group: ({ field, className, sourceMapId }) => (
    <fieldset
      className={cn('border border-gray-200 rounded-md p-4', className)}
      data-cosmos-id={sourceMapId}
    >
      {field.label && (
        <legend className="px-2 text-sm font-medium text-gray-700">{field.label}</legend>
      )}
      {field.description && <p className="text-sm text-gray-500 mb-4">{field.description}</p>}
      {/* Group content would be rendered by layout engine */}
    </fieldset>
  ),

  repeater: ({ field, value, className, sourceMapId }) => (
    <div className={cn('space-y-4', className)} data-cosmos-id={sourceMapId}>
      {field.label && (
        <label className="block text-sm font-medium text-gray-700">{field.label}</label>
      )}
      <div className="text-sm text-gray-500">
        Repeater component for {field.name} - {Array.isArray(value) ? value.length : 0} items
      </div>
    </div>
  ),

  conditional: ({ className, sourceMapId }) => (
    <div className={cn('', className)} data-cosmos-id={sourceMapId}>
      {/* Conditional logic would be handled by the renderer */}
    </div>
  ),

  custom: ({ field, className, sourceMapId }) => (
    <div
      className={cn('p-4 border-2 border-dashed border-gray-300 rounded-md text-center', className)}
      data-cosmos-id={sourceMapId}
    >
      <p className="text-gray-500">Custom component: {field.name}</p>
      <p className="text-xs text-gray-400">{field.description}</p>
    </div>
  ),
};

// Inspector-aware field wrapper
interface InspectorFieldRendererProps {
  field: CosmosField;
  fieldIndex: number;
  isInspectorMode?: boolean;
}

const InspectorFieldRenderer: React.FC<InspectorFieldRendererProps> = ({
  field,
  fieldIndex,
  isInspectorMode = false,
}) => {
  if (!isInspectorMode) {
    return <BasicFieldRenderer field={field} fieldIndex={fieldIndex} />;
  }

  const { generateComponentId, registerComponent } = useSourceMap();

  const sourceMapId = useMemo(
    () => generateComponentId(field.id, 'field'),
    [generateComponentId, field.id],
  );

  useEffect(() => {
    registerComponent(sourceMapId, {
      componentId: sourceMapId,
      schemaPath: generateFieldPath(fieldIndex),
      file: 'field-def',
      fieldId: field.id,
    });
  }, [sourceMapId, fieldIndex, field.id, registerComponent]);

  return <BasicFieldRenderer field={field} fieldIndex={fieldIndex} sourceMapId={sourceMapId} />;
};

// Basic field renderer without inspector features
interface BasicFieldRendererProps {
  field: CosmosField;
  fieldIndex: number;
  sourceMapId?: string;
}

const BasicFieldRenderer: React.FC<BasicFieldRendererProps> = ({
  field,
  fieldIndex,
  sourceMapId,
}) => {
  const { control } = useFormContext();

  const defaultSourceMapId = useMemo(() => {
    return sourceMapId || `field-${field.id}-${fieldIndex}`;
  }, [sourceMapId, field.id, fieldIndex]);

  const FieldComponent = defaultFieldComponents[field.type];
  if (!FieldComponent) {
    return (
      <div
        className="p-4 border-2 border-red-300 rounded-md bg-red-50"
        data-cosmos-id={defaultSourceMapId}
      >
        <p className="text-red-600">Unknown field type: {field.type}</p>
      </div>
    );
  }

  return (
    <Controller
      name={field.name}
      control={control}
      defaultValue={field.defaultValue}
      rules={{
        required: field.validation?.some((v) => v.rule === 'required')
          ? 'This field is required'
          : false,
        // Add more validation rules as needed
      }}
      render={({ field: { value, onChange }, fieldState: { error } }) => (
        <FieldComponent
          field={field}
          value={value}
          onChange={onChange}
          error={error?.message || undefined}
          disabled={field.props?.disabled}
          sourceMapId={defaultSourceMapId}
        />
      )}
    />
  );
};

// Main field renderer component
interface FieldRendererProps {
  field: CosmosField;
  fieldIndex: number;
  isInspectorMode?: boolean;
}

const FieldRenderer: React.FC<FieldRendererProps> = (props) => {
  return <InspectorFieldRenderer {...props} />;
};

// Layout renderer component
interface LayoutRendererProps {
  layout: LayoutItem;
  fields: CosmosField[];
  isInspectorMode?: boolean;
}

const LayoutRenderer: React.FC<LayoutRendererProps> = ({
  layout,
  fields,
  isInspectorMode = false,
}) => {
  const fieldsMap = useMemo(() => {
    return new Map(fields.map((field) => [field.id, field]));
  }, [fields]);

  const sourceMapId = `layout-${layout.id}`;

  // Layout-specific styling
  const getLayoutClassName = useCallback((layout: LayoutItem) => {
    const baseClass = 'cosmos-layout';

    switch (layout.type) {
      case 'grid':
        return cn(baseClass, 'grid gap-4', {
          'grid-cols-1': layout.columns === 1,
          'grid-cols-2': layout.columns === 2,
          'grid-cols-3': layout.columns === 3,
          'grid-cols-4': layout.columns === 4,
          'grid-cols-12': layout.columns === 12,
        });
      case 'flex':
        return cn(baseClass, 'flex', {
          'flex-row': layout.direction === 'row',
          'flex-col': layout.direction === 'column',
          'justify-start': layout.justify === 'start',
          'justify-end': layout.justify === 'end',
          'justify-center': layout.justify === 'center',
          'justify-between': layout.justify === 'between',
          'justify-around': layout.justify === 'around',
          'items-start': layout.align === 'start',
          'items-end': layout.align === 'end',
          'items-center': layout.align === 'center',
          'items-stretch': layout.align === 'stretch',
          'flex-wrap': layout.wrap,
        });
      case 'stack':
        return cn(baseClass, 'space-y-4');
      case 'columns':
        return cn(baseClass, 'columns-2');
      case 'card':
        return cn(baseClass, 'bg-white border border-gray-200 rounded-lg p-6 shadow-sm');
      case 'section':
        return cn(baseClass, 'mb-8');
      default:
        return cn(baseClass, 'space-y-4');
    }
  }, []);

  return (
    <div
      className={cn(getLayoutClassName(layout), layout.className)}
      style={layout.style}
      data-cosmos-id={sourceMapId}
    >
      {layout.title && <h3 className="text-lg font-medium text-gray-900 mb-4">{layout.title}</h3>}
      {layout.description && <p className="text-gray-600 mb-4">{layout.description}</p>}

      {/* Render fields */}
      {layout.fields?.map((fieldId, index) => {
        const field = fieldsMap.get(fieldId);
        if (!field) return null;
        return (
          <FieldRenderer
            key={fieldId}
            field={field}
            fieldIndex={index}
            isInspectorMode={isInspectorMode}
          />
        );
      })}

      {/* Render nested layouts */}
      {layout.children?.map((childLayout) => (
        <LayoutRenderer
          key={childLayout.id}
          layout={childLayout}
          fields={fields}
          isInspectorMode={isInspectorMode}
        />
      ))}
    </div>
  );
};

// Stage renderer for multi-step forms
interface StageRendererProps {
  stage: CosmosStage;
  fields: CosmosField[];
  layout?: LayoutItem;
  isActive: boolean;
  isInspectorMode?: boolean;
}

const StageRenderer: React.FC<StageRendererProps> = ({
  stage,
  fields,
  layout,
  isActive,
  isInspectorMode = false,
}) => {
  const fieldsForStage = useMemo(() => {
    return fields.filter((field) => stage.fields.includes(field.id));
  }, [fields, stage.fields]);

  if (!isActive) return null;

  return (
    <div className="cosmos-stage" data-cosmos-id={`stage-${stage.id}`}>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">{stage.title}</h2>
        {stage.description && <p className="mt-2 text-gray-600">{stage.description}</p>}
      </div>

      {layout ? (
        <LayoutRenderer layout={layout} fields={fieldsForStage} isInspectorMode={isInspectorMode} />
      ) : (
        <div className="space-y-6">
          {fieldsForStage.map((field, index) => (
            <FieldRenderer
              key={field.id}
              field={field}
              fieldIndex={index}
              isInspectorMode={isInspectorMode}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// Main Cosmos Renderer component
export interface CosmosRendererProps {
  schema: CosmosSchema;
  onSubmit?: (data: any) => void;
  onFieldChange?: (fieldName: string, value: any) => void;
  initialData?: any;
  isInspectorMode?: boolean;
  className?: string;
}

export const CosmosRenderer: React.FC<CosmosRendererProps> = ({
  schema,
  onSubmit,
  onFieldChange,
  initialData = {},
  isInspectorMode = false,
  className,
}) => {
  const [currentStageIndex, setCurrentStageIndex] = useState(0);
  const form = useForm({
    defaultValues: initialData,
    mode: 'onChange',
  });

  const { watch, handleSubmit, formState } = form;
  watch();

  // Handle field changes
  useEffect(() => {
    if (onFieldChange) {
      const subscription = form.watch((value, { name }) => {
        if (name) {
          onFieldChange(name, value[name]);
        }
      });
      return () => subscription.unsubscribe();
    }
    return undefined;
  }, [form, onFieldChange]);

  // Reset form when initialData changes
  useEffect(() => {
    form.reset(initialData);
  }, [form, initialData]);

  // Multi-stage navigation
  const stages = schema.stages?.stages || [];
  const hasStages = stages.length > 0;
  const currentStage = stages[currentStageIndex];

  const goToNextStage = useCallback(() => {
    if (currentStageIndex < stages.length - 1) {
      setCurrentStageIndex((prev) => prev + 1);
    }
  }, [currentStageIndex, stages.length]);

  const goToPreviousStage = useCallback(() => {
    if (currentStageIndex > 0) {
      setCurrentStageIndex((prev) => prev - 1);
    }
  }, [currentStageIndex]);

  const goToStage = useCallback(
    (index: number) => {
      if (index >= 0 && index < stages.length) {
        setCurrentStageIndex(index);
      }
    },
    [stages.length],
  );

  // Submit handler
  const onFormSubmit = useCallback(
    (data: any) => {
      if (hasStages && currentStageIndex < stages.length - 1) {
        // Multi-stage form - go to next stage
        goToNextStage();
      } else {
        // Single form or last stage - submit
        onSubmit?.(data);
      }
    },
    [hasStages, currentStageIndex, stages.length, goToNextStage, onSubmit],
  );

  // Render progress indicator for multi-stage forms
  const renderProgressIndicator = () => {
    if (!hasStages || !schema.stages?.navigation?.showProgress) return null;

    return (
      <div className="mb-8">
        <div className="flex items-center justify-between">
          {stages.map((stage, index) => (
            <div
              key={stage.id}
              className={cn('flex items-center', index < stages.length - 1 && 'flex-1')}
            >
              <div
                className={cn(
                  'flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium',
                  index === currentStageIndex
                    ? 'bg-blue-600 text-white'
                    : index < currentStageIndex
                      ? 'bg-green-500 text-white'
                      : 'bg-gray-200 text-gray-600',
                )}
                onClick={() => schema.stages?.navigation?.allowRandomAccess && goToStage(index)}
                role={schema.stages?.navigation?.allowRandomAccess ? 'button' : undefined}
              >
                {schema.stages?.navigation?.showStageNumbers ? index + 1 : '●'}
              </div>
              {schema.stages?.navigation?.showStageNumbers && (
                <span className="ml-2 text-sm text-gray-600">{stage.name}</span>
              )}
              {index < stages.length - 1 && (
                <div className="flex-1 mx-4 h-0.5 bg-gray-200">
                  <div
                    className={cn(
                      'h-full transition-all duration-300',
                      index < currentStageIndex ? 'bg-green-500' : 'bg-gray-200',
                    )}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  // Render navigation buttons for multi-stage forms
  const renderNavigation = () => {
    if (!hasStages) return null;

    const stage = currentStage;
    const showPrevious = stage?.navigation?.showPrevious !== false && currentStageIndex > 0;
    const showNext = stage?.navigation?.showNext !== false;
    const isLastStage = currentStageIndex === stages.length - 1;

    return (
      <div className="flex justify-between mt-8 pt-6 border-t border-gray-200">
        <div>
          {showPrevious && (
            <button
              type="button"
              onClick={goToPreviousStage}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              {stage?.navigation?.previousLabel || 'Previous'}
            </button>
          )}
        </div>
        <div>
          {showNext && (
            <button
              type="submit"
              disabled={formState.isSubmitting}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {formState.isSubmitting
                ? 'Loading...'
                : isLastStage
                  ? 'Submit'
                  : stage?.navigation?.nextLabel || 'Next'}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className={cn('cosmos-renderer', className)}>
      <FormProvider {...form}>
        <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-6">
          {renderProgressIndicator()}

          {hasStages ? (
            // Multi-stage form
            stages.map((stage, index) => (
              <StageRenderer
                key={stage.id}
                stage={stage}
                fields={schema.fieldDef.fields}
                layout={schema.layout.root}
                isActive={index === currentStageIndex}
                isInspectorMode={isInspectorMode}
              />
            ))
          ) : (
            // Single form
            <LayoutRenderer
              layout={schema.layout.root}
              fields={schema.fieldDef.fields}
              isInspectorMode={isInspectorMode}
            />
          )}

          {hasStages ? (
            renderNavigation()
          ) : (
            <div className="flex justify-end pt-6 border-t border-gray-200">
              <button
                type="submit"
                disabled={formState.isSubmitting}
                className="px-6 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {formState.isSubmitting ? 'Submitting...' : 'Submit'}
              </button>
            </div>
          )}
        </form>
      </FormProvider>
    </div>
  );
};

// Export field components for customization
export { defaultFieldComponents, FieldRenderer, LayoutRenderer };

// Utility function to register custom field components
export const registerFieldComponent = (type: CosmosFieldType, component: FieldComponent) => {
  defaultFieldComponents[type] = component;
};

// Utility function to validate field data against schema
export const validateFieldValue = (field: CosmosField, value: any): string | null => {
  if (!field.validation) return null;

  for (const validation of field.validation) {
    switch (validation.rule) {
      case 'required':
        if (value === null || value === undefined || value === '') {
          return validation.message || 'This field is required';
        }
        break;
      case 'email':
        if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          return validation.message || 'Please enter a valid email address';
        }
        break;
      case 'url':
        if (value && !/^https?:\/\/.+/.test(value)) {
          return validation.message || 'Please enter a valid URL';
        }
        break;
      case 'min':
        if (typeof value === 'number' && value < validation.value) {
          return validation.message || `Value must be at least ${validation.value}`;
        }
        break;
      case 'max':
        if (typeof value === 'number' && value > validation.value) {
          return validation.message || `Value must be at most ${validation.value}`;
        }
        break;
      case 'minLength':
        if (typeof value === 'string' && value.length < validation.value) {
          return validation.message || `Must be at least ${validation.value} characters`;
        }
        break;
      case 'maxLength':
        if (typeof value === 'string' && value.length > validation.value) {
          return validation.message || `Must be at most ${validation.value} characters`;
        }
        break;
      case 'pattern':
        if (value && !new RegExp(validation.value).test(value)) {
          return validation.message || 'Invalid format';
        }
        break;
      case 'custom':
        // Custom validation would need to be implemented based on the customValidator
        break;
    }
  }

  return null;
};

// Utility function to evaluate conditional logic
export const evaluateConditional = (condition: ConditionalLogic, formData: any): boolean => {
  const fieldValue = formData[condition.field];

  switch (condition.operator) {
    case 'equals':
      return fieldValue === condition.value;
    case 'not-equals':
      return fieldValue !== condition.value;
    case 'contains':
      return Array.isArray(fieldValue)
        ? fieldValue.includes(condition.value)
        : String(fieldValue).includes(String(condition.value));
    case 'greater-than':
      return Number(fieldValue) > Number(condition.value);
    case 'less-than':
      return Number(fieldValue) < Number(condition.value);
    case 'empty':
      return (
        !fieldValue || fieldValue === '' || (Array.isArray(fieldValue) && fieldValue.length === 0)
      );
    case 'not-empty':
      return (
        fieldValue && fieldValue !== '' && (!Array.isArray(fieldValue) || fieldValue.length > 0)
      );
    default:
      return false;
  }
};
