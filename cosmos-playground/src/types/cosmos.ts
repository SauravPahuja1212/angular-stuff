/**
 * Core Cosmos Schema Type Definitions
 *
 * These types define the structure of Cosmos JSON schemas that drive the UI engine.
 * They include field definitions, stages, layouts, and registry configurations.
 */

// Base types for common properties
export type CosmosFieldType =
  | 'input'
  | 'textarea'
  | 'select'
  | 'multiselect'
  | 'checkbox'
  | 'radio'
  | 'switch'
  | 'slider'
  | 'date'
  | 'datetime'
  | 'time'
  | 'number'
  | 'email'
  | 'password'
  | 'url'
  | 'tel'
  | 'file'
  | 'image'
  | 'color'
  | 'range'
  | 'rating'
  | 'rich-text'
  | 'code'
  | 'json'
  | 'divider'
  | 'heading'
  | 'text'
  | 'spacer'
  | 'group'
  | 'repeater'
  | 'conditional'
  | 'custom';

export type ValidationRule =
  | 'required'
  | 'email'
  | 'url'
  | 'min'
  | 'max'
  | 'minLength'
  | 'maxLength'
  | 'pattern'
  | 'custom';

export interface ValidationConfig {
  rule: ValidationRule;
  value?: any;
  message?: string;
  customValidator?: string; // Function name or expression
}

export interface ConditionalLogic {
  field: string;
  operator:
    | 'equals'
    | 'not-equals'
    | 'contains'
    | 'greater-than'
    | 'less-than'
    | 'empty'
    | 'not-empty';
  value: any;
  action: 'show' | 'hide' | 'enable' | 'disable' | 'require' | 'optional';
}

// Field Definition Schema
export interface CosmosFieldOption {
  label: string;
  value: any;
  disabled?: boolean;
  description?: string;
  icon?: string;
}

export interface CosmosFieldProps {
  // Common props
  placeholder?: string;
  disabled?: boolean;
  readonly?: boolean;
  autoFocus?: boolean;
  className?: string;
  style?: Record<string, any>;

  // Input-specific props
  type?: string;
  min?: number | string;
  max?: number | string;
  step?: number | string;
  pattern?: string;
  autocomplete?: string;

  // Select/Multi-select props
  options?: CosmosFieldOption[];
  multiple?: boolean;
  searchable?: boolean;
  clearable?: boolean;

  // File upload props
  accept?: string;
  maxFileSize?: number;
  maxFiles?: number;

  // Textarea props
  rows?: number;

  // Rich text props
  toolbar?: string[];
  height?: number;

  // Layout props
  columns?: number;
  span?: number;

  // Custom component props
  componentProps?: Record<string, any>;
}

export interface CosmosField {
  id: string;
  type: CosmosFieldType;
  name: string;
  label?: string;
  description?: string;
  helpText?: string;
  tooltip?: string;
  defaultValue?: any;
  props?: CosmosFieldProps;
  validation?: ValidationConfig[];
  conditional?: ConditionalLogic[];

  // Metadata for editor
  meta?: {
    section?: string;
    order?: number;
    group?: string;
    tags?: string[];
    version?: string;
    author?: string;
    lastModified?: string;
  };
}

export interface CosmosFieldDefinition {
  version: string;
  name: string;
  description?: string;
  fields: CosmosField[];
  meta?: {
    created?: string;
    lastModified?: string;
    author?: string;
    tags?: string[];
  };
}

// Stages Schema (Multi-step forms/wizards)
export interface CosmosStage {
  id: string;
  name: string;
  title: string;
  description?: string;
  fields: string[]; // Field IDs from field-def
  validation?: {
    required?: boolean;
    customValidator?: string;
  };
  navigation?: {
    showPrevious?: boolean;
    showNext?: boolean;
    previousLabel?: string;
    nextLabel?: string;
    allowSkip?: boolean;
  };
  conditional?: ConditionalLogic[];
}

export interface CosmosStages {
  version: string;
  name: string;
  description?: string;
  stages: CosmosStage[];
  navigation?: {
    showProgress?: boolean;
    showStageNumbers?: boolean;
    allowRandomAccess?: boolean;
  };
  meta?: {
    created?: string;
    lastModified?: string;
    author?: string;
  };
}

