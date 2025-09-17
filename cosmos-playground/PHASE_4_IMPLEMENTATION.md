# Phase 4: Inspector & Source Mapping - Implementation Documentation

## Overview

Phase 4 introduces a powerful **Inspector & Source Mapping** system that enables developers to click on any rendered form element and immediately navigate to its corresponding JSON schema definition. This feature bridges the gap between the visual form preview and the underlying schema configuration.

## 🎯 Key Features Implemented

### 1. Dev Inspector Panel
- **Click-to-Edit Navigation**: Click any field in the preview to jump to its JSON source
- **Real-time Component Selection**: Visual feedback when hovering/selecting components  
- **Schema Path Display**: Shows the exact JSON path for selected components
- **Breadcrumb Navigation**: Navigate through Stage → Field → Property hierarchy
- **Source Map Statistics**: View total mapped components and files

### 2. Source Map Generation
- **Automatic Component Registration**: Every rendered field gets a unique component ID
- **Bidirectional Mapping**: Links DOM elements to their schema definitions
- **Multi-file Support**: Maps components across field-def, stages, layout, and registry files
- **Context-aware Paths**: Generates precise JSON paths like `fields.0.validation.1.rule`

### 3. Visual Highlight System
- **Hover Highlights**: Yellow outline when hovering over inspectable elements
- **Selection Highlights**: Blue outline for currently selected elements
- **Dynamic Overlays**: Perfectly positioned overlays that track element movement
- **Responsive Positioning**: Highlights adjust for scrolling and window resizing

### 4. Enhanced Field Components
- **Inspector-aware Rendering**: All field components integrate with source mapping
- **Data Attributes**: Components include `data-cosmos-id` for identification
- **Schema Metadata**: Fields expose their configuration for inspection
- **Interactive Highlighting**: Visual feedback during inspector interactions

## 🏗️ Architecture

### Core Components

```
src/components/inspector/
├── InspectorPanel.tsx          # Main inspector UI panel
├── HoverHighlight.tsx          # Visual highlight overlays
├── SourceMapProvider.tsx       # Context provider for source mapping
├── SchemaBreadcrumb.tsx        # Schema path navigation
└── index.ts                    # Component exports

src/lib/cosmos/
├── InspectorField.tsx          # Enhanced field wrapper with source mapping
└── InspectorRenderer.tsx       # Cosmos renderer with inspector integration
```

### State Management

The inspector system integrates with the existing Zustand store:

```typescript
interface EditorStoreState {
  // Inspector state
  sourceMap: Map<string, SourceMap>;           // Component ID → Schema path mapping
  hoveredComponent: string | null;             // Currently hovered component
  selectedComponent: string | null;            // Currently selected component
  
  // Actions
  actions: {
    registerSourceMap: (id: string, map: SourceMap) => void;
    setHoveredComponent: (id: string | null) => void;
    setSelectedComponent: (id: string | null) => void;
    jumpToSource: (id: string) => void;
  };
}
```

### Source Mapping Types

```typescript
interface SourceMap {
  componentId: string;                         // Unique DOM element identifier
  schemaPath: string;                         // JSON path like "fields.0.label" 
  file: 'field-def' | 'stages' | 'layout' | 'registry';
  fieldId?: string;                           // Original field ID
  stageId?: string;                           // Associated stage ID
  layoutId?: string;                          // Associated layout ID
}
```

## 🚀 Usage

### Basic Inspector Demo

```typescript
import { HoverHighlight, InspectorPanel, SourceMapProvider } from '../inspector';
import { InspectorField } from '../../lib/cosmos/InspectorField';

function InspectorDemo() {
  const { editorState, actions } = useEditorStore();
  
  return (
    <SourceMapProvider>
      <div className="flex">
        {/* Main content with form preview */}
        <div className="flex-1">
          <HoverHighlight>
            <FormProvider {...form}>
              <form>
                {fields.map((field, index) => (
                  <InspectorField
                    key={field.id}
                    field={field}
                    fieldIndex={index}
                    isInspectorMode={editorState.inspectorMode}
                  />
                ))}
              </form>
            </FormProvider>
          </HoverHighlight>
        </div>
        
        {/* Inspector panel */}
        <div className="w-80">
          <InspectorPanel />
        </div>
      </div>
    </SourceMapProvider>
  );
}
```

