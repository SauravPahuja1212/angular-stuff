# Cosmos Visual Preview Playground + Schema Editor

A comprehensive browser-based development tool for editing **Cosmos JSON schemas** with live preview, validation, and source mapping capabilities.

## 🎯 **Overview**

Cosmos is a JSON-driven UI engine built on React + TypeScript that transforms JSON schema files into dynamic React forms and layouts. Instead of hardcoding forms in React, developers define them in JSON files (`field-def.json`, `stages.json`, `layout.json`) which Cosmos reads at runtime to automatically render the correct components.

This **Visual Preview Playground** provides an interactive development environment where engineers, designers, and product owners can:

- ✅ **Edit schemas visually** with form-based editors + raw JSON modes
- ✅ **Preview changes instantly** with live React rendering
- ✅ **Validate schemas** with detailed error reporting and line-by-line feedback  
- ✅ **Inspect components** with click-to-edit source mapping
- ✅ **Version & publish** schemas with approval workflows
- ✅ **Collaborate** with role-based permissions (Editor/Reviewer/Admin)

---

## 🏗️ **Architecture**

### **Tech Stack**
- **React 18** + **TypeScript** + **Vite** (fast dev experience)
- **Monaco Editor** (VS Code-like JSON editing)
- **Zod** (runtime schema validation)
- **React Hook Form** (form state management) 
- **Zustand** (lightweight state management)
- **Tailwind CSS** + **Radix UI** (styling system)
- **React Query** (server state caching)

### **Core Components**
```
📁 src/
├── 📁 lib/cosmos/          # Core Cosmos rendering engine
├── 📁 components/editor/   # Schema editor panels  
├── 📁 components/preview/  # Live preview canvas
├── 📁 components/inspector/ # Click-to-edit inspector
├── 📁 stores/              # Zustand state management
├── 📁 types/               # TypeScript definitions
└── 📁 lib/validation/      # Zod schema validation
```

---

## 🚀 **Quick Start**

### **Prerequisites**
- Node.js >= 18.0.0
- npm >= 8.0.0

### **Installation**

1. **Clone & Install**
```bash
cd angular-stuff/cosmos-playground
npm install
```

2. **Start Development Server**
```bash
npm run dev
```

3. **Open Browser**
Navigate to `http://localhost:3001` to see the playground.

