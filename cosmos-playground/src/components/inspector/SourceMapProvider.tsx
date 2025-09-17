import React, { createContext, useContext, useCallback, useEffect, useMemo, useRef } from 'react';
import useEditorStore from '../../stores/editorStore';
import { SourceMap } from '../../types/cosmos';

interface SourceMapContextValue {
  registerComponent: (componentId: string, sourceMap: SourceMap) => void;
  unregisterComponent: (componentId: string) => void;
  getSourceMap: (componentId: string) => SourceMap | undefined;
  generateComponentId: (fieldId: string, context?: string) => string;
}

const SourceMapContext = createContext<SourceMapContextValue | null>(null);

export const useSourceMap = () => {
  const context = useContext(SourceMapContext);
  if (!context) {
    throw new Error('useSourceMap must be used within a SourceMapProvider');
  }
  return context;
};

interface SourceMapProviderProps {
  children: React.ReactNode;
}

export const SourceMapProvider: React.FC<SourceMapProviderProps> = ({ children }) => {
  const {
    actions: { registerSourceMap, unregisterSourceMap },
  } = useEditorStore();

  const componentIdCache = useRef(new Map<string, string>());

  const generateComponentId = useCallback((fieldId: string, context?: string): string => {
    const key = `${fieldId}${context ? `-${context}` : ''}`;

    if (!componentIdCache.current.has(key)) {
      const timestamp = Date.now();
      const random = Math.random().toString(36).substr(2, 5);
      const id = `cosmos-${fieldId}${context ? `-${context}` : ''}-${timestamp}-${random}`;
      componentIdCache.current.set(key, id);
    }

    return componentIdCache.current.get(key)!;
  }, []);

  const registerComponent = useCallback(
    (componentId: string, sourceMap: SourceMap) => {
      registerSourceMap(componentId, sourceMap);
    },
    [registerSourceMap],
  );

  const unregisterComponent = useCallback(
    (componentId: string) => {
      unregisterSourceMap(componentId);

      // Clear component ID from cache
      const cacheEntry = Array.from(componentIdCache.current.entries()).find(
        ([_, id]) => id === componentId,
      );
      if (cacheEntry) {
        componentIdCache.current.delete(cacheEntry[0]);
      }
    },
    [unregisterSourceMap],
  );

  const getSourceMap = useCallback((componentId: string): SourceMap | undefined => {
    const store = useEditorStore.getState();
    return store.sourceMap.get(componentId);
  }, []);

  // Cleanup cache on unmount
  useEffect(() => {
    return () => {
      componentIdCache.current.clear();
    };
  }, []);

  const contextValue: SourceMapContextValue = {
    registerComponent,
    unregisterComponent,
    getSourceMap,
    generateComponentId,
  };

  return <SourceMapContext.Provider value={contextValue}>{children}</SourceMapContext.Provider>;
};

// Higher-order component for automatic source mapping
interface WithSourceMapProps {
  fieldId: string;
  schemaPath: string;
  file: 'field-def' | 'stages' | 'layout' | 'registry';
  stageId?: string;
  layoutId?: string;
  children: React.ReactNode;
  className?: string;
  context?: string;
}

export const WithSourceMap: React.FC<WithSourceMapProps> = ({
  fieldId,
  schemaPath,
  file,
  stageId,
  layoutId,
  children,
  className,
  context,
}) => {
  const { registerComponent, unregisterComponent, generateComponentId } = useSourceMap();
  const componentId = useMemo(
    () => generateComponentId(fieldId, context),
    [generateComponentId, fieldId, context],
  );

  useEffect(() => {
    const sourceMap: SourceMap = {
      componentId,
      schemaPath,
      file,
      fieldId,
      stageId,
      layoutId,
    };

    registerComponent(componentId, sourceMap);

    return () => {
      unregisterComponent(componentId);
    };
  }, [
    componentId,
    schemaPath,
    file,
    fieldId,
    stageId,
    layoutId,
    registerComponent,
    unregisterComponent,
  ]);

  return (
    <div
      data-cosmos-id={componentId}
      className={className}
      data-field-id={fieldId}
      data-schema-path={schemaPath}
      data-file={file}
    >
      {children}
    </div>
  );
};

// Utility functions for generating schema paths
export const generateFieldPath = (fieldIndex: number, property?: string): string => {
  return property ? `fields.${fieldIndex}.${property}` : `fields.${fieldIndex}`;
};

export const generateStagePath = (stageIndex: number, property?: string): string => {
  return property ? `stages.${stageIndex}.${property}` : `stages.${stageIndex}`;
};

export const generateLayoutPath = (path: string[], property?: string): string => {
  const basePath = path.join('.children.');
  return property ? `${basePath}.${property}` : basePath;
};

// Hook for field components to automatically register themselves
export const useFieldSourceMap = (fieldId: string, fieldIndex: number, property?: string) => {
  const { registerComponent, unregisterComponent, generateComponentId } = useSourceMap();

  const componentId = useMemo(
    () => generateComponentId(fieldId, property || 'field'),
    [generateComponentId, fieldId, property],
  );
  const schemaPath = useMemo(() => generateFieldPath(fieldIndex, property), [fieldIndex, property]);

  useEffect(() => {
    const sourceMap: SourceMap = {
      componentId,
      schemaPath,
      file: 'field-def',
      fieldId,
    };

    registerComponent(componentId, sourceMap);

    return () => {
      unregisterComponent(componentId);
    };
  }, [componentId, schemaPath, fieldId, registerComponent, unregisterComponent]);

  return componentId;
};

// Hook for stage components
export const useStageSourceMap = (stageId: string, stageIndex: number, property?: string) => {
  const { registerComponent, unregisterComponent, generateComponentId } = useSourceMap();

  const componentId = useMemo(
    () => generateComponentId(stageId, property || 'stage'),
    [generateComponentId, stageId, property],
  );
  const schemaPath = useMemo(() => generateStagePath(stageIndex, property), [stageIndex, property]);

  useEffect(() => {
    const sourceMap: SourceMap = {
      componentId,
      schemaPath,
      file: 'stages',
      fieldId: stageId,
      stageId,
    };

    registerComponent(componentId, sourceMap);

    return () => {
      unregisterComponent(componentId);
    };
  }, [componentId, schemaPath, stageId, registerComponent, unregisterComponent]);

  return componentId;
};

// Hook for layout components
export const useLayoutSourceMap = (layoutId: string, layoutPath: string[], property?: string) => {
  const { registerComponent, unregisterComponent, generateComponentId } = useSourceMap();

  const componentId = useMemo(
    () => generateComponentId(layoutId, property || 'layout'),
    [generateComponentId, layoutId, property],
  );
  const schemaPath = useMemo(
    () => generateLayoutPath(layoutPath, property),
    [layoutPath, property],
  );

  useEffect(() => {
    const sourceMap: SourceMap = {
      componentId,
      schemaPath,
      file: 'layout',
      fieldId: layoutId,
      layoutId,
    };

    registerComponent(componentId, sourceMap);

    return () => {
      unregisterComponent(componentId);
    };
  }, [componentId, schemaPath, layoutId, registerComponent, unregisterComponent]);

  return componentId;
};

export default SourceMapProvider;
