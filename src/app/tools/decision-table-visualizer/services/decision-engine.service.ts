import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import * as _ from 'lodash';
import {
  DecisionTable,
  DecisionTableConfig,
  Column,
  Row,
  ColumnValue,
  EvaluationResult,
  ExecutionTrace,
  TestCase,
  CoverageReport,
  RuleHitCount,
  ValidationResult,
  ValidationError,
  RuleConflict,
  DataType,
  ComparisonOperator,
  DATA_TYPE_VALIDATORS,
  COMPARISON_OPERATORS_BY_TYPE,
  ValidationWarning,
} from '../models/decision-table.model';

@Injectable({
  providedIn: 'root',
})
export class DecisionEngineService {
  private executionHistory: ExecutionTrace[][] = [];
  private ruleHitCounts: Map<string, RuleHitCount[]> = new Map();

  constructor() {}

  /**
   * Evaluates input against decision table and returns result
   */
  evaluate(
    decisionTable: DecisionTable,
    inputs: Record<string, any>,
  ): Observable<EvaluationResult> {
    const startTime = performance.now();
    const trace: ExecutionTrace[] = [];
    const config = decisionTable.decision_table;

    return of(null).pipe(
      map(() => {
        this.addTrace(
          trace,
          0,
          undefined,
          'evaluation_start',
          true,
          `Starting evaluation with inputs: ${JSON.stringify(inputs)}`,
        );

        // Validate inputs
        const inputValidation = this.validateInputs(config, inputs);
        if (!inputValidation.valid) {
          throw new Error(
            `Input validation failed: ${inputValidation.errors.map((e) => e.message).join(', ')}`,
          );
        }

        // Find matching rule
        const matchResult = this.findMatchingRule(config, inputs, trace);

        let outputs: Record<string, any>;
        let usedDefault = false;

        if (matchResult.matchedRuleIndex !== -1) {
          // Use matched rule outputs
          outputs = this.extractRuleOutputs(config, matchResult.matchedRuleIndex);
          this.addTrace(
            trace,
            trace.length,
            matchResult.matchedRuleIndex,
            'rule_matched',
            true,
            `Rule ${matchResult.matchedRuleIndex} matched. Outputs: ${JSON.stringify(outputs)}`,
          );

          // Update hit counts
          this.updateRuleHitCounts(decisionTable, matchResult.matchedRuleIndex);
        } else {
          // Use default values
          outputs = this.getDefaultOutputs(config);
          usedDefault = true;
          this.addTrace(
            trace,
            trace.length,
            undefined,
            'default_used',
            true,
            `No rules matched. Using defaults: ${JSON.stringify(outputs)}`,
          );
        }

        const endTime = performance.now();
        const executionTime = endTime - startTime;

        this.addTrace(
          trace,
          trace.length,
          undefined,
          'evaluation_complete',
          true,
          `Evaluation completed in ${executionTime.toFixed(2)}ms`,
        );

        const result: EvaluationResult = {
          matched: matchResult.matchedRuleIndex !== -1,
          matched_rule_index:
            matchResult.matchedRuleIndex !== -1 ? matchResult.matchedRuleIndex : undefined,
          outputs,
          execution_trace: trace,
          execution_time: executionTime,
          used_default: usedDefault,
        };

        // Store execution history
        this.executionHistory.push(trace);
        if (this.executionHistory.length > 1000) {
          this.executionHistory.shift(); // Keep last 1000 executions
        }

        return result;
      }),
      catchError((error) => {
        const endTime = performance.now();
        const executionTime = endTime - startTime;

        this.addTrace(
          trace,
          trace.length,
          undefined,
          'evaluation_error',
          false,
          `Evaluation failed: ${error.message}`,
        );

        return of({
          matched: false,
          outputs: {},
          execution_trace: trace,
          execution_time: executionTime,
          used_default: true,
        } as EvaluationResult);
      }),
    );
  }

