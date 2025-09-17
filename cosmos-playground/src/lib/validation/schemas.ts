/**
 * Zod validation schemas for Cosmos JSON schemas
 *
 * These schemas provide runtime validation for all Cosmos configuration files,
 * ensuring data integrity and providing detailed error messages for the editor.
 */

import { z } from 'zod';

// Base validation schemas
export const CosmosFieldTypeSchema = z.enum([
  'input',
  'textarea',
  'select',
  'multiselect',
  'checkbox',
  'radio',
  'switch',
  'slider',
  'date',
  'datetime',
  'time',
  'number',
  'email',
  'password',
  'url',
  'tel',
  'file',
  'image',
  'color',
  'range',
  'rating',
  'rich-text',
  'code',
  'json',
  'divider',
  'heading',
  'text',
  'spacer',
  'group',
  'repeater',
  'conditional',
  'custom',
]);

export const ValidationRuleSchema = z.enum([
  'required',
  'email',
  'url',
  'min',
  'max',
  'minLength',
  'maxLength',
  'pattern',
  'custom',
]);

export const ValidationConfigSchema = z.object({
  rule: ValidationRuleSchema,
  value: z.any().optional(),
  message: z.string().optional(),
  customValidator: z.string().optional(),
});

export const ConditionalLogicSchema = z.object({
  field: z.string().min(1),
  operator: z.enum([
    'equals',
    'not-equals',
    'contains',
    'greater-than',
    'less-than',
    'empty',
    'not-empty',
  ]),
  value: z.any(),
  action: z.enum(['show', 'hide', 'enable', 'disable', 'require', 'optional']),
});

// Field Option Schema
export const CosmosFieldOptionSchema = z.object({
  label: z.string().min(1),
  value: z.any(),
  disabled: z.boolean().optional(),
  description: z.string().optional(),
  icon: z.string().optional(),
});

// Layout Breakpoint Schema
export const LayoutBreakpointSchema = z.object({
  sm: z.union([z.number(), z.string()]).optional(),
  md: z.union([z.number(), z.string()]).optional(),
  lg: z.union([z.number(), z.string()]).optional(),
  xl: z.union([z.number(), z.string()]).optional(),
});

// Field Props Schema
export const CosmosFieldPropsSchema = z.object({
  // Common props
  placeholder: z.string().optional(),
  disabled: z.boolean().optional(),
  readonly: z.boolean().optional(),
  autoFocus: z.boolean().optional(),
  className: z.string().optional(),
  style: z.record(z.any()).optional(),

  // Input-specific props
  type: z.string().optional(),
  min: z.union([z.number(), z.string()]).optional(),
  max: z.union([z.number(), z.string()]).optional(),
  step: z.union([z.number(), z.string()]).optional(),
  pattern: z.string().optional(),
  autocomplete: z.string().optional(),

  // Select/Multi-select props
  options: z.array(CosmosFieldOptionSchema).optional(),
  multiple: z.boolean().optional(),
  searchable: z.boolean().optional(),
  clearable: z.boolean().optional(),

  // File upload props
  accept: z.string().optional(),
  maxFileSize: z.number().optional(),
  maxFiles: z.number().optional(),

  // Rich text props
  toolbar: z.array(z.string()).optional(),
  height: z.number().optional(),

  // Layout props
  columns: z.number().optional(),
  span: z.number().optional(),

  // Custom component props
  componentProps: z.record(z.any()).optional(),
});

// Field Metadata Schema
export const FieldMetaSchema = z.object({
  section: z.string().optional(),
  order: z.number().optional(),
  group: z.string().optional(),
  tags: z.array(z.string()).optional(),
  version: z.string().optional(),
  author: z.string().optional(),
  lastModified: z.string().optional(),
});

// Main Field Schema
export const CosmosFieldSchema = z.object({
  id: z
    .string()
    .min(1)
    .regex(
      /^[a-zA-Z0-9_-]+$/,
      'Field ID must contain only letters, numbers, underscores, and hyphens',
    ),
  type: CosmosFieldTypeSchema,
  name: z.string().min(1),
  label: z.string().optional(),
  description: z.string().optional(),
  helpText: z.string().optional(),
  tooltip: z.string().optional(),
  defaultValue: z.any().optional(),
  props: CosmosFieldPropsSchema.optional(),
  validation: z.array(ValidationConfigSchema).optional(),
  conditional: z.array(ConditionalLogicSchema).optional(),
  meta: FieldMetaSchema.optional(),
});

// Field Definition Schema
export const CosmosFieldDefinitionSchema = z
  .object({
    version: z.string().regex(/^\d+\.\d+\.\d+$/, 'Version must be in semver format (e.g., 1.0.0)'),
    name: z.string().min(1),
    description: z.string().optional(),
    fields: z.array(CosmosFieldSchema).min(1, 'At least one field is required'),
    meta: z
      .object({
        created: z.string().optional(),
        lastModified: z.string().optional(),
        author: z.string().optional(),
        tags: z.array(z.string()).optional(),
      })
      .optional(),
  })
  .refine(
    (data) => {
      // Ensure field IDs are unique
      const fieldIds = data.fields.map((f) => f.id);
      return new Set(fieldIds).size === fieldIds.length;
    },
    {
      message: 'Field IDs must be unique',
      path: ['fields'],
    },
  );

