import React, { useCallback, useState, useEffect } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { SourceMapProvider, useLayoutSourceMap } from '../../components/inspector';
import { InspectorField } from './InspectorField';
import useEditorStore from '../../stores/editorStore';
import { CosmosSchema, CosmosField, LayoutItem } from '../../types/cosmos';
import { cn } from '../utils';

interface InspectorRendererProps {
  schema: CosmosSchema;
  onSubmit?: (data: any) => void;
  onFieldChange?: (fieldName: string, value: any) => void;
  initialData?: Record<string, any>;
  isInspectorMode?: boolean;
  className?: string;
}

export const InspectorRenderer: React.FC<InspectorRendererProps> = ({
  schema,
  onSubmit,
  onFieldChange,
  initialData = {},
  isInspectorMode = false,
  className,
}) => {
  const [currentStageIndex, setCurrentStageIndex] = useState(0);
  const {} = useEditorStore();

  const form = useForm({
    defaultValues: initialData,
    mode: 'onChange',
  });

  const { watch, handleSubmit } = form;

  // Watch for field changes
  useEffect(() => {
    if (onFieldChange) {
      const subscription = watch((value, { name }) => {
        if (name) {
          onFieldChange(name, value[name]);
        }
      });
      return () => subscription.unsubscribe();
    }
    return undefined;
  }, [watch, onFieldChange]);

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

  // Submit handler
  const onFormSubmit = useCallback(
    (data: any) => {
      if (hasStages && currentStageIndex < stages.length - 1) {
        goToNextStage();
      } else {
        onSubmit?.(data);
      }
    },
    [hasStages, currentStageIndex, stages.length, goToNextStage, onSubmit],
  );

  // Get fields for current stage or all fields
  const getVisibleFields = (): CosmosField[] => {
    if (hasStages && currentStage) {
      return schema.fieldDef.fields.filter((field) => currentStage.fields.includes(field.id));
    }
    return schema.fieldDef.fields;
  };

  // Progress indicator for multi-stage forms
  const renderProgressIndicator = () => {
    if (!hasStages || !schema.stages?.navigation?.showProgress) return null;

    return (
      <div className="mb-6 px-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700">
            Step {currentStageIndex + 1} of {stages.length}
          </span>
          <span className="text-xs text-gray-500">
            {Math.round(((currentStageIndex + 1) / stages.length) * 100)}% Complete
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${((currentStageIndex + 1) / stages.length) * 100}%` }}
          />
        </div>
        {currentStage && (
          <div className="mt-2">
            <h3 className="text-lg font-medium text-gray-900">{currentStage.title}</h3>
            {currentStage.description && (
              <p className="text-sm text-gray-600">{currentStage.description}</p>
            )}
          </div>
        )}
      </div>
    );
  };

  // Stage navigation buttons
  const renderStageNavigation = () => {
    if (!hasStages) return null;

    const showPrevious = currentStageIndex > 0 && currentStage?.navigation?.showPrevious !== false;
    const showNext =
      currentStageIndex < stages.length - 1 && currentStage?.navigation?.showNext !== false;

    return (
      <div className="flex justify-between items-center mt-6 pt-6 border-t border-gray-200">
        {showPrevious ? (
          <button
            type="button"
            onClick={goToPreviousStage}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {currentStage?.navigation?.previousLabel || 'Previous'}
          </button>
        ) : (
          <div />
        )}

        {showNext ? (
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {currentStage?.navigation?.nextLabel || 'Next'}
          </button>
        ) : (
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium text-white bg-green-600 border border-transparent rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            Submit
          </button>
        )}
      </div>
    );
  };

  return (
    <SourceMapProvider>
      <FormProvider {...form}>
        <form
          onSubmit={handleSubmit(onFormSubmit)}
          className={cn('cosmos-inspector-renderer', className)}
        >
          {renderProgressIndicator()}

          <div className="space-y-6">
            <LayoutRenderer
              layout={schema.layout.root}
              fields={getVisibleFields()}
              isInspectorMode={isInspectorMode}
              stageId={currentStage?.id}
            />
          </div>

          {renderStageNavigation()}
        </form>
      </FormProvider>
    </SourceMapProvider>
  );
};

interface LayoutRendererProps {
  layout: LayoutItem;
  fields: CosmosField[];
  isInspectorMode?: boolean;
  stageId?: string;
  layoutPath?: string[];
}

const LayoutRenderer: React.FC<LayoutRendererProps> = ({
  layout,
  fields,
  isInspectorMode = false,
  stageId,
  layoutPath = [],
}) => {
  const currentPath = [...layoutPath, layout.id];
  const layoutComponentId = useLayoutSourceMap(layout.id, currentPath);

  // Get fields for this layout
  const layoutFields = fields.filter((field) => layout.fields?.includes(field.id));

  // Get layout styles based on type
  const getLayoutClasses = () => {
    const base = 'cosmos-layout';

    switch (layout.type) {
      case 'grid':
        return cn(base, 'grid gap-4', {
          'grid-cols-1': !layout.columns || layout.columns === 1,
          'grid-cols-2': layout.columns === 2,
          'grid-cols-3': layout.columns === 3,
          'grid-cols-4': layout.columns === 4,
          'grid-cols-6': layout.columns === 6,
          'grid-cols-12': layout.columns === 12,
        });
      case 'flex':
        return cn(
          base,
          'flex',
          {
            'flex-col': layout.direction === 'column',
            'flex-row': layout.direction !== 'column',
            'justify-start': layout.justify === 'start',
            'justify-end': layout.justify === 'end',
            'justify-center': layout.justify === 'center',
            'justify-between': layout.justify === 'between',
            'justify-around': layout.justify === 'around',
            'justify-evenly': layout.justify === 'evenly',
            'items-start': layout.align === 'start',
            'items-end': layout.align === 'end',
            'items-center': layout.align === 'center',
            'items-stretch': layout.align === 'stretch',
            'items-baseline': layout.align === 'baseline',
            'flex-wrap': layout.wrap,
          },
          `gap-${layout.gap || 4}`,
        );
      case 'stack':
        return cn(base, 'space-y-4');
      case 'columns':
        return cn(base, 'columns-2 gap-4');
      case 'card':
        return cn(base, 'bg-white border border-gray-200 rounded-lg shadow-sm p-6');
      case 'section':
        return cn(base, 'space-y-4');
      default:
        return cn(base, 'space-y-4');
    }
  };

  return (
    <div
      data-cosmos-id={layoutComponentId}
      data-layout-id={layout.id}
      data-layout-type={layout.type}
      className={cn(getLayoutClasses(), layout.className, isInspectorMode && 'inspector-layout')}
      style={layout.style}
    >
      {/* Layout title */}
      {layout.title && (
        <div className="mb-4">
          <h3 className="text-lg font-medium text-gray-900">{layout.title}</h3>
          {layout.description && <p className="text-sm text-gray-600 mt-1">{layout.description}</p>}
        </div>
      )}

      {/* Render fields */}
      {layoutFields.map((field) => {
        const fieldIndex = fields.findIndex((f) => f.id === field.id);
        return (
          <InspectorField
            key={field.id}
            field={field}
            fieldIndex={fieldIndex}
            isInspectorMode={isInspectorMode}
            stageId={stageId}
            layoutId={layout.id}
          />
        );
      })}

      {/* Render child layouts */}
      {layout.children?.map((childLayout) => (
        <LayoutRenderer
          key={childLayout.id}
          layout={childLayout}
          fields={fields}
          isInspectorMode={isInspectorMode}
          stageId={stageId}
          layoutPath={currentPath}
        />
      ))}
    </div>
  );
};

// Enhanced wrapper component that includes inspector features
interface InspectorCosmosRendererProps extends InspectorRendererProps {
  showInspectorUI?: boolean;
}

export const InspectorCosmosRenderer: React.FC<InspectorCosmosRendererProps> = ({
  showInspectorUI = true,
  ...props
}) => {
  const { editorState } = useEditorStore();
  const isInspectorMode = props.isInspectorMode ?? editorState.inspectorMode;

  return (
    <div className="relative">
      {/* Inspector mode indicator */}
      {showInspectorUI && isInspectorMode && (
        <div className="absolute top-0 right-0 z-10 bg-blue-100 text-blue-800 px-2 py-1 rounded-bl text-xs font-medium">
          Inspector Mode
        </div>
      )}

      <InspectorRenderer {...props} isInspectorMode={isInspectorMode} />

      {/* Inspector styles */}
      {isInspectorMode && (
        <style
          dangerouslySetInnerHTML={{
            __html: `
          .cosmos-inspector-renderer .inspector-enabled {
            position: relative;
            transition: all 0.2s ease;
          }

          .cosmos-inspector-renderer .inspector-enabled:hover {
            background-color: rgba(251, 191, 36, 0.1);
            border-radius: 4px;
          }

          .cosmos-inspector-renderer .inspector-layout:hover {
            outline: 1px dashed rgba(251, 191, 36, 0.5);
            outline-offset: 2px;
          }
        `,
          }}
        />
      )}
    </div>
  );
};

export default InspectorCosmosRenderer;