  /**
   * Evaluates multiple test cases against decision table
   */
  evaluateTestCases(decisionTable: DecisionTable, testCases: TestCase[]): Observable<TestCase[]> {
    return of(testCases).pipe(
      map((cases) => {
        return cases.map((testCase) => {
          const result = this.evaluateSync(decisionTable, testCase.inputs);

          const updatedTestCase: TestCase = {
            ...testCase,
            actual_outputs: result.outputs,
            execution_time: result.execution_time,
            status: this.compareOutputs(testCase.expected_outputs, result.outputs)
              ? 'pass'
              : 'fail',
            last_run: new Date().toISOString(),
          };

          return updatedTestCase;
        });
      }),
    );
  }

  /**
   * Generates coverage report based on test execution
   */
  generateCoverageReport(
    decisionTable: DecisionTable,
    tableName: string,
  ): Observable<CoverageReport> {
    return of(null).pipe(
      map(() => {
        const config = decisionTable.decision_table;
        const totalRules = config.rows.length;
        const hitCounts = this.ruleHitCounts.get(tableName) || [];

        const coveredRules = hitCounts.filter((hc) => hc.hit_count > 0).length;
        const uncoveredRuleIndices = [];

        for (let i = 0; i < totalRules; i++) {
          const hitCount = hitCounts.find((hc) => hc.rule_index === i);
          if (!hitCount || hitCount.hit_count === 0) {
            uncoveredRuleIndices.push(i);
          }
        }

        const report: CoverageReport = {
          table_name: tableName,
          total_rules: totalRules,
          covered_rules: coveredRules,
          coverage_percentage: totalRules > 0 ? (coveredRules / totalRules) * 100 : 0,
          uncovered_rule_indices: uncoveredRuleIndices,
          rule_hit_counts: hitCounts,
          generated_date: new Date().toISOString(),
        };

        return report;
      }),
    );
  }

  /**
   * Validates decision table structure and logic
   */
  validateDecisionTable(decisionTable: DecisionTable): Observable<ValidationResult> {
    return of(null).pipe(
      map(() => {
        const errors: ValidationError[] = [];
        const warnings: ValidationWarning[] = [];
        const config = decisionTable.decision_table;

        // Validate columns
        this.validateColumns(config, errors, warnings);

        // Validate rows
        this.validateRows(config, errors, warnings);

        // Check for rule conflicts
        const conflicts = this.detectRuleConflicts(config);
        conflicts.forEach((conflict) => {
          errors.push({
            type: 'duplicate_rule',
            message: conflict.description,
            severity: 'warning',
            location: { rule_index: conflict.rule1_index },
          });
        });

        return {
          valid: errors.length === 0,
          errors,
          warnings,
          suggestions: [],
        };
      }),
    );
  }

  /**
   * Detects conflicts between rules
   */
  detectRuleConflicts(config: DecisionTableConfig): RuleConflict[] {
    const conflicts: RuleConflict[] = [];

    for (let i = 0; i < config.rows.length; i++) {
      for (let j = i + 1; j < config.rows.length; j++) {
        const conflict = this.compareRulesForConflict(config, i, j);
        if (conflict) {
          conflicts.push(conflict);
        }
      }
    }

    return conflicts;
  }

  /**
   * Gets execution history
   */
  getExecutionHistory(): ExecutionTrace[][] {
    return [...this.executionHistory];
  }

  /**
   * Clears execution history and hit counts
   */
  clearExecutionData(): void {
    this.executionHistory = [];
    this.ruleHitCounts.clear();
  }

  // Private helper methods