### **Available Scripts**

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run ESLint
npm run type-check   # Run TypeScript checks
npm run test         # Run Vitest tests
```

---

## 📋 **Complete Build Plan**

### **Phase 1: Foundation & Core Setup** ✅

**Completed:**
- [x] Project structure with Vite + React + TypeScript
- [x] Comprehensive TypeScript types for all Cosmos schemas
- [x] Zod validation schemas with cross-validation
- [x] Zustand store with full state management
- [x] Core Cosmos rendering engine with field components
- [x] Tailwind CSS configuration with design tokens
- [x] Utility functions and helper methods

### **Phase 2: Editor Components** 🚧

**Next Steps:**
- [ ] **Visual Schema Editor Panel**
  - Form-based editor for field properties
  - Drag-and-drop field reordering
  - Visual layout designer
  - Tabbed interface (Visual/JSON modes)

- [ ] **Monaco JSON Editor**
  - Syntax highlighting for JSON
  - Schema-aware autocomplete
  - Error highlighting with hover details
  - Custom Cosmos schema themes

- [ ] **Field Palette & Library**
  - Categorized field type browser
  - Drag-and-drop field addition
  - Field templates and examples
  - Custom field component registration

### **Phase 3: Preview & Rendering** 🚧

**Next Steps:**
- [ ] **Live Preview Canvas**
  - Real-time form rendering using Cosmos engine
  - Responsive preview modes (Desktop/Tablet/Mobile)
  - Form state persistence and interaction
  - Hot reload on schema changes

- [ ] **Stage/Multi-step Preview**
  - Wizard-style form navigation
  - Progress indicators
  - Stage validation and transitions
  - Conditional field rendering

### **Phase 4: Inspector & Source Mapping** 📋

**To Implement:**
- [ ] **Dev Inspector Panel**
  - Click any rendered field → jump to JSON source
  - Hover highlights with field metadata
  - Breadcrumb navigation (Stage → Field → Property)
  - Real-time schema path display

- [ ] **Source Map Generation**
  - Component ID → JSON path mapping
  - Bidirectional navigation (Editor ↔ Preview)
  - Highlight active selections
  - Context-aware property panels

### **Phase 5: Validation & Error Handling** 📋

**To Implement:**
- [ ] **Real-time Validation**
  - Zod schema validation with detailed errors
  - Line-by-line error highlighting in Monaco
  - Cross-reference validation (field IDs in layouts)
  - Warning indicators for best practices

- [ ] **Validation Results Panel**
  - Categorized errors/warnings/info messages
  - Click-to-navigate error locations
  - Validation rules documentation
  - Auto-fix suggestions for common issues

### **Phase 6: File Management & Persistence** 📋

**To Implement:**
- [ ] **Project Management**
  - Create/load/save projects
  - Import/export schema files
  - Project templates and examples
  - Local storage and cloud sync

- [ ] **Version Control**
  - Schema history with undo/redo
  - Change tracking and diffs
  - Branching for collaborative editing
  - Rollback to previous versions

### **Phase 7: Collaboration & Publishing** 📋

**To Implement:**
- [ ] **User Roles & Permissions**
  - Editor: Can modify schemas
  - Reviewer: Can preview and comment
  - Admin: Can publish to production

- [ ] **Publishing Workflow**
  - Draft → Review → Published states
  - Approval process with comments
  - Environment deployment (dev/staging/prod)
  - API integration for content management

### **Phase 8: Advanced Features** 📋

**Future Enhancements:**
- [ ] **Component Library Integration**
  - Custom field component upload
  - Shared component marketplace
  - Version management for components
  - Preview with custom themes

- [ ] **Advanced Validation**
  - Custom validation rule builder
  - Business logic validation
  - Cross-field dependency validation
  - Real-time form preview with test data

---

## 🎮 **Current Functionality**

### **What Works Now:**

1. **Core Rendering Engine** ✅
   - All basic field types (input, select, checkbox, etc.)
   - Layout system (grid, flex, stack, card)
   - Form validation with react-hook-form
   - Multi-stage form support

2. **Type Safety** ✅
   - Comprehensive TypeScript definitions
   - Zod runtime validation schemas
   - Type-safe state management

3. **Development Setup** ✅
   - Vite dev server with hot reload
   - ESLint + TypeScript checking
   - Tailwind CSS with design system
   - Error boundaries and loading states

### **Demo Usage:**

```typescript
// Example: Creating a simple form schema
const sampleSchema: CosmosSchema = {
  fieldDef: {
    version: '1.0.0',
    name: 'Contact Form',
    fields: [
      {
        id: 'firstName',
        type: 'input',
        name: 'firstName',
        label: 'First Name',
        validation: [{ rule: 'required' }]
      },
      {
        id: 'email',
        type: 'email', 
        name: 'email',
        label: 'Email Address',
        validation: [{ rule: 'required' }, { rule: 'email' }]
      }
    ]
  },
  layout: {
    version: '1.0.0',
    name: 'Contact Layout',
    root: {
      id: 'root',
      type: 'stack',
      fields: ['firstName', 'email']
    }
  },
  registry: {
    version: '1.0.0', 
    name: 'Default Components',
    components: [
      { type: 'input', component: 'InputField' },
      { type: 'email', component: 'EmailField' }
    ]
  }
};
```

---

## 📁 **Project Structure**

```
cosmos-playground/
├── 📄 package.json              # Dependencies & scripts
├── 📄 vite.config.ts           # Vite configuration  
├── 📄 tailwind.config.js       # Tailwind CSS config
├── 📄 tsconfig.json            # TypeScript config
├── 📁 src/
│   ├── 📄 main.tsx             # App entry point
│   ├── 📄 App.tsx              # Root component
│   ├── 📄 index.css            # Global styles
│   ├── 📁 components/
│   │   ├── 📁 ui/              # Reusable UI components
│   │   ├── 📁 editor/          # Schema editor panels
│   │   ├── 📁 preview/         # Preview canvas
│   │   ├── 📁 inspector/       # Source inspector
│   │   ├── 📁 layout/          # App layout components
│   │   └── 📁 playground/      # Main playground page
│   ├── 📁 lib/
│   │   ├── 📁 cosmos/          # Core Cosmos engine
│   │   ├── 📁 validation/      # Zod schemas
│   │   └── 📄 utils.ts         # Helper utilities
│   ├── 📁 types/
│   │   └── 📄 cosmos.ts        # TypeScript definitions
│   ├── 📁 stores/
│   │   └── 📄 editorStore.ts   # Zustand state management
│   ├── 📁 hooks/               # Custom React hooks
│   └── 📁 services/            # API services
└── 📁 public/                  # Static assets
```

---

## 🔧 **Implementation Details**

### **State Management Architecture**

The app uses **Zustand** for state management with the following stores:

```typescript
// Editor Store - Main application state
interface EditorStoreState {
  currentProject: CosmosProject | null;
  schema: CosmosSchema | null;
  editorState: EditorState;         // Active tabs, selections
  validationResult: ValidationResult | null;
  history: HistoryEntry[];          // Undo/redo
  sourceMap: Map<string, SourceMap>; // Inspector mapping
  panels: PanelState;               // UI panel visibility
  actions: EditorActions;           // All state mutations
}
```

### **Validation System**

**Runtime validation** using Zod with cross-schema validation:

```typescript
// Example validation
const result = validateCosmosSchema(schema);
if (!result.success) {
  const errors = transformZodErrors(result, 'field-def');
  // Display errors in UI with file + line information
}
```

### **Component Architecture**

**Cosmos Renderer** - Core engine that transforms JSON → React:

```typescript
<CosmosRenderer 
  schema={cosmosSchema}
  onSubmit={handleFormSubmit}
  onFieldChange={handleFieldChange}
  isInspectorMode={true}
