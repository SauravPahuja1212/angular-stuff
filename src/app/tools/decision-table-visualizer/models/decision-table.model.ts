export interface DecisionTable {
  decision_table: DecisionTableConfig;
}

export interface DecisionTableConfig {
  version: string;
  match_policy: MatchPolicy;
  no_match_policy: NoMatchPolicy;
  cols: Column[];
  rows: Row[];
  default_row: DefaultValue[];
  metadata?: DecisionTableMetadata;
}

export interface DecisionTableMetadata {
  name: string;
  description: string;
  created_date: string;
  modified_date: string;
  tags: string[];
  author?: string;
  category?: string;
}

export interface Column {
  name: string;
  data_type: DataType;
  type: ColumnType;
  description?: string;
  validation_rules?: ValidationRule[];
  display_name?: string;
  required?: boolean;
  default_value?: any;
}

export interface Row {
  cols: ColumnValue[];
  metadata?: RowMetadata;
}

export interface RowMetadata {
  id?: string;
  description?: string;
  priority?: number;
  enabled?: boolean;
  created_date?: string;
  modified_date?: string;
}

export interface ColumnValue {
  name: string;
  value: any;
  operator?: ComparisonOperator;
  display_value?: string;
}

export interface DefaultValue {
  name: string;
  value: any;
}

export interface ValidationRule {
  type: ValidationType;
  value?: any;
  message?: string;
}

export interface TestCase {
  id: string;
  name: string;
  description?: string;
  inputs: Record<string, any>;
  expected_outputs: Record<string, any>;
  actual_outputs?: Record<string, any>;
  status: TestStatus;
  execution_time?: number;
  created_date: string;
  last_run?: string;
  tags?: string[];
}

export interface TestSuite {
  id: string;
  name: string;
  description?: string;
  test_cases: TestCase[];
  created_date: string;
  modified_date: string;
  last_run?: string;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
}

export interface EvaluationResult {
  matched: boolean;
  matched_rule_index?: number;
  outputs: Record<string, any>;
  execution_trace: ExecutionTrace[];
  execution_time: number;
  used_default: boolean;
}

export interface ExecutionTrace {
  step: number;
  rule_index?: number;
  condition: string;
  condition_result: boolean;
  description: string;
  timestamp: number;
}

export interface CoverageReport {
  table_name: string;
  total_rules: number;
  covered_rules: number;
  coverage_percentage: number;
  uncovered_rule_indices: number[];
  rule_hit_counts: RuleHitCount[];
  generated_date: string;
  test_run_id?: string;
}

export interface RuleHitCount {
  rule_index: number;
  hit_count: number;
  last_hit?: string;
  conditions: Record<string, any>;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
  suggestions: ValidationSuggestion[];
}

export interface ValidationError {
  type: ErrorType;
  message: string;
  location?: ErrorLocation;
  severity: 'error' | 'warning' | 'info';
}

export interface ValidationWarning {
  type: WarningType;
  message: string;
  location?: ErrorLocation;
  suggestion?: string;
  severity: 'error' | 'warning' | 'info';
}

export interface ValidationSuggestion {
  type: SuggestionType;
  message: string;
  action?: string;
  location?: ErrorLocation;
}

export interface ErrorLocation {
  rule_index?: number;
  column_name?: string;
  row?: number;
  col?: number;
}

export interface RuleConflict {
  rule1_index: number;
  rule2_index: number;
  conflict_type: ConflictType;
  description: string;
  severity: 'high' | 'medium' | 'low';
  suggested_resolution?: string;
}

export interface DecisionFlowNode {
  id: string;
  type: NodeType;
  label: string;
  conditions?: Record<string, any>;
  outcomes?: Record<string, any>;
  position: { x: number; y: number };
  children: string[];
  parent?: string;
  metadata?: any;
}

export interface DecisionFlowEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
  condition?: string;
  style?: any;
}

export interface DecisionFlow {
  nodes: DecisionFlowNode[];
  edges: DecisionFlowEdge[];
  metadata: {
    table_name: string;
    generated_date: string;
    layout_algorithm: string;
  };
}