  private evaluateSync(
    decisionTable: DecisionTable,
    inputs: Record<string, any>,
  ): EvaluationResult {
    const startTime = performance.now();
    const trace: ExecutionTrace[] = [];
    const config = decisionTable.decision_table;

    try {
      const matchResult = this.findMatchingRule(config, inputs, trace);
      let outputs: Record<string, any>;
      let usedDefault = false;

      if (matchResult.matchedRuleIndex !== -1) {
        outputs = this.extractRuleOutputs(config, matchResult.matchedRuleIndex);
      } else {
        outputs = this.getDefaultOutputs(config);
        usedDefault = true;
      }

      const endTime = performance.now();

      return {
        matched: matchResult.matchedRuleIndex !== -1,
        matched_rule_index:
          matchResult.matchedRuleIndex !== -1 ? matchResult.matchedRuleIndex : undefined,
        outputs,
        execution_trace: trace,
        execution_time: endTime - startTime,
        used_default: usedDefault,
      };
    } catch (error) {
      const endTime = performance.now();
      return {
        matched: false,
        outputs: {},
        execution_trace: trace,
        execution_time: endTime - startTime,
        used_default: true,
      };
    }
  }

  private findMatchingRule(
    config: DecisionTableConfig,
    inputs: Record<string, any>,
    trace: ExecutionTrace[],
  ): { matchedRuleIndex: number } {
    const evaluateColumns = config.cols.filter((col) => col.type === 'evaluate');

    for (let ruleIndex = 0; ruleIndex < config.rows.length; ruleIndex++) {
      const rule = config.rows[ruleIndex];
      let allConditionsMatch = true;

      this.addTrace(
        trace,
        trace.length,
        ruleIndex,
        `evaluating_rule_${ruleIndex}`,
        true,
        `Evaluating rule ${ruleIndex}`,
      );

      for (const evalColumn of evaluateColumns) {
        const ruleValue = rule.cols.find((col) => col.name === evalColumn.name);
        const inputValue = inputs[evalColumn.name];

        if (!ruleValue) {
          this.addTrace(
            trace,
            trace.length,
            ruleIndex,
            `condition_${evalColumn.name}`,
            false,
            `Rule value not found for column ${evalColumn.name}`,
          );
          allConditionsMatch = false;
          break;
        }

        const conditionMatch = this.evaluateCondition(
          inputValue,
          ruleValue.value,
          ruleValue.operator || '=',
          evalColumn.data_type,
        );

        this.addTrace(
          trace,
          trace.length,
          ruleIndex,
          `condition_${evalColumn.name}`,
          conditionMatch,
          `${evalColumn.name}: ${inputValue} ${ruleValue.operator || '='} ${ruleValue.value} = ${conditionMatch}`,
        );

        if (!conditionMatch) {
          allConditionsMatch = false;
          break;
        }
      }

      if (allConditionsMatch) {
        this.addTrace(
          trace,
          trace.length,
          ruleIndex,
          `rule_matched`,
          true,
          `All conditions matched for rule ${ruleIndex}`,
        );

        if (config.match_policy === 'first_match') {
          return { matchedRuleIndex: ruleIndex };
        }
      } else {
        this.addTrace(
          trace,
          trace.length,
          ruleIndex,
          `rule_not_matched`,
          false,
          `Rule ${ruleIndex} did not match`,
        );
      }
    }

    return { matchedRuleIndex: -1 };
  }

