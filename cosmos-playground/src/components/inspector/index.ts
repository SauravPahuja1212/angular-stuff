// Inspector Components
export { InspectorPanel } from './InspectorPanel';
export { HoverHighlight } from './HoverHighlight';
export { SourceMapProvider, useSourceMap, WithSourceMap } from './SourceMapProvider';
export { SchemaBreadcrumb } from './SchemaBreadcrumb';

// Source mapping utilities
export {
  generateFieldPath,
  generateStagePath,
  generateLayoutPath,
  useFieldSourceMap,
  useStageSourceMap,
  useLayoutSourceMap
} from './SourceMapProvider';

// Re-export types for convenience
export type { SourceMap } from '../../types/cosmos';
