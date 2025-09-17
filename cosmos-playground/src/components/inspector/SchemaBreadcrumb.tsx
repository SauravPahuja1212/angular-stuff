import React from 'react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Separator } from '../ui/Separator';
import useEditorStore from '../../stores/editorStore';
import { SourceMap, CosmosField } from '../../types/cosmos';
import {
  ChevronRight,
  FileText,
  Layers,
  Grid,
  Settings,
  Hash,
  Eye,
  Edit3,
  Code2,
} from 'lucide-react';

interface SchemaBreadcrumbProps {
  sourceMap: SourceMap;
  className?: string;
  showActions?: boolean;
}

const getFileIcon = (file: string) => {
  switch (file) {
    case 'field-def':
      return <FileText className="w-4 h-4" />;
    case 'stages':
      return <Layers className="w-4 h-4" />;
    case 'layout':
      return <Grid className="w-4 h-4" />;
    case 'registry':
      return <Settings className="w-4 h-4" />;
    default:
      return <Hash className="w-4 h-4" />;
  }
};

const getFileColor = (file: string) => {
  switch (file) {
    case 'field-def':
      return 'text-blue-600 bg-blue-50 border-blue-200';
    case 'stages':
      return 'text-purple-600 bg-purple-50 border-purple-200';
    case 'layout':
      return 'text-green-600 bg-green-50 border-green-200';
    case 'registry':
      return 'text-orange-600 bg-orange-50 border-orange-200';
    default:
      return 'text-gray-600 bg-gray-50 border-gray-200';
  }
};

const getFileName = (file: string) => {
  switch (file) {
    case 'field-def':
      return 'Field Definitions';
    case 'stages':
      return 'Form Stages';
    case 'layout':
      return 'Layout Config';
    case 'registry':
      return 'Component Registry';
    default:
      return file;
  }
};

