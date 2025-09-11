import {
  DecisionTable,
  DecisionTableConfig,
  Column,
  Row,
  ColumnValue,
  DataType,
  ComparisonOperator,
  DATA_TYPE_VALIDATORS,
  COMPARISON_OPERATORS_BY_TYPE
} from '../models/decision-table.model';

/**
 * Rule evaluation utility functions
 */
export class RuleEngineUtil {

  /**
   * Evaluates a single condition against input value
   */
  static evaluateCondition(
    inputValue: any,
    ruleValue: any,
    operator: ComparisonOperator = '=',
    dataType: DataType
  ): boolean {
    try {
      // Handle null/undefined cases
      if (inputValue === null || inputValue === undefined) {
        return ruleValue === null || ruleValue === undefined;
      }

      // Convert values based on data type
      const convertedInput = this.convertValue(inputValue, dataType);
      const convertedRule = this.convertValue(ruleValue, dataType);

      // Perform comparison based on operator
      switch (operator) {
        case '=':
          return this.strictEqual(convertedInput, convertedRule);

        case '!=':
          return !this.strictEqual(convertedInput, convertedRule);

        case '>':
          return this.compareNumeric(convertedInput, convertedRule, '>');

        case '<':
          return this.compareNumeric(convertedInput, convertedRule, '<');

        case '>=':
          return this.compareNumeric(convertedInput, convertedRule, '>=');

        case '<=':
          return this.compareNumeric(convertedInput, convertedRule, '<=');

        case 'in':
          return this.evaluateInOperator(convertedInput, convertedRule);

        case 'not_in':
          return !this.evaluateInOperator(convertedInput, convertedRule);

        case 'contains':
          return this.evaluateContains(convertedInput, convertedRule);

        case 'starts_with':
          return String(convertedInput).toLowerCase().startsWith(String(convertedRule).toLowerCase());

        case 'ends_with':
          return String(convertedInput).toLowerCase().endsWith(String(convertedRule).toLowerCase());

        case 'regex':
          return this.evaluateRegex(convertedInput, convertedRule);

        case 'between':
          return this.evaluateBetween(convertedInput, convertedRule);

        default:
          console.warn(`Unsupported operator: ${operator}. Using equality comparison.`);
          return this.strictEqual(convertedInput, convertedRule);
      }
    } catch (error) {
      console.error('Error evaluating condition:', error);
      return false;
    }
  }

  /**
   * Validates if a value matches the expected data type
   */
  static validateDataType(value: any, dataType: DataType): boolean {
    const validator = DATA_TYPE_VALIDATORS[dataType];
    return validator ? validator(value) : true;
  }

  /**
   * Gets supported operators for a data type
   */
  static getSupportedOperators(dataType: DataType): ComparisonOperator[] {
    return COMPARISON_OPERATORS_BY_TYPE[dataType] || ['=', '!='];
  }

  /**
   * Converts a value to the appropriate type
   */
  static convertValue(value: any, dataType: DataType): any {
    if (value === null || value === undefined) {
      return value;
    }

    try {
      switch (dataType) {
        case 'string':
          return String(value);

        case 'integer':
          const intValue = parseInt(String(value), 10);
          return isNaN(intValue) ? 0 : intValue;

        case 'decimal':
          const floatValue = parseFloat(String(value));
          return isNaN(floatValue) ? 0.0 : floatValue;

        case 'boolean':
          if (typeof value === 'boolean') return value;
          const strValue = String(value).toLowerCase();
          return strValue === 'true' || strValue === 'yes' || strValue === 'y' || strValue === '1';

        case 'date':
        case 'datetime':
          if (value instanceof Date) return value;
          const dateValue = new Date(value);
          return isNaN(dateValue.getTime()) ? new Date(0) : dateValue;

        case 'time':
          // For time, we expect HH:MM or HH:MM:SS format
          if (typeof value === 'string' && /^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/.test(value)) {
            return value;
          }
          return '00:00:00';

        case 'array':
          if (Array.isArray(value)) return value;
          if (typeof value === 'string') {
            try {
              return JSON.parse(value);
            } catch {
              return value.split(',').map(item => item.trim());
            }
          }
          return [value];

        case 'object':
          if (typeof value === 'object' && value !== null) return value;
          if (typeof value === 'string') {
            try {
              return JSON.parse(value);
            } catch {
              return { value };
            }
          }
          return { value };

        default:
          return value;
      }
    } catch (error) {
      console.warn(`Failed to convert value ${value} to type ${dataType}:`, error);
      return value;
    }
  }

