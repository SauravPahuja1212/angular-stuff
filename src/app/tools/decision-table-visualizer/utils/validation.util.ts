import {
  DecisionTable,
  DecisionTableConfig,
  Column,
  Row,
  ColumnValue,
  ValidationResult,
  ValidationError,
  ValidationWarning,
  ValidationSuggestion,
  ErrorLocation,
  DataType,
  ComparisonOperator,
  DATA_TYPE_VALIDATORS,
  COMPARISON_OPERATORS_BY_TYPE,
} from '../models/decision-table.model';

/**
 * Comprehensive validation utilities for decision tables
 */
export class ValidationUtil {
  /**
   * Validates entire decision table structure and content
   */
  static validateDecisionTable(decisionTable: DecisionTable): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];
    const suggestions: ValidationSuggestion[] = [];

    if (!decisionTable || !decisionTable.decision_table) {
      errors.push({
        type: 'syntax_error',
        message: 'Invalid decision table structure: missing decision_table root object',
        severity: 'error',
      });
      return { valid: false, errors, warnings, suggestions };
    }

    const config = decisionTable.decision_table;

    // Validate basic structure
    this.validateBasicStructure(config, errors);

    // Validate columns
    this.validateColumns(config, errors, warnings, suggestions);

    // Validate rows
    this.validateRows(config, errors, warnings, suggestions);

    // Validate default row
    this.validateDefaultRow(config, errors, warnings);

    // Validate business logic
    this.validateBusinessLogic(config, errors, warnings, suggestions);

    // Check for optimization opportunities
    this.addOptimizationSuggestions(config, suggestions);

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      suggestions,
    };
  }

  /**
   * Validates basic decision table structure
   */
  private static validateBasicStructure(
    config: DecisionTableConfig,
    errors: ValidationError[],
  ): void {
    // Check required fields
    if (!config.version) {
      errors.push({
        type: 'missing_value',
        message: 'Decision table version is required',
        severity: 'error',
      });
    }

    if (!config.match_policy) {
      errors.push({
        type: 'missing_value',
        message: 'Match policy is required',
        severity: 'error',
      });
    } else if (
      !['first_match', 'all_match', 'priority', 'best_match'].includes(config.match_policy)
    ) {
      errors.push({
        type: 'invalid_reference',
        message: `Invalid match policy: ${config.match_policy}`,
        severity: 'error',
      });
    }

    if (!config.no_match_policy) {
      errors.push({
        type: 'missing_value',
        message: 'No match policy is required',
        severity: 'error',
      });
    } else if (!['return_default', 'throw_error', 'return_null'].includes(config.no_match_policy)) {
      errors.push({
        type: 'invalid_reference',
        message: `Invalid no match policy: ${config.no_match_policy}`,
        severity: 'error',
      });
    }

    if (!Array.isArray(config.cols)) {
      errors.push({
        type: 'type_mismatch',
        message: 'Columns must be an array',
        severity: 'error',
      });
    }

    if (!Array.isArray(config.rows)) {
      errors.push({
        type: 'type_mismatch',
        message: 'Rows must be an array',
        severity: 'error',
      });
    }

    if (!Array.isArray(config.default_row)) {
      errors.push({
        type: 'type_mismatch',
        message: 'Default row must be an array',
        severity: 'error',
      });
    }
  }

  /**
   * Validates column definitions
   */
  private static validateColumns(
    config: DecisionTableConfig,
    errors: ValidationError[],
    warnings: ValidationWarning[],
    suggestions: ValidationSuggestion[],
  ): void {
    if (!config.cols || config.cols.length === 0) {
      errors.push({
        type: 'missing_value',
        message: 'Decision table must have at least one column',
        severity: 'error',
      });
      return;
    }

    const columnNames = new Set<string>();
    let hasEvaluateColumns = false;
    let hasReturnColumns = false;

    config.cols.forEach((column, index) => {
      const location: ErrorLocation = { col: index, column_name: column.name };

      // Validate required column fields
      if (!column.name || column.name.trim() === '') {
        errors.push({
          type: 'missing_value',
          message: `Column at index ${index} is missing name`,
          severity: 'error',
          location,
        });
      }

      if (!column.data_type) {
        errors.push({
          type: 'missing_value',
          message: `Column "${column.name}" is missing data_type`,
          severity: 'error',
          location,
        });
      }

      if (!column.type) {
        errors.push({
          type: 'missing_value',
          message: `Column "${column.name}" is missing type`,
          severity: 'error',
          location,
        });
      }

      // Check for duplicate column names
      if (column.name && columnNames.has(column.name)) {
        errors.push({
          type: 'duplicate_rule',
          message: `Duplicate column name: "${column.name}"`,
          severity: 'error',
          location,
        });
      } else if (column.name) {
        columnNames.add(column.name);
      }

      // Validate data type
      if (column.data_type && !DATA_TYPE_VALIDATORS[column.data_type]) {
        errors.push({
          type: 'invalid_reference',
          message: `Invalid data type "${column.data_type}" for column "${column.name}"`,
          severity: 'error',
          location,
        });
      }

      // Validate column type
      if (column.type && !['evaluate', 'return'].includes(column.type)) {
        errors.push({
          type: 'invalid_reference',
          message: `Invalid column type "${column.type}" for column "${column.name}". Must be "evaluate" or "return"`,
          severity: 'error',
          location,
        });
      } else if (column.type === 'evaluate') {
        hasEvaluateColumns = true;
      } else if (column.type === 'return') {
        hasReturnColumns = true;
      }

      // Validate column name format
      if (column.name && !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(column.name)) {
        warnings.push({
          type: 'inconsistent_naming',
          message: `Column name "${column.name}" should follow naming convention (alphanumeric and underscore only)`,
          location,
          suggestion:
            'Use only letters, numbers, and underscores. Start with a letter or underscore.',
          severity: 'warning',
        });
      }

      // Check for description
      if (!column.description || column.description.trim() === '') {
        suggestions.push({
          type: 'documentation',
          message: `Consider adding a description for column "${column.name}"`,
          location,
        });
      }
    });

    // Check for required column types
    if (!hasEvaluateColumns) {
      errors.push({
        type: 'missing_value',
        message: 'Decision table must have at least one evaluate column (input condition)',
        severity: 'error',
      });
    }

    if (!hasReturnColumns) {
      warnings.push({
        type: 'missing_default',
        message: 'Decision table has no return columns (outputs). This may not be intended.',
        suggestion: 'Add at least one return column to define decision outcomes',
        severity: 'warning',
      });
    }
  }

  /**
   * Validates row data
   */
  private static validateRows(
    config: DecisionTableConfig,
    errors: ValidationError[],
    warnings: ValidationWarning[],
    suggestions: ValidationSuggestion[],
  ): void {
    if (!config.rows || config.rows.length === 0) {
      warnings.push({
        type: 'missing_default',
        message: 'Decision table has no rules defined',
        suggestion: 'Add at least one rule to define decision logic',
        severity: 'warning',
      });
      return;
    }

    const duplicateRules: number[] = [];
    const columnMap = new Map<string, Column>();
    config.cols.forEach((col) => columnMap.set(col.name, col));

    config.rows.forEach((row, rowIndex) => {
      const location: ErrorLocation = { row: rowIndex };

      // Validate row structure
      if (!row.cols || !Array.isArray(row.cols)) {
        errors.push({
          type: 'type_mismatch',
          message: `Row ${rowIndex} must have a cols array`,
          severity: 'error',
          location,
        });
        return;
      }

      // Check for required columns
      const providedColumns = new Set(row.cols.map((col) => col.name));
      const requiredColumns = config.cols.filter((col) => col.required || col.type === 'evaluate');

      requiredColumns.forEach((requiredCol) => {
        if (!providedColumns.has(requiredCol.name)) {
          if (requiredCol.type === 'evaluate') {
            errors.push({
              type: 'missing_value',
              message: `Row ${rowIndex} is missing required evaluate column: ${requiredCol.name}`,
              severity: 'error',
              location: { ...location, column_name: requiredCol.name },
            });
          } else if (requiredCol.required) {
            warnings.push({
              type: 'missing_default',
              message: `Row ${rowIndex} is missing required column: ${requiredCol.name}`,
              location: { ...location, column_name: requiredCol.name },
              severity: 'warning',
            });
          }
        }
      });

      // Validate each column value in the row
      row.cols.forEach((colValue, colIndex) => {
        const colLocation: ErrorLocation = {
          row: rowIndex,
          col: colIndex,
          column_name: colValue.name,
        };

        // Check if column exists in definition
        const columnDef = columnMap.get(colValue.name);
        if (!columnDef) {
          errors.push({
            type: 'invalid_reference',
            message: `Row ${rowIndex} references unknown column: ${colValue.name}`,
            severity: 'error',
            location: colLocation,
          });
          return;
        }

        // Validate value against data type
        if (colValue.value !== null && colValue.value !== undefined) {
          const validator = DATA_TYPE_VALIDATORS[columnDef.data_type];
          if (validator && !validator(colValue.value)) {
            warnings.push({
              type: 'performance_issue',
              message: `Row ${rowIndex}, column "${colValue.name}": value "${colValue.value}" may not match expected type ${columnDef.data_type}`,
              location: colLocation,
              suggestion: `Convert value to ${columnDef.data_type} format`,
              severity: 'warning',
            });
          }
        }

        // Validate operator compatibility
        if (colValue.operator) {
          const supportedOperators = COMPARISON_OPERATORS_BY_TYPE[columnDef.data_type] || [];
          if (!supportedOperators.includes(colValue.operator)) {
            errors.push({
              type: 'invalid_reference',
              message: `Row ${rowIndex}, column "${colValue.name}": operator "${colValue.operator}" is not supported for data type ${columnDef.data_type}`,
              severity: 'error',
              location: colLocation,
            });
          }
        }

        // Check for null values in required columns
        if (columnDef.required && (colValue.value === null || colValue.value === undefined)) {
          errors.push({
            type: 'missing_value',
            message: `Row ${rowIndex}, column "${colValue.name}": required column cannot be null`,
            severity: 'error',
            location: colLocation,
          });
        }
      });

      // Check for duplicate rules
      for (let j = rowIndex + 1; j < config.rows.length; j++) {
        if (
          this.areRulesIdentical(
            row,
            config.rows[j],
            config.cols.filter((c) => c.type === 'evaluate'),
          )
        ) {
          if (!duplicateRules.includes(rowIndex) && !duplicateRules.includes(j)) {
            duplicateRules.push(j);
            warnings.push({
              type: 'redundant_rule',
              message: `Rules ${rowIndex} and ${j} have identical conditions`,
              location: { row: j },
              suggestion: 'Remove duplicate rule or modify conditions to make them unique',
              severity: 'warning',
            });
          }
        }
      }
    });
  }

  /**
   * Validates default row
   */
  private static validateDefaultRow(
    config: DecisionTableConfig,
    errors: ValidationError[],
    warnings: ValidationWarning[],
  ): void {
    if (!config.default_row || config.default_row.length === 0) {
      if (config.no_match_policy === 'return_default') {
        errors.push({
          type: 'missing_value',
          message: 'Default row is required when no_match_policy is "return_default"',
          severity: 'error',
        });
      }
      return;
    }

    const returnColumns = config.cols.filter((col) => col.type === 'return');
    const defaultColumnNames = new Set(config.default_row.map((def) => def.name));

    // Check if all return columns have default values
    returnColumns.forEach((retCol) => {
      if (!defaultColumnNames.has(retCol.name)) {
        warnings.push({
          type: 'missing_default',
          message: `Return column "${retCol.name}" has no default value`,
          suggestion: 'Add a default value for this return column',
          severity: 'warning',
        });
      }
    });

    // Check for unknown columns in default row
    config.default_row.forEach((defaultValue) => {
      const columnDef = config.cols.find((col) => col.name === defaultValue.name);
      if (!columnDef) {
        errors.push({
          type: 'invalid_reference',
          message: `Default row references unknown column: ${defaultValue.name}`,
          severity: 'error',
        });
      } else if (columnDef.type !== 'return') {
        warnings.push({
          type: 'inconsistent_naming',
          message: `Default row contains non-return column: ${defaultValue.name}`,
          suggestion: 'Default values should only be specified for return columns',
          severity: 'warning',
        });
      }
    });
  }

  /**
   * Validates business logic consistency
   */
  private static validateBusinessLogic(
    config: DecisionTableConfig,
    errors: ValidationError[],
    warnings: ValidationWarning[],
    suggestions: ValidationSuggestion[],
  ): void {
    // Check for unreachable rules
    const unreachableRules = this.findUnreachableRules(config);
    unreachableRules.forEach((ruleIndex) => {
      warnings.push({
        type: 'redundant_rule',
        message: `Rule ${ruleIndex} may be unreachable due to previous rules`,
        location: { rule_index: ruleIndex },
        suggestion: 'Review rule order or modify conditions to ensure this rule can be reached',
        severity: 'warning',
      });
    });

    // Check for contradictory outcomes
    this.findContradictoryOutcomes(config).forEach((contradiction) => {
      warnings.push({
        type: 'inconsistent_naming',
        message: `Rules ${contradiction.rule1} and ${contradiction.rule2} have similar conditions but different outcomes`,
        location: { rule_index: contradiction.rule1 },
        suggestion: 'Review these rules to ensure outcomes are intentionally different',
        severity: 'warning',
      });
    });

    // Check coverage completeness
    if (this.hasIncompleteConditionCoverage(config)) {
      suggestions.push({
        type: 'testing',
        message: 'Consider adding test cases to verify complete condition coverage',
        action: 'Generate test cases for all possible condition combinations',
      });
    }
  }

  /**
   * Adds optimization suggestions
   */
  private static addOptimizationSuggestions(
    config: DecisionTableConfig,
    suggestions: ValidationSuggestion[],
  ): void {
    // Suggest rule reordering for performance
    if (config.rows.length > 10 && config.match_policy === 'first_match') {
      suggestions.push({
        type: 'optimization',
        message: 'Consider reordering rules to place more frequently matched rules first',
        action: 'Analyze rule hit frequency and reorder accordingly',
      });
    }

    // Suggest data type optimization
    const complexColumns = config.cols.filter(
      (col) => col.data_type === 'object' || col.data_type === 'array',
    );
    if (complexColumns.length > 0) {
      suggestions.push({
        type: 'optimization',
        message: 'Complex data types (object, array) may impact performance',
        action: 'Consider using simpler data types where possible',
      });
    }

    // Suggest adding metadata
    if (!config.metadata || !config.metadata.description) {
      suggestions.push({
        type: 'documentation',
        message: 'Add metadata and description for better maintainability',
        action: 'Add decision table metadata including description, author, and tags',
      });
    }
  }

  // Helper methods

  private static areRulesIdentical(rule1: Row, rule2: Row, evaluateColumns: Column[]): boolean {
    for (const column of evaluateColumns) {
      const value1 = rule1.cols.find((col) => col.name === column.name)?.value;
      const value2 = rule2.cols.find((col) => col.name === column.name)?.value;
      const operator1 = rule1.cols.find((col) => col.name === column.name)?.operator || '=';
      const operator2 = rule2.cols.find((col) => col.name === column.name)?.operator || '=';

      if (value1 !== value2 || operator1 !== operator2) {
        return false;
      }
    }
    return true;
  }

  private static findUnreachableRules(config: DecisionTableConfig): number[] {
    // Simplified implementation - in practice, this would be more sophisticated
    const unreachable: number[] = [];

    if (config.match_policy === 'first_match') {
      // Check for rules that are completely subsumed by earlier rules
      for (let i = 0; i < config.rows.length; i++) {
        for (let j = i + 1; j < config.rows.length; j++) {
          if (
            this.ruleSubsumes(
              config.rows[i],
              config.rows[j],
              config.cols.filter((c) => c.type === 'evaluate'),
            )
          ) {
            if (!unreachable.includes(j)) {
              unreachable.push(j);
            }
          }
        }
      }
    }

    return unreachable;
  }

  private static ruleSubsumes(rule1: Row, rule2: Row, evaluateColumns: Column[]): boolean {
    // Simplified check - rule1 subsumes rule2 if rule1's conditions are more general
    // This is a basic implementation and would need more sophisticated logic for real use
    return false;
  }

  private static findContradictoryOutcomes(
    config: DecisionTableConfig,
  ): Array<{ rule1: number; rule2: number }> {
    const contradictions: Array<{ rule1: number; rule2: number }> = [];
    const evaluateColumns = config.cols.filter((c) => c.type === 'evaluate');
    const returnColumns = config.cols.filter((c) => c.type === 'return');

    for (let i = 0; i < config.rows.length; i++) {
      for (let j = i + 1; j < config.rows.length; j++) {
        // Check if conditions are similar (within tolerance)
        const conditionsSimilar = this.areConditionsSimilar(
          config.rows[i],
          config.rows[j],
          evaluateColumns,
        );

        // Check if outcomes are different
        const outcomesDifferent = this.areOutcomesDifferent(
          config.rows[i],
          config.rows[j],
          returnColumns,
        );

        if (conditionsSimilar && outcomesDifferent) {
          contradictions.push({ rule1: i, rule2: j });
        }
      }
    }

    return contradictions;
  }

  private static areConditionsSimilar(rule1: Row, rule2: Row, evaluateColumns: Column[]): boolean {
    // Simplified implementation - in practice would have more sophisticated similarity detection
    let similarCount = 0;
    let totalCount = 0;

    for (const column of evaluateColumns) {
      const value1 = rule1.cols.find((col) => col.name === column.name)?.value;
      const value2 = rule2.cols.find((col) => col.name === column.name)?.value;

      if (value1 !== undefined && value2 !== undefined) {
        totalCount++;
        if (value1 === value2) {
          similarCount++;
        }
      }
    }

    return totalCount > 0 && similarCount / totalCount >= 0.8; // 80% similarity threshold
  }

  private static areOutcomesDifferent(rule1: Row, rule2: Row, returnColumns: Column[]): boolean {
    for (const column of returnColumns) {
      const value1 = rule1.cols.find((col) => col.name === column.name)?.value;
      const value2 = rule2.cols.find((col) => col.name === column.name)?.value;

      if (value1 !== value2) {
        return true;
      }
    }
    return false;
  }

  private static hasIncompleteConditionCoverage(config: DecisionTableConfig): boolean {
    // Simplified check - in practice would analyze all possible combinations
    const evaluateColumns = config.cols.filter((c) => c.type === 'evaluate');

    // If we have boolean columns, check if both true/false cases are covered
    const booleanColumns = evaluateColumns.filter((col) => col.data_type === 'boolean');

    for (const boolCol of booleanColumns) {
      const values = config.rows
        .map((row) => row.cols.find((col) => col.name === boolCol.name)?.value)
        .filter((val) => val !== undefined);

      const hasTrue = values.includes(true) || values.includes('true') || values.includes('Y');
      const hasFalse = values.includes(false) || values.includes('false') || values.includes('N');

      if (!hasTrue || !hasFalse) {
        return true; // Incomplete coverage
      }
    }

    return false;
  }
}