  private evaluateCondition(
    inputValue: any,
    ruleValue: any,
    operator: ComparisonOperator,
    dataType: DataType,
  ): boolean {
    // Handle null/undefined cases
    if (inputValue === null || inputValue === undefined) {
      return ruleValue === null || ruleValue === undefined;
    }

    // Convert values based on data type
    const convertedInput = this.convertValue(inputValue, dataType);
    const convertedRule = this.convertValue(ruleValue, dataType);

    switch (operator) {
      case '=':
        return convertedInput === convertedRule;
      case '!=':
        return convertedInput !== convertedRule;
      case '>':
        return convertedInput > convertedRule;
      case '<':
        return convertedInput < convertedRule;
      case '>=':
        return convertedInput >= convertedRule;
      case '<=':
        return convertedInput <= convertedRule;
      case 'in':
        return Array.isArray(convertedRule) ? convertedRule.includes(convertedInput) : false;
      case 'not_in':
        return Array.isArray(convertedRule) ? !convertedRule.includes(convertedInput) : true;
      case 'contains':
        return String(convertedInput).toLowerCase().includes(String(convertedRule).toLowerCase());
      case 'starts_with':
        return String(convertedInput).toLowerCase().startsWith(String(convertedRule).toLowerCase());
      case 'ends_with':
        return String(convertedInput).toLowerCase().endsWith(String(convertedRule).toLowerCase());
      case 'regex':
        try {
          const regex = new RegExp(String(convertedRule), 'i');
          return regex.test(String(convertedInput));
        } catch {
          return false;
        }
      case 'between':
        if (Array.isArray(convertedRule) && convertedRule.length === 2) {
          return convertedInput >= convertedRule[0] && convertedInput <= convertedRule[1];
        }
        return false;
      default:
        return convertedInput === convertedRule;
    }
  }

  private convertValue(value: any, dataType: DataType): any {
    switch (dataType) {
      case 'integer':
        return parseInt(String(value), 10);
      case 'decimal':
        return parseFloat(String(value));
      case 'boolean':
        if (typeof value === 'boolean') return value;
        const strValue = String(value).toLowerCase();
        return strValue === 'true' || strValue === 'y' || strValue === '1';
      case 'date':
      case 'datetime':
        return new Date(value);
      case 'string':
        return String(value);
      default:
        return value;
    }
  }

  private extractRuleOutputs(config: DecisionTableConfig, ruleIndex: number): Record<string, any> {
    const rule = config.rows[ruleIndex];
    const returnColumns = config.cols.filter((col) => col.type === 'return');
    const outputs: Record<string, any> = {};

    returnColumns.forEach((column) => {
      const ruleValue = rule.cols.find((col) => col.name === column.name);
      if (ruleValue) {
        outputs[column.name] = ruleValue.value;
      }
    });

    return outputs;
  }

  private getDefaultOutputs(config: DecisionTableConfig): Record<string, any> {
    const outputs: Record<string, any> = {};

    config.default_row.forEach((defaultValue) => {
      outputs[defaultValue.name] = defaultValue.value;
    });

    return outputs;
  }

  private validateInputs(
    config: DecisionTableConfig,
    inputs: Record<string, any>,
  ): ValidationResult {
    const errors: ValidationError[] = [];
    const evaluateColumns = config.cols.filter((col) => col.type === 'evaluate');

    evaluateColumns.forEach((column) => {
      const inputValue = inputs[column.name];

      // Check if required input is missing
      if (column.required && (inputValue === null || inputValue === undefined)) {
        errors.push({
          type: 'missing_value',
          message: `Required input '${column.name}' is missing`,
          severity: 'error',
          location: { column_name: column.name },
        });
        return;
      }

      // Validate data type
      if (inputValue !== null && inputValue !== undefined) {
        const validator = DATA_TYPE_VALIDATORS[column.data_type];
        if (validator && !validator(inputValue)) {
          errors.push({
            type: 'type_mismatch',
            message: `Input '${column.name}' has invalid type. Expected ${column.data_type}, got ${typeof inputValue}`,
            severity: 'error',
            location: { column_name: column.name },
          });
        }
      }
    });

    return {
      valid: errors.length === 0,
      errors,
      warnings: [],
      suggestions: [],
    };
  }

  private validateColumns(
    config: DecisionTableConfig,
    errors: ValidationError[],
    warnings: ValidationWarning[],
  ): void {
    const columnNames = new Set<string>();

    config.cols.forEach((column, index) => {
      // Check for duplicate column names
      if (columnNames.has(column.name)) {
        errors.push({
          type: 'duplicate_rule',
          message: `Duplicate column name: ${column.name}`,
          severity: 'error',
          location: { col: index },
        });
      }
      columnNames.add(column.name);

      // Validate data type
      if (!DATA_TYPE_VALIDATORS[column.data_type]) {
        errors.push({
          type: 'invalid_reference',
          message: `Invalid data type: ${column.data_type}`,
          severity: 'error',
          location: { col: index, column_name: column.name },
        });
      }
    });
  }