/>
```

---

## 🎯 **Next Development Steps**

### **Immediate Priorities:**

1. **Create Essential UI Components** (Week 1)
   - AppLayout with header, sidebar, main content
   - PlaygroundPage with resizable panels
   - Basic editor tabs (Visual/JSON)

2. **Implement Monaco Editor Integration** (Week 1)
   - JSON schema-aware editing
   - Error highlighting and tooltips
   - Auto-completion for Cosmos schemas

3. **Build Visual Editor Forms** (Week 2) 
   - Field property editors
   - Layout configuration panels
   - Drag-and-drop field reordering

4. **Add Live Preview** (Week 2)
   - Real-time form rendering
   - Responsive preview modes
   - Form interaction and state

5. **Inspector Implementation** (Week 3)
   - Click-to-edit source mapping
   - Component highlighting system
   - Bidirectional navigation

---

## 📚 **API Reference**

### **Core Types**

```typescript
// Field Definition
interface CosmosField {
  id: string;
  type: CosmosFieldType;
  name: string;
  label?: string;
  validation?: ValidationConfig[];
  props?: CosmosFieldProps;
  conditional?: ConditionalLogic[];
}

// Layout Definition  
interface LayoutItem {
  id: string;
  type: LayoutType;
  fields?: string[];
  children?: LayoutItem[];
  // ... styling & behavior props
}