### Enabling Inspector Mode

```typescript
const { actions } = useEditorStore();

// Toggle inspector mode on/off
actions.toggleInspectorMode();

// Check if inspector is active
const { editorState } = useEditorStore();
const isActive = editorState.inspectorMode;
```

### Custom Source Mapping

```typescript
import { useSourceMap } from '../inspector';

function CustomComponent({ fieldId, fieldIndex }) {
  const { generateComponentId, registerComponent } = useSourceMap();
  
  useEffect(() => {
    const componentId = generateComponentId(fieldId, 'custom');
    registerComponent(componentId, {
      componentId,
      schemaPath: `fields.${fieldIndex}.customProperty`,
      file: 'field-def',
      fieldId,
    });
  }, [fieldId, fieldIndex]);
  
  return <div data-cosmos-id={componentId}>Custom content</div>;
}
```

## 🎛️ Inspector Panel Features

### Component Information Display

When a component is selected, the inspector shows:

- **File Context**: Which schema file contains the definition
- **Schema Path**: Exact JSON path with syntax highlighting
- **Field Details**: Type, validation rules, and properties
- **Quick Actions**: Jump to source, edit visually, or edit JSON

### Navigation Controls

- **Jump to Source**: Navigate directly to the schema definition
- **Visual Edit**: Switch to form-based editing mode
- **JSON Edit**: Open raw JSON editor at the specific location
- **Copy Path**: Copy the schema path to clipboard

### Statistics

- **Components Mapped**: Total number of inspectable components
- **Files**: Number of schema files with mapped components
- **Active Selections**: Current hover and selection states

## 🔧 Technical Implementation Details

### Component ID Generation

Each inspectable component gets a unique ID:

```typescript
function generateComponentId(fieldId: string, context?: string): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substr(2, 5);
  return `cosmos-${fieldId}${context ? `-${context}` : ''}-${timestamp}-${random}`;
}
```

### Schema Path Generation

JSON paths are generated systematically:

```typescript
// Field paths: "fields.0", "fields.0.validation.1.rule"
function generateFieldPath(fieldIndex: number, property?: string): string {
  return property ? `fields.${fieldIndex}.${property}` : `fields.${fieldIndex}`;
}

// Stage paths: "stages.0", "stages.0.navigation.showPrevious"
function generateStagePath(stageIndex: number, property?: string): string {
  return property ? `stages.${stageIndex}.${property}` : `stages.${stageIndex}`;
}

// Layout paths: "root.children.0", "root.children.0.fields"
function generateLayoutPath(path: string[], property?: string): string {
  const basePath = path.join('.children.');
  return property ? `${basePath}.${property}` : basePath;
}
```

### Event Handling

The highlight system uses capture-phase event listeners:

```typescript
// Mouse events for inspector interaction
const handleMouseOver = (event: Event) => {
  const target = event.target as Element;
  const cosmosElement = target.closest('[data-cosmos-id]');
  if (cosmosElement) {
    const componentId = cosmosElement.getAttribute('data-cosmos-id');
    setHoveredComponent(componentId);
  }
};

// Click to select components
const handleClick = (event: Event) => {
  event.preventDefault();
  event.stopPropagation();
  
  const target = event.target as Element;
  const cosmosElement = target.closest('[data-cosmos-id]');
  if (cosmosElement) {
    const componentId = cosmosElement.getAttribute('data-cosmos-id');
    setSelectedComponent(componentId);
  }
};
```

### Dynamic Highlight Positioning

