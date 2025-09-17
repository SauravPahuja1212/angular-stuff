/**
 * MonacoEditor Component
 *
 * A Monaco Editor wrapper specifically configured for editing Cosmos JSON schemas.
 * Includes schema-aware autocomplete, validation, and error highlighting.
 */

import React, { useRef, useEffect, useCallback } from 'react';
import Editor, { OnMount, OnChange } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import { cn } from '@/lib/utils';

export interface MonacoEditorProps {
  value: string;
  onChange?: (value: string | undefined) => void;
  onValidationChange?: (errors: monaco.editor.IMarker[]) => void;
  language?: string;
  theme?: 'vs' | 'vs-dark' | 'hc-black';
  height?: string | number;
  width?: string | number;
  className?: string;
  readOnly?: boolean;
  minimap?: boolean;
  lineNumbers?: 'on' | 'off' | 'relative' | 'interval';
  wordWrap?: 'off' | 'on' | 'wordWrapColumn' | 'bounded';
  schema?: any; // JSON schema for validation
  path?: string; // File path for model URI
}

const MonacoEditor: React.FC<MonacoEditorProps> = ({
  value,
  onChange,
  onValidationChange,
  language = 'json',
  theme = 'vs',
  height = '100%',
  width = '100%',
  className,
  readOnly = false,
  minimap = true,
  lineNumbers = 'on',
  wordWrap = 'off',
  schema,
  path = 'cosmos-schema.json',
}) => {
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const modelRef = useRef<monaco.editor.ITextModel | null>(null);

  const handleEditorDidMount: OnMount = useCallback((editor, monacoInstance) => {
    editorRef.current = editor;

    // Create or get existing model
    const uri = monacoInstance.Uri.parse(path);
    let model = monacoInstance.editor.getModel(uri);

    if (!model) {
      model = monacoInstance.editor.createModel(value, language, uri);
    } else {
      model.setValue(value);
    }

    modelRef.current = model;
    editor.setModel(model);

    // Configure JSON validation if schema is provided
    if (language === 'json' && schema) {
      monacoInstance.languages.json.jsonDefaults.setDiagnosticsOptions({
        validate: true,
        allowComments: false,
        schemas: [
          {
            uri: 'http://cosmos-schema.json',
            fileMatch: [uri.toString()],
            schema: schema,
          },
        ],
      });
    }

    // Set up validation change listener
    if (onValidationChange) {
      const onMarkersChanged = () => {
        const markers = monacoInstance.editor.getModelMarkers({
          resource: uri,
        });
        onValidationChange(markers);
      };

      monacoInstance.editor.onDidChangeMarkers(onMarkersChanged);

      // Initial validation
      setTimeout(onMarkersChanged, 100);
    }

    // Configure editor options
    editor.updateOptions({
      readOnly,
      minimap: { enabled: minimap },
      lineNumbers,
      wordWrap,
      fontSize: 14,
      lineHeight: 20,
      fontFamily: '"JetBrains Mono", "Fira Code", "Consolas", monospace',
      scrollBeyondLastLine: false,
      automaticLayout: true,
      tabSize: 2,
      insertSpaces: true,
      detectIndentation: false,
      folding: true,
      foldingStrategy: 'indentation',
      showFoldingControls: 'always',
      bracketPairColorization: { enabled: true },
      guides: {
        bracketPairs: true,
        indentation: true,
      },
      suggest: {
        showKeywords: true,
        showSnippets: true,
      },
      quickSuggestions: {
        other: true,
        comments: false,
        strings: true,
      },
    });

    // Add custom key bindings
    editor.addCommand(monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyCode.KeyS, () => {
      // Format document on Ctrl+S
      editor.trigger('keyboard', 'editor.action.formatDocument', {});
    });

    // Add custom actions
    editor.addAction({
      id: 'cosmos-validate',
      label: 'Validate Cosmos Schema',
      keybindings: [monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyMod.Shift | monacoInstance.KeyCode.KeyV],
      contextMenuGroupId: 'cosmos',
      contextMenuOrder: 1,
      run: () => {
        // Trigger validation
        const model = editor.getModel();
        if (model && onValidationChange) {
          const markers = monacoInstance.editor.getModelMarkers({
            resource: model.uri,
          });
          onValidationChange(markers);
        }
      },
    });

    editor.addAction({
      id: 'cosmos-format',
      label: 'Format JSON',
      keybindings: [monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyMod.Shift | monacoInstance.KeyCode.KeyF],
      contextMenuGroupId: 'cosmos',
      contextMenuOrder: 2,
      run: () => {
        editor.trigger('keyboard', 'editor.action.formatDocument', {});
      },
    });

  }, [value, language, schema, path, readOnly, minimap, lineNumbers, wordWrap, onValidationChange]);

  const handleEditorChange: OnChange = useCallback((newValue) => {
    if (onChange) {
      onChange(newValue);
    }
  }, [onChange]);

  // Update model value when value prop changes
  useEffect(() => {
    if (modelRef.current && modelRef.current.getValue() !== value) {
      modelRef.current.setValue(value);
    }
  }, [value]);

  return (
    <div className={cn('relative', className)}>
      <Editor
        height={height}
        width={width}
        language={language}
        theme={theme}
        value={value}
        onChange={handleEditorChange}
        onMount={handleEditorDidMount}
        loading={
          <div className="flex items-center justify-center h-full">
            <div className="text-sm text-gray-500">Loading editor...</div>
          </div>
        }
        options={{
          selectOnLineNumbers: true,
          roundedSelection: false,
          readOnly: readOnly,
          cursorStyle: 'line',
          automaticLayout: true,
        }}
      />
    </div>
  );
};

export default MonacoEditor;