// Stage Schema
export const CosmosStageSchema = z.object({
  id: z
    .string()
    .min(1)
    .regex(
      /^[a-zA-Z0-9_-]+$/,
      'Stage ID must contain only letters, numbers, underscores, and hyphens',
    ),
  name: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  fields: z.array(z.string().min(1)).min(1, 'At least one field is required per stage'),
  validation: z
    .object({
      required: z.boolean().optional(),
      customValidator: z.string().optional(),
    })
    .optional(),
  navigation: z
    .object({
      showPrevious: z.boolean().optional(),
      showNext: z.boolean().optional(),
      previousLabel: z.string().optional(),
      nextLabel: z.string().optional(),
      allowSkip: z.boolean().optional(),
    })
    .optional(),
  conditional: z.array(ConditionalLogicSchema).optional(),
});

// Stages Schema
export const CosmosStagesSchema = z
  .object({
    version: z.string().regex(/^\d+\.\d+\.\d+$/, 'Version must be in semver format'),
    name: z.string().min(1),
    description: z.string().optional(),
    stages: z.array(CosmosStageSchema).min(1, 'At least one stage is required'),
    navigation: z
      .object({
        showProgress: z.boolean().optional(),
        showStageNumbers: z.boolean().optional(),
        allowRandomAccess: z.boolean().optional(),
      })
      .optional(),
    meta: z
      .object({
        created: z.string().optional(),
        lastModified: z.string().optional(),
        author: z.string().optional(),
      })
      .optional(),
  })
  .refine(
    (data) => {
      // Ensure stage IDs are unique
      const stageIds = data.stages.map((s) => s.id);
      return new Set(stageIds).size === stageIds.length;
    },
    {
      message: 'Stage IDs must be unique',
      path: ['stages'],
    },
  );

// Layout Schema
export const LayoutTypeSchema = z.enum([
  'grid',
  'flex',
  'stack',
  'columns',
  'tabs',
  'accordion',
  'card',
  'section',
]);

export const LayoutItemSchema: z.ZodType<any> = z.lazy(() =>
  z
    .object({
      id: z
        .string()
        .min(1)
        .regex(
          /^[a-zA-Z0-9_-]+$/,
          'Layout ID must contain only letters, numbers, underscores, and hyphens',
        ),
      type: LayoutTypeSchema,
      title: z.string().optional(),
      description: z.string().optional(),
      fields: z.array(z.string().min(1)).optional(),
      children: z.array(LayoutItemSchema).optional(),

      // Grid layout props
      columns: z.union([z.number().min(1).max(12), LayoutBreakpointSchema]).optional(),
      gap: z.union([z.number(), z.string()]).optional(),

      // Flex layout props
      direction: z.enum(['row', 'column']).optional(),
      justify: z.enum(['start', 'end', 'center', 'between', 'around', 'evenly']).optional(),
      align: z.enum(['start', 'end', 'center', 'stretch', 'baseline']).optional(),
      wrap: z.boolean().optional(),

      // Positioning
      span: z.union([z.number().min(1).max(12), LayoutBreakpointSchema]).optional(),
      offset: z.union([z.number().min(0).max(11), LayoutBreakpointSchema]).optional(),

      // Styling
      className: z.string().optional(),
      style: z.record(z.any()).optional(),

      // Conditional rendering
      conditional: z.array(ConditionalLogicSchema).optional(),

      // Collapsible sections
      collapsible: z.boolean().optional(),
      defaultCollapsed: z.boolean().optional(),
    })
    .refine(
      (data) => {
        // Ensure layout has either fields or children, but not both
        const hasFields = data.fields && data.fields.length > 0;
        const hasChildren = data.children && data.children.length > 0;

        if (hasFields && hasChildren) {
          return false;
        }

        // Non-container types should have fields
        const containerTypes = ['group', 'section', 'card', 'tabs', 'accordion'];
        if (!containerTypes.includes(data.type) && !hasFields) {
          return false;
        }

        return true;
      },
      {
        message:
          'Layout items must have either fields OR children, not both. Non-container types must have fields.',
        path: ['fields', 'children'],
      },
    ),
);

export const CosmosLayoutSchema = z.object({
  version: z.string().regex(/^\d+\.\d+\.\d+$/, 'Version must be in semver format'),
  name: z.string().min(1),
  description: z.string().optional(),
  root: LayoutItemSchema,
  breakpoints: z
    .object({
      sm: z.number().min(1),
      md: z.number().min(1),
      lg: z.number().min(1),
      xl: z.number().min(1),
    })
    .optional()
    .refine(
      (data) => {
        if (!data) return true;
        return data.sm < data.md && data.md < data.lg && data.lg < data.xl;
      },
      {
        message: 'Breakpoints must be in ascending order: sm < md < lg < xl',
      },
    ),
  theme: z
    .object({
      spacing: z.record(z.string()).optional(),
      colors: z.record(z.string()).optional(),
      typography: z.record(z.any()).optional(),
    })
    .optional(),
  meta: z
    .object({
      created: z.string().optional(),
      lastModified: z.string().optional(),
      author: z.string().optional(),
    })
    .optional(),
});