  private validateRows(
    config: DecisionTableConfig,
    errors: ValidationError[],
    warnings: ValidationWarning[],
  ): void {
    config.rows.forEach((row, rowIndex) => {
      row.cols.forEach((colValue, colIndex) => {
        const columnDef = config.cols.find((col) => col.name === colValue.name);

        if (!columnDef) {
          errors.push({
            type: 'invalid_reference',
            message: `Unknown column reference: ${colValue.name}`,
            severity: 'error',
            location: { row: rowIndex, col: colIndex },
          });
          return;
        }

        // Validate value against column data type
        if (colValue.value !== null && colValue.value !== undefined) {
          const validator = DATA_TYPE_VALIDATORS[columnDef.data_type];
          if (validator && !validator(colValue.value)) {
            warnings.push({
              type: 'performance_issue',
              message: `Value '${colValue.value}' may not match expected type ${columnDef.data_type}`,
              severity: 'warning',
              location: { row: rowIndex, column_name: colValue.name },
            });
          }
        }
      });
    });
  }

  private compareRulesForConflict(
    config: DecisionTableConfig,
    ruleIndex1: number,
    ruleIndex2: number,
  ): RuleConflict | null {
    const rule1 = config.rows[ruleIndex1];
    const rule2 = config.rows[ruleIndex2];
    const evaluateColumns = config.cols.filter((col) => col.type === 'evaluate');

    // Check if all evaluation conditions are identical
    let identicalConditions = true;
    for (const column of evaluateColumns) {
      const value1 = rule1.cols.find((col) => col.name === column.name)?.value;
      const value2 = rule2.cols.find((col) => col.name === column.name)?.value;

      if (value1 !== value2) {
        identicalConditions = false;
        break;
      }
    }

    if (identicalConditions) {
      return {
        rule1_index: ruleIndex1,
        rule2_index: ruleIndex2,
        conflict_type: 'identical_conditions',
        description: `Rules ${ruleIndex1} and ${ruleIndex2} have identical conditions`,
        severity: 'high',
        suggested_resolution: 'Remove duplicate rule or modify conditions',
      };
    }

    return null;
  }

  private compareOutputs(expected: Record<string, any>, actual: Record<string, any>): boolean {
    return _.isEqual(expected, actual);
  }

  private addTrace(
    trace: ExecutionTrace[],
    step: number,
    ruleIndex: number | undefined,
    condition: string,
    result: boolean,
    description: string,
  ): void {
    trace.push({
      step,
      rule_index: ruleIndex,
      condition,
      condition_result: result,
      description,
      timestamp: Date.now(),
    });
  }

  private updateRuleHitCounts(decisionTable: DecisionTable, ruleIndex: number): void {
    const tableName = decisionTable.decision_table.metadata?.name || 'unnamed_table';
    let hitCounts = this.ruleHitCounts.get(tableName) || [];

    let hitCount = hitCounts.find((hc) => hc.rule_index === ruleIndex);
    if (hitCount) {
      hitCount.hit_count++;
      hitCount.last_hit = new Date().toISOString();
    } else {
      const rule = decisionTable.decision_table.rows[ruleIndex];
      const conditions: Record<string, any> = {};

      rule.cols.forEach((col) => {
        const columnDef = decisionTable.decision_table.cols.find(
          (c) => c.name === col.name && c.type === 'evaluate',
        );
        if (columnDef) {
          conditions[col.name] = col.value;
        }
      });

      hitCount = {
        rule_index: ruleIndex,
        hit_count: 1,
        last_hit: new Date().toISOString(),
        conditions,
      };
      hitCounts.push(hitCount);
    }

    this.ruleHitCounts.set(tableName, hitCounts);
  }
}