// Layout Schema
export type LayoutType =
  | 'grid'
  | 'flex'
  | 'stack'
  | 'columns'
  | 'tabs'
  | 'accordion'
  | 'card'
  | 'section';

export interface LayoutBreakpoint {
  sm?: number | string;
  md?: number | string;
  lg?: number | string;
  xl?: number | string;
}

export interface LayoutItem {
  id: string;
  type: LayoutType;
  title?: string;
  description?: string;
  fields?: string[]; // Field IDs
  children?: LayoutItem[]; // Nested layouts

  // Grid layout props
  columns?: number | LayoutBreakpoint;
  gap?: number | string;

  // Flex layout props
  direction?: 'row' | 'column';
  justify?: 'start' | 'end' | 'center' | 'between' | 'around' | 'evenly';
  align?: 'start' | 'end' | 'center' | 'stretch' | 'baseline';
  wrap?: boolean;

  // Positioning
  span?: number | LayoutBreakpoint;
  offset?: number | LayoutBreakpoint;

  // Styling
  className?: string;
  style?: Record<string, any>;

  // Conditional rendering
  conditional?: ConditionalLogic[];

  // Collapsible sections
  collapsible?: boolean;
  defaultCollapsed?: boolean;
}

export interface CosmosLayout {
  version: string;
  name: string;
  description?: string;
  root: LayoutItem;
  breakpoints?: {
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
  theme?: {
    spacing?: Record<string, string>;
    colors?: Record<string, string>;
    typography?: Record<string, any>;
  };
  meta?: {
    created?: string;
    lastModified?: string;
    author?: string;
  };
}

// Registry Schema (Component mapping)
export interface ComponentRegistryItem {
  type: CosmosFieldType;
  component: string; // Component name or import path
  props?: Record<string, any>; // Default props
  validation?: ValidationConfig[];
  category?: string;
  description?: string;
  icon?: string;
  example?: any; // Example configuration
}

export interface CosmosRegistry {
  version: string;
  name: string;
  description?: string;
  components: ComponentRegistryItem[];
  categories?: {
    id: string;
    name: string;
    description?: string;
    icon?: string;
  }[];
  meta?: {
    created?: string;
    lastModified?: string;
    author?: string;
  };
}

// Complete Cosmos Schema
export interface CosmosSchema {
  fieldDef: CosmosFieldDefinition;
  stages?: CosmosStages;
  layout: CosmosLayout;
  registry: CosmosRegistry;
}

// Runtime types for the playground
export interface CosmosProject {
  id: string;
  name: string;
  description?: string;
  schema: CosmosSchema;
  version: string;
  status: 'draft' | 'review' | 'published';
  createdAt: string;
  updatedAt: string;
  author: string;
  collaborators?: string[];
}

// Validation result types
export interface ValidationError {
  path: string; // JSON path like "fields.0.validation.1.rule"
  message: string;
  severity: 'error' | 'warning' | 'info';
  file: 'field-def' | 'stages' | 'layout' | 'registry';
  line?: number;
  column?: number;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationError[];
}

// Editor state types
export interface EditorState {
  activeFile: 'field-def' | 'stages' | 'layout' | 'registry';
  activeTab: 'visual' | 'json';
  selectedField?: string | undefined;
  selectedStage?: string | undefined;
  selectedLayout?: string | undefined;
  inspectorMode: boolean;
  previewMode: 'desktop' | 'tablet' | 'mobile';
}

// User role types
export type UserRole = 'editor' | 'reviewer' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  permissions: string[];
}

// File operation types
export interface FileOperation {
  type: 'save' | 'publish' | 'revert' | 'import' | 'export';
  timestamp: string;
  user: string;
  changes?: any; // JSON diff
  message?: string;
}

// Source mapping for inspector
export interface SourceMap {
  componentId: string; // DOM element ID
  schemaPath: string; // JSON path in schema
  file: 'field-def' | 'stages' | 'layout' | 'registry';
  fieldId?: string;
  stageId?: string;
  layoutId?: string;
}