/**
 * Input validation utilities
 */
export class InputValidationUtil {
  /**
   * Validates input data against decision table columns
   */
  static validateInputs(inputs: Record<string, any>, columns: Column[]): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];
    const suggestions: ValidationSuggestion[] = [];

    const evaluateColumns = columns.filter((col) => col.type === 'evaluate');

    evaluateColumns.forEach((column) => {
      const inputValue = inputs[column.name];
      const location: ErrorLocation = { column_name: column.name };

      // Check required fields
      if (
        column.required &&
        (inputValue === null || inputValue === undefined || inputValue === '')
      ) {
        errors.push({
          type: 'missing_value',
          message: `Required input '${column.name}' is missing or empty`,
          severity: 'error',
          location,
        });
        return;
      }

      // Validate data type
      if (inputValue !== null && inputValue !== undefined && inputValue !== '') {
        const validator = DATA_TYPE_VALIDATORS[column.data_type];
        if (validator && !validator(inputValue)) {
          errors.push({
            type: 'type_mismatch',
            message: `Input '${column.name}' has invalid type. Expected ${column.data_type}, got ${typeof inputValue}`,
            severity: 'error',
            location,
          });
        }

        // Validate range/format based on data type
        this.validateInputValueFormat(inputValue, column, warnings, location);
      }

      // Check for unused inputs
      if (
        inputValue !== null &&
        inputValue !== undefined &&
        !evaluateColumns.some((col) => col.name === column.name)
      ) {
        warnings.push({
          type: 'unused_column',
          message: `Column "${column.name}" appears to be unused`,
          location,
          severity: 'warning',
        });
      }
    });

    // Check for missing inputs that have no default
    evaluateColumns.forEach((column) => {
      const inputValue = inputs[column.name];
      if ((inputValue === null || inputValue === undefined) && !column.default_value) {
        suggestions.push({
          type: 'testing',
          message: `Consider providing a value for '${column.name}' or set a default value`,
          location: { column_name: column.name },
        });
      }
    });

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      suggestions,
    };
  }

  private static validateInputValueFormat(
    value: any,
    column: Column,
    warnings: ValidationWarning[],
    location: ErrorLocation,
  ): void {
    switch (column.data_type) {
      case 'integer':
        if (!Number.isInteger(Number(value))) {
          warnings.push({
            type: 'performance_issue',
            message: `Input '${column.name}' should be an integer`,
            location,
            severity: 'warning',
          });
        }
        break;

      case 'decimal':
        if (isNaN(Number(value))) {
          warnings.push({
            type: 'performance_issue',
            message: `Input '${column.name}' should be a valid number`,
            location,
            severity: 'warning',
          });
        }
        break;

      case 'date':
      case 'datetime':
        if (isNaN(Date.parse(value))) {
          warnings.push({
            type: 'performance_issue',
            message: `Input '${column.name}' should be a valid date`,
            location,
            severity: 'warning',
          });
        }
        break;

      case 'time':
        if (
          typeof value === 'string' &&
          !/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/.test(value)
        ) {
          warnings.push({
            type: 'performance_issue',
            message: `Input '${column.name}' should be in HH:MM or HH:MM:SS format`,
            location,
            severity: 'warning',
          });
        }
        break;
    }
  }
}