// Complete Schema
interface CosmosSchema {
  fieldDef: CosmosFieldDefinition;
  stages?: CosmosStages;
  layout: CosmosLayout;
  registry: CosmosRegistry;
}
```

### **Editor Actions**

```typescript
// Schema Editing
actions.updateField(fieldId, updates);
actions.addField(newField);
actions.removeField(fieldId);
actions.reorderFields(fieldIds);

// History
actions.undo();
actions.redo(); 
actions.canUndo();
actions.canRedo();

// Inspector
actions.registerSourceMap(componentId, sourceMap);
actions.jumpToSource(componentId);
```

---

## 🤝 **Contributing**

### **Development Workflow**

1. **Setup Development Environment**
```bash
git clone <repository>
cd cosmos-playground
npm install
npm run dev
```

2. **Code Style**
- Use TypeScript with strict mode
- Follow ESLint + Prettier configuration
- Use Tailwind CSS for styling
- Write JSDoc comments for public APIs

3. **Testing**
```bash
npm run test        # Run unit tests
npm run type-check  # TypeScript validation
npm run lint        # Code style checks
```

### **Architecture Principles**

- **Component Composition**: Small, focused, reusable components
- **Type Safety**: Comprehensive TypeScript coverage
- **Performance**: Lazy loading, memoization, virtualization
- **Accessibility**: ARIA labels, keyboard navigation, screen readers
- **Error Handling**: Graceful degradation with error boundaries

---

## 📖 **Documentation**

### **Schema Documentation**
- [Field Types Reference](./docs/field-types.md) - All available field types and properties
- [Layout System](./docs/layout-system.md) - Grid, flex, and responsive layouts
- [Validation Rules](./docs/validation.md) - Built-in and custom validation
- [Conditional Logic](./docs/conditional.md) - Show/hide and enable/disable rules

### **API Documentation** 
- [Cosmos Renderer API](./docs/renderer-api.md) - Core rendering engine
- [Editor Store API](./docs/store-api.md) - State management
- [Validation API](./docs/validation-api.md) - Schema validation

### **Examples**
- [Basic Form](./examples/basic-form.json) - Simple contact form
- [Multi-step Wizard](./examples/wizard.json) - Multi-stage form
- [Complex Layout](./examples/complex-layout.json) - Advanced layouts
- [Custom Components](./examples/custom-components.json) - Custom field types

---

## 📊 **Roadmap**

### **Version 1.0** (Current - Foundation)
- ✅ Core schema types and validation  
- ✅ Basic Cosmos rendering engine
- ✅ Development environment setup
- 🚧 Essential UI components

### **Version 1.1** (Schema Editor)
- 📋 Visual field editor with forms
- 📋 Monaco JSON editor integration  
- 📋 Live preview canvas
- 📋 Basic validation panel

### **Version 1.2** (Inspector & Navigation)
- 📋 Click-to-edit source mapping
- 📋 Component highlighting system
- 📋 Breadcrumb navigation
- 📋 Search and filter capabilities

### **Version 1.3** (Collaboration)
- 📋 User roles and permissions
- 📋 Project management
- 📋 Version control with history
- 📋 Publishing workflow

### **Version 2.0** (Advanced Features)
- 📋 Custom component library
- 📋 Advanced validation builder
- 📋 Theme customization
- 📋 API integrations

---

## ⚡ **Performance Considerations**

- **Code Splitting**: Lazy load Monaco Editor and heavy components
- **Memoization**: React.memo for expensive renders
- **Virtualization**: Large schema lists with react-virtual
- **Debouncing**: Validation and preview updates
- **Caching**: React Query for API calls and computed results

---

## 📄 **License**

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 **Acknowledgments**

- **React Team** - For the excellent React framework
- **Vercel** - For Vite and incredible developer tooling  
- **Zod** - For runtime schema validation
- **Monaco Editor** - For VS Code editor experience
- **Tailwind CSS** - For utility-first styling system
- **Radix UI** - For accessible component primitives

---

**🚀 Ready to build the future of schema-driven UI development!**

For questions, issues, or feature requests, please open an issue on GitHub.