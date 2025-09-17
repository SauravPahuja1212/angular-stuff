/**
 * Zustand store for managing editor state, schema data, and UI interactions
 *
 * This store handles:
 * - Current schema data (field-def, stages, layout, registry)
 * - Editor UI state (active tabs, panels, selections)
 * - Validation results and error states
 * - Undo/redo functionality
 * - File operations and persistence
 */

import { create } from 'zustand';
import { devtools, subscribeWithSelector } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { enableMapSet } from 'immer';

import type {
  CosmosSchema,
  CosmosProject,
  ValidationResult,
  EditorState,
  SourceMap,
  UserRole,
} from '../types/cosmos';
import { defaultSampleSchema, getSampleByType } from '../lib/sampleData';

// Enable Immer MapSet plugin for Map and Set support
enableMapSet();

// History entry for undo/redo
interface HistoryEntry {
  timestamp: number;
  schema: CosmosSchema;
  message?: string;
}

// Editor store state
interface EditorStoreState {
  // Project data
  currentProject: CosmosProject | null;
  schema: CosmosSchema | null;
  originalSchema: CosmosSchema | null; // For detecting changes

  // Editor state
  editorState: EditorState;

  // Validation
  validationResult: ValidationResult | null;
  isValidating: boolean;

  // History for undo/redo
  history: HistoryEntry[];
  historyIndex: number;
  maxHistorySize: number;

  // File operations
  isDirty: boolean; // Has unsaved changes
  isSaving: boolean;
  isLoading: boolean;
  lastSaved: string | null;

  // Inspector mode
  sourceMap: Map<string, SourceMap>;
  hoveredComponent: string | null;
  selectedComponent: string | null;

  // UI state
  panels: {
    editor: boolean;
    preview: boolean;
    inspector: boolean;
    validation: boolean;
    files: boolean;
  };

  // User and permissions
  currentUser: { id: string; name: string; role: UserRole } | null;
  canEdit: boolean;
  canPublish: boolean;

  // Error handling
  error: string | null;

  // Actions
  actions: {
    // Project management
    loadProject: (project: CosmosProject) => void;
    createNewProject: (name: string, description?: string) => void;
    clearProject: () => void;

    // Schema editing
    updateSchema: (updates: Partial<CosmosSchema>, message?: string) => void;
    updateFieldDef: (fieldDef: any) => void;
    updateStages: (stages: any) => void;
    updateLayout: (layout: any) => void;
    updateRegistry: (registry: any) => void;

    // Field operations
    addField: (field: any) => void;
    updateField: (fieldId: string, updates: any) => void;
    removeField: (fieldId: string) => void;
    duplicateField: (fieldId: string) => void;
    reorderFields: (fieldIds: string[]) => void;

    // Stage operations
    addStage: (stage: any) => void;
    updateStage: (stageId: string, updates: any) => void;
    removeStage: (stageId: string) => void;
    reorderStages: (stageIds: string[]) => void;

    // Editor state
    setActiveFile: (file: EditorState['activeFile']) => void;
    setActiveTab: (tab: EditorState['activeTab']) => void;
    setSelectedField: (fieldId: string | undefined) => void;
    setSelectedStage: (stageId: string | undefined) => void;
    setSelectedLayout: (layoutId: string | undefined) => void;
    toggleInspectorMode: () => void;
    setPreviewMode: (mode: EditorState['previewMode']) => void;

    // Validation
    validateSchema: () => Promise<ValidationResult>;
    clearValidation: () => void;

    // History
    undo: () => void;
    redo: () => void;
    canUndo: () => boolean;
    canRedo: () => boolean;
    clearHistory: () => void;

    // Inspector
    registerSourceMap: (componentId: string, sourceMap: SourceMap) => void;
    unregisterSourceMap: (componentId: string) => void;
    setHoveredComponent: (componentId: string | null) => void;
    setSelectedComponent: (componentId: string | null) => void;
    jumpToSource: (componentId: string) => void;

    // UI state
    togglePanel: (panel: keyof EditorStoreState['panels']) => void;
    setPanelOpen: (panel: keyof EditorStoreState['panels'], open: boolean) => void;

    // File operations
    saveProject: () => Promise<void>;
    publishProject: () => Promise<void>;
    revertChanges: () => void;
    exportSchema: (format: 'json' | 'typescript') => string;
    importSchema: (schemaData: string, format: 'json') => void;

    // Error handling
    setError: (error: string | null) => void;
    clearError: () => void;

    // User management
    setUser: (user: { id: string; name: string; role: UserRole }) => void;
  };
}