  /**
   * Formats a value for display based on data type
   */
  static formatValue(value: any, dataType: DataType): string {
    if (value === null || value === undefined) {
      return '<null>';
    }

    try {
      switch (dataType) {
        case 'boolean':
          return value ? 'Yes' : 'No';

        case 'date':
          if (value instanceof Date) {
            return value.toLocaleDateString();
          }
          return new Date(value).toLocaleDateString();

        case 'datetime':
          if (value instanceof Date) {
            return value.toLocaleString();
          }
          return new Date(value).toLocaleString();

        case 'time':
          return String(value);

        case 'decimal':
          return typeof value === 'number' ? value.toFixed(2) : String(value);

        case 'integer':
          return String(value);

        case 'array':
          if (Array.isArray(value)) {
            return value.join(', ');
          }
          return String(value);

        case 'object':
          if (typeof value === 'object') {
            return JSON.stringify(value, null, 2);
          }
          return String(value);

        default:
          return String(value);
      }
    } catch (error) {
      console.warn('Error formatting value:', error);
      return String(value);
    }
  }

  /**
   * Validates a rule structure
   */
  static validateRule(rule: Row, columns: Column[]): string[] {
    const errors: string[] = [];

    // Check if rule has all required columns
    const requiredColumns = columns.filter(col => col.required);
    requiredColumns.forEach(column => {
      const ruleColumn = rule.cols.find(col => col.name === column.name);
      if (!ruleColumn || ruleColumn.value === null || ruleColumn.value === undefined) {
        errors.push(`Missing required value for column: ${column.name}`);
      }
    });

    // Check if rule has any undefined columns
    rule.cols.forEach(ruleCol => {
      const columnDef = columns.find(col => col.name === ruleCol.name);
      if (!columnDef) {
        errors.push(`Unknown column: ${ruleCol.name}`);
      } else {
        // Validate data type
        if (!this.validateDataType(ruleCol.value, columnDef.data_type)) {
          errors.push(`Invalid data type for column ${ruleCol.name}: expected ${columnDef.data_type}`);
        }

        // Validate operator compatibility
        if (ruleCol.operator && !this.getSupportedOperators(columnDef.data_type).includes(ruleCol.operator)) {
          errors.push(`Unsupported operator ${ruleCol.operator} for data type ${columnDef.data_type} in column ${ruleCol.name}`);
        }
      }
    });

    return errors;
  }

  /**
   * Calculates complexity score for a decision table
   */
  static calculateComplexityScore(config: DecisionTableConfig): number {
    let score = 0;

    // Base score for number of columns
    score += config.cols.length * 2;

    // Score for number of rules
    score += config.rows.length;

    // Additional score for complex data types
    config.cols.forEach(col => {
      switch (col.data_type) {
        case 'array':
        case 'object':
        case 'datetime':
          score += 2;
          break;
        case 'decimal':
        case 'date':
          score += 1;
          break;
      }
    });

    // Score for complex operators
    config.rows.forEach(rule => {
      rule.cols.forEach(col => {
        if (col.operator) {
          switch (col.operator) {
            case 'regex':
            case 'between':
              score += 3;
              break;
            case 'contains':
            case 'starts_with':
            case 'ends_with':
            case 'in':
            case 'not_in':
              score += 2;
              break;
            case '>':
            case '<':
            case '>=':
            case '<=':
              score += 1;
              break;
          }
        }
      });
    });

    return score;
  }