export const SchemaBreadcrumb: React.FC<SchemaBreadcrumbProps> = ({
  sourceMap,
  className = '',
  showActions = true,
}) => {
  const {
    schema,

    actions: { setActiveFile, setActiveTab, setSelectedField, jumpToSource },
  } = useEditorStore();

  const pathParts = sourceMap.schemaPath.split('.');
  const fileColor = getFileColor(sourceMap.file);

  // Get field information if available
  const getFieldInfo = (): CosmosField | null => {
    if (!schema?.fieldDef || sourceMap.file !== 'field-def') return null;

    const fieldIndex = pathParts.find(
      (part, index) => pathParts[index - 1] === 'fields' && !isNaN(Number(part)),
    );

    if (fieldIndex !== undefined) {
      const index = parseInt(fieldIndex);
      return schema.fieldDef.fields[index] || null;
    }

    return null;
  };

  const fieldInfo = getFieldInfo();

  const handleNavigateToPath = (targetFile?: string) => {
    if (targetFile) {
      setActiveFile(targetFile as any);
    }
    jumpToSource(sourceMap.componentId);
  };

  const renderPathSegments = () => {
    return pathParts.map((part, index) => {
      const isLast = index === pathParts.length - 1;
      const isNumeric = !isNaN(Number(part));
      const isProperty =
        index > 0 &&
        !isNumeric &&
        pathParts[index - 1] !== 'fields' &&
        pathParts[index - 1] !== 'stages';

      return (
        <React.Fragment key={index}>
          <span
            className={`px-2 py-1 rounded text-xs font-mono ${
              isNumeric
                ? 'bg-purple-100 text-purple-700 border border-purple-200'
                : isProperty
                  ? 'bg-amber-100 text-amber-700 border border-amber-200'
                  : 'bg-gray-100 text-gray-700 border border-gray-200'
            } ${isLast ? 'font-semibold' : ''}`}
          >
            {part}
          </span>
          {!isLast && <ChevronRight className="w-3 h-3 text-gray-400 mx-1" />}
        </React.Fragment>
      );
    });
  };

  return (
    <div className={`bg-white border rounded-lg p-4 space-y-3 ${className}`}>
      {/* File Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {getFileIcon(sourceMap.file)}
          <span className="font-medium text-gray-900">{getFileName(sourceMap.file)}</span>
          <Badge variant="outline" className={fileColor}>
            {sourceMap.file}
          </Badge>
        </div>

        {showActions && (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setActiveTab('visual');
                setActiveFile(sourceMap.file);
              }}
            >
              <Eye className="w-3 h-3 mr-1" />
              View
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setActiveTab('json');
                setActiveFile(sourceMap.file);
              }}
            >
              <Code2 className="w-3 h-3 mr-1" />
              Edit
            </Button>
          </div>
        )}
      </div>

      <Separator />

      {/* Schema Path */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
          <Hash className="w-4 h-4" />
          <span>Schema Path</span>
        </div>

        <div className="flex items-center flex-wrap gap-1 p-2 bg-gray-50 rounded border">
          {renderPathSegments()}
        </div>
      </div>

      {/* Field Information */}
      {fieldInfo && (
        <>
          <Separator />
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-medium text-gray-900">Field Details</h4>
              <Badge variant="secondary" className="capitalize">
                {fieldInfo.type}
              </Badge>
            </div>

            <div className="bg-blue-50 rounded-lg p-3 space-y-2">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-600 font-medium">ID:</span>
                  <div className="font-mono text-blue-800">{fieldInfo.id}</div>
                </div>
                <div>
                  <span className="text-gray-600 font-medium">Name:</span>
                  <div className="font-mono text-blue-800">{fieldInfo.name}</div>
                </div>
              </div>

              {fieldInfo.label && (
                <div>
                  <span className="text-gray-600 font-medium text-sm">Label:</span>
                  <div className="text-blue-800">{fieldInfo.label}</div>
                </div>
              )}

              {fieldInfo.description && (
                <div>
                  <span className="text-gray-600 font-medium text-sm">Description:</span>
                  <div className="text-blue-800 text-xs">{fieldInfo.description}</div>
                </div>
              )}

              {fieldInfo.validation && fieldInfo.validation.length > 0 && (
                <div>
                  <span className="text-gray-600 font-medium text-sm">Validation:</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {fieldInfo.validation.map((rule, index) => (
                      <Badge key={index} variant="outline" size="sm">
                        {rule.rule}
                        {rule.value !== undefined && `: ${rule.value}`}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Stage Information */}
      {sourceMap.stageId && schema?.stages && (
        <>
          <Separator />
          <div className="space-y-2">
            <h4 className="font-medium text-gray-900">Stage Context</h4>
            <div className="bg-purple-50 rounded-lg p-3">
              <div className="text-sm">
                <span className="text-gray-600 font-medium">Stage ID:</span>
                <div className="font-mono text-purple-800">{sourceMap.stageId}</div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Layout Information */}
      {sourceMap.layoutId && (
        <>
          <Separator />
          <div className="space-y-2">
            <h4 className="font-medium text-gray-900">Layout Context</h4>
            <div className="bg-green-50 rounded-lg p-3">
              <div className="text-sm">
                <span className="text-gray-600 font-medium">Layout ID:</span>
                <div className="font-mono text-green-800">{sourceMap.layoutId}</div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Quick Actions */}
      {showActions && (
        <>
          <Separator />
          <div className="flex gap-2">
            <Button
              onClick={() => handleNavigateToPath(sourceMap.file)}
              className="flex-1"
              size="sm"
            >
              <Edit3 className="w-4 h-4 mr-2" />
              Jump to Source
            </Button>

            {fieldInfo && (
              <Button
                variant="outline"
                onClick={() => {
                  setSelectedField(fieldInfo.id);
                  setActiveTab('visual');
                  setActiveFile('field-def');
                }}
                size="sm"
              >
                <Eye className="w-4 h-4 mr-2" />
                Edit Field
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default SchemaBreadcrumb;