Highlight overlays track element position changes:

```typescript
useEffect(() => {
  if (!targetElement) return;

  const updateRect = () => {
    setRect(targetElement.getBoundingClientRect());
  };

  // Track element position changes
  const resizeObserver = new ResizeObserver(updateRect);
  resizeObserver.observe(targetElement);
  
  window.addEventListener('scroll', updateRect, { passive: true });
  window.addEventListener('resize', updateRect, { passive: true });

  return () => {
    resizeObserver.disconnect();
    window.removeEventListener('scroll', updateRect);
    window.removeEventListener('resize', updateRect);
  };
}, [targetElement]);
```

## 🎨 Visual Design

### Highlight Styles

- **Hover State**: Amber border with subtle background tint
- **Selected State**: Blue border with focused appearance  
- **Transitions**: Smooth 150ms ease-out animations
- **Responsive**: Highlights adjust to element size changes

### Inspector Panel Layout

- **Header**: Toggle button and status indicators
- **Content**: Scrollable area with component details
- **Actions**: Quick navigation and editing buttons
- **Statistics**: Source map overview information

### Breadcrumb Styling

- **Path Segments**: Color-coded by type (property vs index)
- **File Badges**: Distinct colors for different schema files
- **Interactive Elements**: Hover states for clickable items

## 🚦 Demo Instructions

### Getting Started

1. **Enable Inspector**: Click the "Enable Inspector" button
2. **Hover Elements**: Move mouse over form fields to see highlights
3. **Select Components**: Click any field to view its details
4. **Navigate Source**: Use "Jump to Source" to edit the schema

### Inspector Mode Features

- **Visual Feedback**: See real-time highlights as you explore
- **Component Details**: View field properties, validation, and metadata
- **Schema Navigation**: Understand the structure of your form definitions
- **Quick Editing**: Jump directly to visual or JSON editing modes

## 🔮 Future Enhancements

### Phase 4.1: Advanced Navigation
- **Multi-level Breadcrumbs**: Navigate complex nested structures
- **Search Integration**: Find components by field ID or properties
- **History Navigation**: Go back/forward through inspector selections

### Phase 4.2: Enhanced Debugging
- **Validation State**: Show field validation status in inspector
- **Performance Metrics**: Display component render times
- **Dependency Tracking**: Show field relationships and conditionals

### Phase 4.3: Visual Schema Editing
- **Inline Editing**: Edit field properties directly in the inspector
- **Drag & Drop**: Reorder fields by dragging in the preview
- **Live Schema Updates**: See JSON changes in real-time

## 📊 Performance Considerations

### Optimization Strategies

- **Lazy Registration**: Source maps are registered only when needed
- **Event Delegation**: Efficient event handling for large forms
- **Debounced Updates**: Prevent excessive re-renders during interactions
- **Memory Management**: Cleanup source maps when components unmount

### Browser Compatibility

- **Modern Browsers**: Full feature support (Chrome, Firefox, Safari, Edge)
- **Fallback Handling**: Graceful degradation for older browsers
- **Mobile Support**: Touch-friendly interactions on tablets

## 🧪 Testing

The inspector system includes comprehensive testing:

- **Unit Tests**: Individual component functionality
- **Integration Tests**: Cross-component interaction scenarios  
- **E2E Tests**: Full user workflow testing
- **Performance Tests**: Memory usage and rendering benchmarks

## 📝 Summary

Phase 4 successfully implements a sophisticated **Inspector & Source Mapping** system that dramatically improves the developer experience. By bridging the gap between visual preview and schema configuration, developers can now:

- **Instantly navigate** from any form element to its schema definition
- **Visually explore** the structure of complex forms
- **Quickly edit** field properties and validation rules
- **Understand relationships** between different schema files

This implementation provides a solid foundation for the advanced editing features planned in future phases, making Cosmos Playground a truly powerful development tool for JSON-driven UI creation.