  /**
   * Generates test data for a column
   */
  static generateTestData(column: Column, count: number = 5): any[] {
    const testData: any[] = [];

    for (let i = 0; i < count; i++) {
      let value: any;

      switch (column.data_type) {
        case 'string':
          value = `test_${column.name}_${i}`;
          break;

        case 'integer':
          value = Math.floor(Math.random() * 100) + 1;
          break;

        case 'decimal':
          value = Math.round((Math.random() * 100) * 100) / 100;
          break;

        case 'boolean':
          value = i % 2 === 0;
          break;

        case 'date':
          const date = new Date();
          date.setDate(date.getDate() + (i - count/2));
          value = date.toISOString().split('T')[0];
          break;

        case 'datetime':
          const datetime = new Date();
          datetime.setHours(datetime.getHours() + (i - count/2));
          value = datetime.toISOString();
          break;

        case 'time':
          value = `${String(9 + i).padStart(2, '0')}:${String(30 + (i * 15) % 60).padStart(2, '0')}:00`;
          break;

        case 'array':
          value = [`item${i}_1`, `item${i}_2`];
          break;

        case 'object':
          value = { key: `value_${i}`, index: i };
          break;

        default:
          value = `default_${i}`;
      }

      testData.push(value);
    }

    return testData;
  }

  // Private helper methods

  private static strictEqual(a: any, b: any): boolean {
    if (typeof a === 'number' && typeof b === 'number') {
      // Handle floating point precision issues
      return Math.abs(a - b) < Number.EPSILON;
    }
    return a === b;
  }

  private static compareNumeric(a: any, b: any, operator: '>' | '<' | '>=' | '<='): boolean {
    const numA = Number(a);
    const numB = Number(b);

    if (isNaN(numA) || isNaN(numB)) {
      return false;
    }

    switch (operator) {
      case '>': return numA > numB;
      case '<': return numA < numB;
      case '>=': return numA >= numB;
      case '<=': return numA <= numB;
      default: return false;
    }
  }

  private static evaluateInOperator(inputValue: any, ruleValue: any): boolean {
    if (Array.isArray(ruleValue)) {
      return ruleValue.some(item => this.strictEqual(inputValue, item));
    }

    if (typeof ruleValue === 'string') {
      const items = ruleValue.split(',').map(item => item.trim());
      return items.some(item => this.strictEqual(inputValue, item));
    }

    return this.strictEqual(inputValue, ruleValue);
  }

  private static evaluateContains(inputValue: any, ruleValue: any): boolean {
    const inputStr = String(inputValue).toLowerCase();
    const ruleStr = String(ruleValue).toLowerCase();
    return inputStr.includes(ruleStr);
  }

  private static evaluateRegex(inputValue: any, ruleValue: any): boolean {
    try {
      const regex = new RegExp(String(ruleValue), 'i');
      return regex.test(String(inputValue));
    } catch (error) {
      console.warn('Invalid regex pattern:', ruleValue);
      return false;
    }
  }

  private static evaluateBetween(inputValue: any, ruleValue: any): boolean {
    if (!Array.isArray(ruleValue) || ruleValue.length !== 2) {
      return false;
    }

    const numValue = Number(inputValue);
    const minValue = Number(ruleValue[0]);
    const maxValue = Number(ruleValue[1]);

    if (isNaN(numValue) || isNaN(minValue) || isNaN(maxValue)) {
      return false;
    }

    return numValue >= minValue && numValue <= maxValue;
  }
}

/**
 * Performance monitoring utilities
 */
export class PerformanceUtil {
  private static measurements: Map<string, number[]> = new Map();

  static startMeasurement(key: string): number {
    return performance.now();
  }

  static endMeasurement(key: string, startTime: number): number {
    const duration = performance.now() - startTime;

    if (!this.measurements.has(key)) {
      this.measurements.set(key, []);
    }

    this.measurements.get(key)!.push(duration);

    // Keep only last 100 measurements
    const measurements = this.measurements.get(key)!;
    if (measurements.length > 100) {
      measurements.splice(0, measurements.length - 100);
    }

    return duration;
  }