// Enums and Type Definitions
export type MatchPolicy = 'first_match' | 'all_match' | 'priority' | 'best_match';
export type NoMatchPolicy = 'return_default' | 'throw_error' | 'return_null';
export type DataType =
  | 'string'
  | 'integer'
  | 'decimal'
  | 'boolean'
  | 'date'
  | 'datetime'
  | 'time'
  | 'array'
  | 'object';
export type ColumnType = 'evaluate' | 'return';
export type ComparisonOperator =
  | '='
  | '!='
  | '>'
  | '<'
  | '>='
  | '<='
  | 'in'
  | 'not_in'
  | 'contains'
  | 'starts_with'
  | 'ends_with'
  | 'regex'
  | 'between';
export type ValidationType =
  | 'required'
  | 'min_length'
  | 'max_length'
  | 'min_value'
  | 'max_value'
  | 'regex'
  | 'custom';
export type TestStatus = 'pass' | 'fail' | 'pending' | 'skipped' | 'error';
export type ErrorType =
  | 'syntax_error'
  | 'type_mismatch'
  | 'missing_value'
  | 'invalid_reference'
  | 'duplicate_rule'
  | 'unreachable_rule';
export type WarningType =
  | 'unused_column'
  | 'redundant_rule'
  | 'missing_default'
  | 'performance_issue'
  | 'inconsistent_naming';
export type SuggestionType =
  | 'optimization'
  | 'best_practice'
  | 'refactoring'
  | 'testing'
  | 'documentation';
export type ConflictType =
  | 'identical_conditions'
  | 'overlapping_conditions'
  | 'contradictory_outcomes'
  | 'priority_conflict';
export type NodeType = 'root' | 'condition' | 'outcome' | 'default' | 'decision_point';

// Utility Types
export interface DecisionTableStats {
  total_rules: number;
  total_conditions: number;
  total_outcomes: number;
  data_type_distribution: Record<DataType, number>;
  column_type_distribution: Record<ColumnType, number>;
  complexity_score: number;
  last_modified: string;
}

export interface ExportOptions {
  format: 'json' | 'csv' | 'excel' | 'pdf' | 'html' | 'markdown';
  include_metadata: boolean;
  include_test_cases: boolean;
  include_documentation: boolean;
  custom_template?: string;
}

export interface ImportResult {
  success: boolean;
  decision_table?: DecisionTable;
  errors: string[];
  warnings: string[];
  imported_rules: number;
  skipped_rules: number;
}

// Constants
export const DEFAULT_DECISION_TABLE: DecisionTable = {
  decision_table: {
    version: '1.0',
    match_policy: 'first_match',
    no_match_policy: 'return_default',
    cols: [],
    rows: [],
    default_row: [],
  },
};

export const DATA_TYPE_VALIDATORS: Record<DataType, (value: any) => boolean> = {
  string: (value) => typeof value === 'string',
  integer: (value) => Number.isInteger(Number(value)),
  decimal: (value) => !isNaN(Number(value)),
  boolean: (value) =>
    typeof value === 'boolean' ||
    value === 'true' ||
    value === 'false' ||
    value === 'Y' ||
    value === 'N',
  date: (value) => !isNaN(Date.parse(value)),
  datetime: (value) => !isNaN(Date.parse(value)),
  time: (value) => /^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/.test(value),
  array: (value) => Array.isArray(value),
  object: (value) => typeof value === 'object' && value !== null,
};

export const COMPARISON_OPERATORS_BY_TYPE: Record<DataType, ComparisonOperator[]> = {
  string: ['=', '!=', 'contains', 'starts_with', 'ends_with', 'regex', 'in', 'not_in'],
  integer: ['=', '!=', '>', '<', '>=', '<=', 'between', 'in', 'not_in'],
  decimal: ['=', '!=', '>', '<', '>=', '<=', 'between', 'in', 'not_in'],
  boolean: ['=', '!='],
  date: ['=', '!=', '>', '<', '>=', '<=', 'between'],
  datetime: ['=', '!=', '>', '<', '>=', '<=', 'between'],
  time: ['=', '!=', '>', '<', '>=', '<=', 'between'],
  array: ['contains', 'in', 'not_in'],
  object: ['=', '!='],
};