const useEditorStore = create<EditorStoreState>()(
  devtools(
    subscribeWithSelector(
      immer((set, get) => ({
        // Initial state
        currentProject: null,
        schema: null,
        originalSchema: null,

        editorState: {
          activeFile: 'field-def',
          activeTab: 'visual',
          selectedField: undefined,
          selectedStage: undefined,
          selectedLayout: undefined,
          inspectorMode: false,
          previewMode: 'desktop',
        },

        validationResult: null,
        isValidating: false,

        history: [],
        historyIndex: -1,
        maxHistorySize: 50,

        isDirty: false,
        isSaving: false,
        isLoading: false,
        lastSaved: null,

        sourceMap: new Map(),
        hoveredComponent: null,
        selectedComponent: null,

        panels: {
          editor: true,
          preview: true,
          inspector: false,
          validation: false,
          files: true,
        },

        currentUser: null,
        canEdit: false,
        canPublish: false,

        error: null,

        actions: {
          // Project management
          loadProject: (project) => {
            set((state) => {
              state.currentProject = project;
              state.schema = project.schema;
              state.originalSchema = structuredClone(project.schema);
              state.isDirty = false;
              state.lastSaved = project.updatedAt;
              state.error = null;

              // Reset editor state
              state.editorState.selectedField = undefined;
              state.editorState.selectedStage = undefined;
              state.editorState.selectedLayout = undefined;

              // Clear history
              state.history = [];
              state.historyIndex = -1;
            });
          },

          createNewProject: (name, description) => {
            // Determine which sample to use based on name
            let schema = defaultSampleSchema;

            if (name.toLowerCase().includes('contact')) {
              const sample = getSampleByType('contact');
              schema = sample.schema;
            } else if (name.toLowerCase().includes('survey')) {
              const sample = getSampleByType('survey');
              schema = sample.schema;
            } else if (name.toLowerCase().includes('registration')) {
              const sample = getSampleByType('registration');
              schema = sample.schema;
            }

            // Update schema metadata to match project
            schema.fieldDef.name = name;
            schema.fieldDef.description = description || 'A new Cosmos form';

            const newProject: CosmosProject = {
              id: `project_${Date.now()}`,
              name,
              description: description || undefined,
              version: '1.0.0',
              status: 'draft',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              author: get().currentUser?.name || 'Demo User',
              schema,
            };

            get().actions.loadProject(newProject);
          },

          clearProject: () => {
            set((state) => {
              state.currentProject = null;
              state.schema = null;
              state.originalSchema = null;
              state.isDirty = false;
              state.validationResult = null;
              state.history = [];
              state.historyIndex = -1;
              state.sourceMap.clear();
              state.hoveredComponent = null;
              state.selectedComponent = null;
              state.error = null;
            });
          },

          // Schema editing with history
          updateSchema: (updates, message) => {
            set((state) => {
              if (!state.schema) return;

              // Save current state to history
              if (state.historyIndex < state.history.length - 1) {
                // Remove future history if we're not at the end
                state.history = state.history.slice(0, state.historyIndex + 1);
              }

              state.history.push({
                timestamp: Date.now(),
                schema: structuredClone(state.schema),
                message: message || undefined,
              });

              // Limit history size
              if (state.history.length > state.maxHistorySize) {
                state.history.shift();
              } else {
                state.historyIndex++;
              }

              // Apply updates
              Object.assign(state.schema, updates);
              state.isDirty = true;
            });
          },

          updateFieldDef: (fieldDef) => {
            get().actions.updateSchema({ fieldDef }, 'Update field definitions');
          },

          updateStages: (stages) => {
            get().actions.updateSchema({ stages }, 'Update stages');
          },

          updateLayout: (layout) => {
            get().actions.updateSchema({ layout }, 'Update layout');
          },

          updateRegistry: (registry) => {
            get().actions.updateSchema({ registry }, 'Update registry');
          },

          // Field operations
          addField: (field) => {
            set((state) => {
              if (!state.schema?.fieldDef) return;
              state.schema.fieldDef.fields.push(field);
              state.isDirty = true;
            });
          },

          updateField: (fieldId, updates) => {
            set((state) => {
              if (!state.schema?.fieldDef) return;
              const field = state.schema.fieldDef.fields.find((f) => f.id === fieldId);
              if (field) {
                Object.assign(field, updates);
                state.isDirty = true;
              }
            });
          },

          removeField: (fieldId) => {
            set((state) => {
              if (!state.schema?.fieldDef) return;
              state.schema.fieldDef.fields = state.schema.fieldDef.fields.filter(
                (f) => f.id !== fieldId,
              );
              state.isDirty = true;

              // Clear selection if removed field was selected
              if (state.editorState.selectedField === fieldId) {
                state.editorState.selectedField = undefined;
              }
            });
          },

          duplicateField: (fieldId) => {
            set((state) => {
              if (!state.schema?.fieldDef) return;
              const field = state.schema.fieldDef.fields.find((f) => f.id === fieldId);
              if (field) {
                const duplicatedField = structuredClone(field);
                duplicatedField.id = `${field.id}_copy_${Date.now()}`;
                duplicatedField.name = `${field.name} Copy`;
                state.schema.fieldDef.fields.push(duplicatedField);
                state.isDirty = true;
              }
            });
          },

          reorderFields: (fieldIds) => {
            set((state) => {
              if (!state.schema?.fieldDef) return;
              const fieldsMap = new Map(state.schema.fieldDef.fields.map((f) => [f.id, f]));
              state.schema.fieldDef.fields = fieldIds
                .map((id) => fieldsMap.get(id)!)
                .filter(Boolean);
              state.isDirty = true;
            });
          },

          // Stage operations
          addStage: (stage) => {
            set((state) => {
              if (!state.schema) return;
              if (!state.schema.stages) {
                state.schema.stages = {
                  version: '1.0.0',
                  name: 'Form Stages',
                  stages: [],
                };
              }
              state.schema.stages.stages.push(stage);
              state.isDirty = true;
            });
          },

          updateStage: (stageId, updates) => {
            set((state) => {
              if (!state.schema?.stages) return;
              const stage = state.schema.stages.stages.find((s) => s.id === stageId);
              if (stage) {
                Object.assign(stage, updates);
                state.isDirty = true;
              }
            });
          },

          removeStage: (stageId) => {
            set((state) => {
              if (!state.schema?.stages) return;
              state.schema.stages.stages = state.schema.stages.stages.filter(
                (s) => s.id !== stageId,
              );
              state.isDirty = true;

              if (state.editorState.selectedStage === stageId) {
                state.editorState.selectedStage = undefined;
              }
            });
          },

          reorderStages: (stageIds) => {
            set((state) => {
              if (!state.schema?.stages) return;
              const stagesMap = new Map(state.schema.stages.stages.map((s) => [s.id, s]));
              state.schema.stages.stages = stageIds.map((id) => stagesMap.get(id)!).filter(Boolean);
              state.isDirty = true;
            });
          },

          // Editor state
          setActiveFile: (file) => {
            set((state) => {
              state.editorState.activeFile = file;
            });
          },

          setActiveTab: (tab) => {
            set((state) => {
              state.editorState.activeTab = tab;
            });
          },

          setSelectedField: (fieldId) => {
            set((state) => {
              state.editorState.selectedField = fieldId;
              if (fieldId) {
                state.editorState.activeFile = 'field-def';
              }
            });
          },

          setSelectedStage: (stageId) => {
            set((state) => {
              state.editorState.selectedStage = stageId;
              if (stageId) {
                state.editorState.activeFile = 'stages';
              }
            });
          },

          setSelectedLayout: (layoutId) => {
            set((state) => {
              state.editorState.selectedLayout = layoutId;
              if (layoutId) {
                state.editorState.activeFile = 'layout';
              }
            });
          },

          toggleInspectorMode: () => {
            set((state) => {
              state.editorState.inspectorMode = !state.editorState.inspectorMode;
              state.panels.inspector = state.editorState.inspectorMode;

              // Clear selections when disabling inspector mode
              if (!state.editorState.inspectorMode) {
                state.hoveredComponent = null;
                state.selectedComponent = null;
              }
            });
          },

          setPreviewMode: (mode) => {
            set((state) => {
              state.editorState.previewMode = mode;
            });
          },

          // Validation
          validateSchema: async () => {
            set((state) => {
              state.isValidating = true;
            });

            const { validateCosmosSchema, transformZodErrors } = await import(
              '@/lib/validation/schemas'
            );
            const schema = get().schema;

            if (!schema) {
              set((state) => {
                state.isValidating = false;
                state.validationResult = {
                  valid: false,
                  errors: [
                    { path: '', message: 'No schema loaded', severity: 'error', file: 'field-def' },
                  ],
                  warnings: [],
                };
              });
              return get().validationResult!;
            }

            const result = validateCosmosSchema(schema);

            const validationResult: ValidationResult = {
              valid: result.success,
              errors: result.success ? [] : transformZodErrors(result, 'field-def'),
              warnings: [],
            };

            set((state) => {
              state.isValidating = false;
              state.validationResult = validationResult;
            });

            return validationResult;
          },

          clearValidation: () => {
            set((state) => {
              state.validationResult = null;
            });
          },

          // History
          undo: () => {
            set((state) => {
              if (state.historyIndex > 0) {
                state.historyIndex--;
                const historyEntry = state.history[state.historyIndex];
                if (historyEntry) {
                  state.schema = structuredClone(historyEntry.schema);
                  state.isDirty = true;
                }
              }
            });
          },

          redo: () => {
            set((state) => {
              if (state.historyIndex < state.history.length - 1) {
                state.historyIndex++;
                const historyEntry = state.history[state.historyIndex];
                if (historyEntry) {
                  state.schema = structuredClone(historyEntry.schema);
                  state.isDirty = true;
                }
              }
            });
          },

          canUndo: () => get().historyIndex > 0,
          canRedo: () => get().historyIndex < get().history.length - 1,

          clearHistory: () => {
            set((state) => {
              state.history = [];
              state.historyIndex = -1;
            });
          },

          // Inspector
          registerSourceMap: (componentId, sourceMap) => {
            set((state) => {
              // Only register if not already present to prevent unnecessary updates
              if (!state.sourceMap.has(componentId)) {
                state.sourceMap.set(componentId, sourceMap);
              }
            });
          },

          unregisterSourceMap: (componentId) => {
            set((state) => {
              state.sourceMap.delete(componentId);

              // Clear selections if they match the unregistered component
              if (state.hoveredComponent === componentId) {
                state.hoveredComponent = null;
              }
              if (state.selectedComponent === componentId) {
                state.selectedComponent = null;
              }
            });
          },

          setHoveredComponent: (componentId) => {
            set((state) => {
              state.hoveredComponent = componentId;
            });
          },

          setSelectedComponent: (componentId) => {
            set((state) => {
              state.selectedComponent = componentId;

              // Auto-navigate to source
              if (componentId) {
                const sourceMap = state.sourceMap.get(componentId);
                if (sourceMap) {
                  state.editorState.activeFile = sourceMap.file;
                  if (sourceMap.fieldId) {
                    state.editorState.selectedField = sourceMap.fieldId;
                  }
                  if (sourceMap.stageId) {
                    state.editorState.selectedStage = sourceMap.stageId;
                  }
                  if (sourceMap.layoutId) {
                    state.editorState.selectedLayout = sourceMap.layoutId;
                  }
                }
              }
            });
          },

          jumpToSource: (componentId) => {
            const state = get();
            const sourceMap = state.sourceMap.get(componentId);

            if (sourceMap) {
              // Set selected component
              state.actions.setSelectedComponent(componentId);

              // Ensure editor panel is open
              state.actions.setPanelOpen('editor', true);

              // Navigate to the appropriate file
              state.actions.setActiveFile(sourceMap.file);

              // Set appropriate tab based on source map or default to visual
              const targetTab = sourceMap.fieldId ? 'visual' : 'json';
              state.actions.setActiveTab(targetTab);

              // If it's a field, select it for visual editing
              if (sourceMap.fieldId && targetTab === 'visual') {
                state.actions.setSelectedField(sourceMap.fieldId);
              }
            } else {
              // Fallback: just set selected component
              state.actions.setSelectedComponent(componentId);
            }
          },

          // UI state
          togglePanel: (panel) => {
            set((state) => {
              state.panels[panel] = !state.panels[panel];
            });
          },

          setPanelOpen: (panel, open) => {
            set((state) => {
              state.panels[panel] = open;
            });
          },

          // File operations
          saveProject: async () => {
            set((state) => {
              state.isSaving = true;
              state.error = null;
            });

            try {
              // Here you would typically call an API to save the project
              await new Promise((resolve) => setTimeout(resolve, 1000)); // Mock delay

              set((state) => {
                state.isDirty = false;
                state.isSaving = false;
                state.lastSaved = new Date().toISOString();
                if (state.currentProject) {
                  state.currentProject.updatedAt = state.lastSaved;
                  state.originalSchema = structuredClone(state.schema);
                }
              });
            } catch (error) {
              set((state) => {
                state.isSaving = false;
                state.error = error instanceof Error ? error.message : 'Failed to save project';
              });
            }
          },

          publishProject: async () => {
            set((state) => {
              state.isSaving = true;
              state.error = null;
            });

            try {
              // Validate before publishing
              const validationResult = await get().actions.validateSchema();
              if (!validationResult.valid) {
                throw new Error('Cannot publish project with validation errors');
              }

              // Here you would typically call an API to publish the project
              await new Promise((resolve) => setTimeout(resolve, 1500)); // Mock delay

              set((state) => {
                state.isSaving = false;
                if (state.currentProject) {
                  state.currentProject.status = 'published';
                  state.currentProject.updatedAt = new Date().toISOString();
                }
              });
            } catch (error) {
              set((state) => {
                state.isSaving = false;
                state.error = error instanceof Error ? error.message : 'Failed to publish project';
              });
            }
          },

          revertChanges: () => {
            set((state) => {
              if (state.originalSchema) {
                state.schema = structuredClone(state.originalSchema);
                state.isDirty = false;
                state.history = [];
                state.historyIndex = -1;
              }
            });
          },

          exportSchema: (format) => {
            const schema = get().schema;
            if (!schema) return '';

            if (format === 'json') {
              return JSON.stringify(schema, null, 2);
            }

            // TypeScript export format
            return `// Generated Cosmos Schema
export const cosmosSchema = ${JSON.stringify(schema, null, 2)} as const;
`;
          },

          importSchema: (schemaData) => {
            try {
              const parsedSchema = JSON.parse(schemaData);
              get().actions.updateSchema(parsedSchema, 'Imported schema');
            } catch (error) {
              set((state) => {
                state.error = 'Failed to parse imported schema';
              });
            }
          },

          // Error handling
          setError: (error) => {
            set((state) => {
              state.error = error;
            });
          },

          clearError: () => {
            set((state) => {
              state.error = null;
            });
          },

          // User management
          setUser: (user) => {
            set((state) => {
              state.currentUser = user;
              state.canEdit = user.role === 'editor' || user.role === 'admin';
              state.canPublish = user.role === 'admin';
            });
          },
        },
      })),
    ),
  ),
);

// Selectors for common data access patterns
export const useCurrentSchema = () => useEditorStore((state) => state.schema);
export const useCurrentProject = () => useEditorStore((state) => state.currentProject);
export const useEditorActions = () => useEditorStore((state) => state.actions);
export const useValidationResult = () => useEditorStore((state) => state.validationResult);
export const useEditorStateSelectors = () => useEditorStore((state) => state.editorState);
export const useIsDirty = () => useEditorStore((state) => state.isDirty);
export const useCanEdit = () => useEditorStore((state) => state.canEdit);
export const useCanPublish = () => useEditorStore((state) => state.canPublish);

export default useEditorStore;