  static getAverageTime(key: string): number {
    const measurements = this.measurements.get(key);
    if (!measurements || measurements.length === 0) {
      return 0;
    }

    const sum = measurements.reduce((acc, time) => acc + time, 0);
    return sum / measurements.length;
  }

  static getPerformanceReport(): Record<string, { avg: number; count: number; min: number; max: number }> {
    const report: Record<string, { avg: number; count: number; min: number; max: number }> = {};

    this.measurements.forEach((times, key) => {
      if (times.length > 0) {
        const sum = times.reduce((acc, time) => acc + time, 0);
        report[key] = {
          avg: sum / times.length,
          count: times.length,
          min: Math.min(...times),
          max: Math.max(...times)
        };
      }
    });

    return report;
  }

  static clearMeasurements(): void {
    this.measurements.clear();
  }
}

/**
 * Rule optimization utilities
 */
export class OptimizationUtil {

  /**
   * Suggests optimizations for a decision table
   */
  static analyzePerfomance(config: DecisionTableConfig): Array<{
    type: 'optimization' | 'warning' | 'suggestion';
    message: string;
    impact: 'high' | 'medium' | 'low';
  }> {
    const suggestions: Array<{
      type: 'optimization' | 'warning' | 'suggestion';
      message: string;
      impact: 'high' | 'medium' | 'low';
    }> = [];

    // Check for duplicate rules
    const duplicates = this.findDuplicateRules(config);
    if (duplicates.length > 0) {
      suggestions.push({
        type: 'warning',
        message: `Found ${duplicates.length} duplicate rule(s). Consider consolidating them.`,
        impact: 'high'
      });
    }

    // Check for unreachable rules
    const unreachable = this.findUnreachableRules(config);
    if (unreachable.length > 0) {
      suggestions.push({
        type: 'warning',
        message: `Found ${unreachable.length} potentially unreachable rule(s).`,
        impact: 'medium'
      });
    }

    // Check rule order optimization
    if (this.shouldOptimizeRuleOrder(config)) {
      suggestions.push({
        type: 'optimization',
        message: 'Consider reordering rules to place more frequently matched rules first.',
        impact: 'medium'
      });
    }

    // Check for complex operators
    const complexOperators = this.findComplexOperators(config);
    if (complexOperators > 5) {
      suggestions.push({
        type: 'suggestion',
        message: 'Consider simplifying complex operators (regex, contains) for better performance.',
        impact: 'low'
      });
    }

    return suggestions;
  }

  private static findDuplicateRules(config: DecisionTableConfig): number[] {
    const duplicates: number[] = [];
    const evaluateColumns = config.cols.filter(col => col.type === 'evaluate');

    for (let i = 0; i < config.rows.length; i++) {
      for (let j = i + 1; j < config.rows.length; j++) {
        const rule1 = config.rows[i];
        const rule2 = config.rows[j];

        let identical = true;
        for (const column of evaluateColumns) {
          const value1 = rule1.cols.find(col => col.name === column.name)?.value;
          const value2 = rule2.cols.find(col => col.name === column.name)?.value;

          if (value1 !== value2) {
            identical = false;
            break;
          }
        }

        if (identical && !duplicates.includes(j)) {
          duplicates.push(j);
        }
      }
    }

    return duplicates;
  }

  private static findUnreachableRules(config: DecisionTableConfig): number[] {
    // Simplified check - in a real implementation, this would be more sophisticated
    return [];
  }

  private static shouldOptimizeRuleOrder(config: DecisionTableConfig): boolean {
    // Simple heuristic - if we have many rules and first_match policy
    return config.rows.length > 10 && config.match_policy === 'first_match';
  }

  private static findComplexOperators(config: DecisionTableConfig): number {
    let count = 0;
    const complexOps = ['regex', 'contains', 'starts_with', 'ends_with'];

    config.rows.forEach(rule => {
      rule.cols.forEach(col => {
        if (col.operator && complexOps.includes(col.operator)) {
          count++;
        }
      });
    });

    return count;
  }
}