// Registry Schema
export const ComponentRegistryItemSchema = z.object({
  type: CosmosFieldTypeSchema,
  component: z.string().min(1),
  props: z.record(z.any()).optional(),
  validation: z.array(ValidationConfigSchema).optional(),
  category: z.string().optional(),
  description: z.string().optional(),
  icon: z.string().optional(),
  example: z.any().optional(),
});

export const CosmosRegistrySchema = z
  .object({
    version: z.string().regex(/^\d+\.\d+\.\d+$/, 'Version must be in semver format'),
    name: z.string().min(1),
    description: z.string().optional(),
    components: z.array(ComponentRegistryItemSchema).min(1, 'At least one component is required'),
    categories: z
      .array(
        z.object({
          id: z.string().min(1),
          name: z.string().min(1),
          description: z.string().optional(),
          icon: z.string().optional(),
        }),
      )
      .optional(),
    meta: z
      .object({
        created: z.string().optional(),
        lastModified: z.string().optional(),
        author: z.string().optional(),
      })
      .optional(),
  })
  .refine(
    (data) => {
      // Ensure component types are unique
      const componentTypes = data.components.map((c) => c.type);
      return new Set(componentTypes).size === componentTypes.length;
    },
    {
      message: 'Component types must be unique in registry',
      path: ['components'],
    },
  );

// Complete Schema
export const CosmosSchemaSchema = z
  .object({
    fieldDef: CosmosFieldDefinitionSchema,
    stages: CosmosStagesSchema.optional(),
    layout: CosmosLayoutSchema,
    registry: CosmosRegistrySchema,
  })
  .refine(
    (data) => {
      // Cross-validation: ensure all field IDs in stages exist in fieldDef
      if (data.stages) {
        const fieldIds = new Set(data.fieldDef.fields.map((f) => f.id));
        const stageFieldIds = data.stages.stages.flatMap((s) => s.fields);
        const missingFields = stageFieldIds.filter((id) => !fieldIds.has(id));

        if (missingFields.length > 0) {
          return false;
        }
      }

      // Cross-validation: ensure all field IDs in layout exist in fieldDef
      const fieldIds = new Set(data.fieldDef.fields.map((f) => f.id));
      const layoutFieldIds = extractFieldIdsFromLayout(data.layout.root);
      const missingLayoutFields = layoutFieldIds.filter((id) => !fieldIds.has(id));

      return missingLayoutFields.length === 0;
    },
    {
      message: 'All field IDs referenced in stages and layout must exist in field definitions',
    },
  );

// Project Schema
export const CosmosProjectSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  schema: CosmosSchemaSchema,
  version: z.string().regex(/^\d+\.\d+\.\d+$/, 'Version must be in semver format'),
  status: z.enum(['draft', 'review', 'published']),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  author: z.string().min(1),
  collaborators: z.array(z.string()).optional(),
});

// Validation Error Schema
export const ValidationErrorSchema = z.object({
  path: z.string().min(1),
  message: z.string().min(1),
  severity: z.enum(['error', 'warning', 'info']),
  file: z.enum(['field-def', 'stages', 'layout', 'registry']),
  line: z.number().optional(),
  column: z.number().optional(),
});

export const ValidationResultSchema = z.object({
  valid: z.boolean(),
  errors: z.array(ValidationErrorSchema),
  warnings: z.array(ValidationErrorSchema),
});

// Helper function to extract field IDs from layout recursively
function extractFieldIdsFromLayout(layout: any): string[] {
  const fieldIds: string[] = [];

  if (layout.fields) {
    fieldIds.push(...layout.fields);
  }

  if (layout.children) {
    for (const child of layout.children) {
      fieldIds.push(...extractFieldIdsFromLayout(child));
    }
  }

  return fieldIds;
}

// Validation utilities
export const validateCosmosSchema = (schema: unknown) => {
  return CosmosSchemaSchema.safeParse(schema);
};

export const validateFieldDefinition = (fieldDef: unknown) => {
  return CosmosFieldDefinitionSchema.safeParse(fieldDef);
};

export const validateStages = (stages: unknown) => {
  return CosmosStagesSchema.safeParse(stages);
};

export const validateLayout = (layout: unknown) => {
  return CosmosLayoutSchema.safeParse(layout);
};

export const validateRegistry = (registry: unknown) => {
  return CosmosRegistrySchema.safeParse(registry);
};

// Transform Zod errors to our ValidationError format
export const transformZodErrors = (
  zodResult: z.SafeParseError<any>,
  file: 'field-def' | 'stages' | 'layout' | 'registry',
) => {
  return zodResult.error.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
    severity: 'error' as const,
    file,
    line: undefined,
    column: undefined,
  }));
};
