import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { saveAs } from 'file-saver';
import * as Papa from 'papaparse';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import {
  DecisionTable,
  DecisionTableConfig,
  Column,
  Row,
  ColumnValue,
  TestCase,
  TestSuite,
  ExportOptions,
  ImportResult,
  DEFAULT_DECISION_TABLE,
} from '../models/decision-table.model';

@Injectable({
  providedIn: 'root',
})
export class FileManagerService {
  private readonly SUPPORTED_FORMATS = ['json', 'csv', 'excel', 'pdf', 'html', 'markdown'];
  private readonly MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

  constructor() {}

  /**
   * Loads decision table from file
   */
  loadDecisionTable(file: File): Observable<ImportResult> {
    return new Observable((observer) => {
      if (!this.validateFile(file)) {
        setTimeout(() => {
          observer.next({
            success: false,
            errors: ['Invalid file format or size'],
            warnings: [],
            imported_rules: 0,
            skipped_rules: 0,
          });
          observer.complete();
        }, 500); // Minimum loading time
        return;
      }

      const reader = new FileReader();
      const startTime = Date.now();

      reader.onload = (event) => {
        const processFile = () => {
          try {
            const content = event.target?.result as string;
            const result = this.parseFileContent(content, this.getFileExtension(file.name));
            observer.next(result);
            observer.complete();
          } catch (error) {
            observer.next({
              success: false,
              errors: [`Failed to parse file: ${error}`],
              warnings: [],
              imported_rules: 0,
              skipped_rules: 0,
            });
            observer.complete();
          }
        };

        // Ensure minimum loading time of 800ms for UX
        const elapsedTime = Date.now() - startTime;
        const minLoadTime = 800;

        if (elapsedTime < minLoadTime) {
          setTimeout(processFile, minLoadTime - elapsedTime);
        } else {
          processFile();
        }
      };

      reader.onerror = () => {
        const elapsedTime = Date.now() - startTime;
        const minLoadTime = 500;

        const sendError = () => {
          observer.next({
            success: false,
            errors: ['Failed to read file'],
            warnings: [],
            imported_rules: 0,
            skipped_rules: 0,
          });
          observer.complete();
        };

        if (elapsedTime < minLoadTime) {
          setTimeout(sendError, minLoadTime - elapsedTime);
        } else {
          sendError();
        }
      };

      reader.readAsText(file);
    });
  }

  /**
   * Loads decision table from URL
   */
  loadDecisionTableFromUrl(url: string): Observable<ImportResult> {
    return new Observable((observer) => {
      fetch(url)
        .then((response) => {
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          return response.text();
        })
        .then((content) => {
          const extension = this.getFileExtension(url);
          const result = this.parseFileContent(content, extension);
          observer.next(result);
          observer.complete();
        })
        .catch((error) => {
          observer.next({
            success: false,
            errors: [`Failed to load from URL: ${error.message}`],
            warnings: [],
            imported_rules: 0,
            skipped_rules: 0,
          });
          observer.complete();
        });
    });
  }

  /**
   * Exports decision table to specified format
   */
  exportDecisionTable(
    decisionTable: DecisionTable,
    filename: string,
    options: ExportOptions,
  ): Observable<boolean> {
    return of(null).pipe(
      map(() => {
        switch (options.format) {
          case 'json':
            return this.exportAsJson(decisionTable, filename, options);
          case 'csv':
            return this.exportAsCsv(decisionTable, filename, options);
          case 'excel':
            return this.exportAsExcel(decisionTable, filename, options);
          case 'pdf':
            return this.exportAsPdf(decisionTable, filename, options);
          case 'html':
            return this.exportAsHtml(decisionTable, filename, options);
          case 'markdown':
            return this.exportAsMarkdown(decisionTable, filename, options);
          default:
            throw new Error(`Unsupported export format: ${options.format}`);
        }
      }),
      catchError((error) => {
        console.error('Export failed:', error);
        return of(false);
      }),
    );
  }

  /**
   * Loads test cases from file
   */
  loadTestCases(file: File): Observable<TestCase[]> {
    return new Observable((observer) => {
      if (!this.validateFile(file)) {
        observer.error('Invalid file format or size');
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const content = event.target?.result as string;
          const testCases = this.parseTestCasesContent(content, this.getFileExtension(file.name));
          observer.next(testCases);
          observer.complete();
        } catch (error) {
          observer.error(`Failed to parse test cases: ${error}`);
        }
      };

      reader.onerror = () => observer.error('Failed to read file');
      reader.readAsText(file);
    });
  }

  /**
   * Exports test cases to specified format
   */
  exportTestCases(
    testCases: TestCase[],
    filename: string,
    format: 'json' | 'csv' = 'json',
  ): Observable<boolean> {
    return of(null).pipe(
      map(() => {
        if (format === 'json') {
          const blob = new Blob([JSON.stringify(testCases, null, 2)], { type: 'application/json' });
          saveAs(blob, `${filename}.json`);
          return true;
        } else if (format === 'csv') {
          const csvData = this.convertTestCasesToCsv(testCases);
          const blob = new Blob([csvData], { type: 'text/csv' });
          saveAs(blob, `${filename}.csv`);
          return true;
        }
        return false;
      }),
      catchError(() => of(false)),
    );
  }

  /**
   * Creates a backup of the decision table with timestamp
   */
  createBackup(decisionTable: DecisionTable, tableName: string): Observable<boolean> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `${tableName}_backup_${timestamp}`;

    return this.exportDecisionTable(decisionTable, filename, {
      format: 'json',
      include_metadata: true,
      include_test_cases: false,
      include_documentation: true,
    });
  }

  /**
   * Validates decision table structure
   */
  validateDecisionTableStructure(data: any): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!data || typeof data !== 'object') {
      errors.push('Invalid JSON structure');
      return { valid: false, errors };
    }

    if (!data.decision_table) {
      errors.push('Missing decision_table root object');
      return { valid: false, errors };
    }

    const dt = data.decision_table;

    // Check required fields
    if (!dt.version) errors.push('Missing version field');
    if (!dt.match_policy) errors.push('Missing match_policy field');
    if (!dt.no_match_policy) errors.push('Missing no_match_policy field');
    if (!Array.isArray(dt.cols)) errors.push('cols must be an array');
    if (!Array.isArray(dt.rows)) errors.push('rows must be an array');
    if (!Array.isArray(dt.default_row)) errors.push('default_row must be an array');

    // Validate columns
    if (dt.cols) {
      dt.cols.forEach((col: any, index: number) => {
        if (!col.name) errors.push(`Column ${index}: missing name`);
        if (!col.data_type) errors.push(`Column ${index}: missing data_type`);
        if (!col.type || !['evaluate', 'return'].includes(col.type)) {
          errors.push(`Column ${index}: invalid type, must be 'evaluate' or 'return'`);
        }
      });
    }

    // Validate rows
    if (dt.rows) {
      dt.rows.forEach((row: any, rowIndex: number) => {
        if (!Array.isArray(row.cols)) {
          errors.push(`Row ${rowIndex}: cols must be an array`);
          return;
        }

        row.cols.forEach((col: any, colIndex: number) => {
          if (!col.name) errors.push(`Row ${rowIndex}, Col ${colIndex}: missing name`);
          if (col.value === undefined)
            errors.push(`Row ${rowIndex}, Col ${colIndex}: missing value`);
        });
      });
    }

    return { valid: errors.length === 0, errors };
  }

  // Private helper methods

  private validateFile(file: File): boolean {
    if (!file) return false;
    if (file.size > this.MAX_FILE_SIZE) return false;

    const extension = this.getFileExtension(file.name);
    return ['json', 'csv', 'txt'].includes(extension);
  }

  private getFileExtension(filename: string): string {
    return filename.split('.').pop()?.toLowerCase() || '';
  }

  private parseFileContent(content: string, extension: string): ImportResult {
    let decisionTable: DecisionTable;
    let importedRules = 0;
    let skippedRules = 0;
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      if (extension === 'json') {
        const data = JSON.parse(content);
        const validation = this.validateDecisionTableStructure(data);

        if (!validation.valid) {
          return {
            success: false,
            errors: validation.errors,
            warnings,
            imported_rules: 0,
            skipped_rules: 0,
          };
        }

        decisionTable = data as DecisionTable;
        importedRules = decisionTable.decision_table.rows.length;
      } else if (extension === 'csv') {
        decisionTable = this.parseCsvToDecisionTable(content);
        importedRules = decisionTable.decision_table.rows.length;
      } else {
        throw new Error(`Unsupported file format: ${extension}`);
      }

      return {
        success: true,
        decision_table: decisionTable,
        errors,
        warnings,
        imported_rules: importedRules,
        skipped_rules: skippedRules,
      };
    } catch (error) {
      return {
        success: false,
        errors: [`Parse error: ${error}`],
        warnings,
        imported_rules: 0,
        skipped_rules: 0,
      };
    }
  }

  private parseCsvToDecisionTable(csvContent: string): DecisionTable {
    const parseResult = Papa.parse<Record<string, any>>(csvContent, {
      header: true,
      skipEmptyLines: true,
    });

    if (parseResult.errors && parseResult.errors.length > 0) {
      throw new Error(
        `CSV parse errors: ${parseResult.errors.map((e: any) => e.message).join(', ')}`,
      );
    }

    const data = parseResult.data as any[];
    if (data.length === 0) {
      throw new Error('No data found in CSV');
    }

    // Create columns from CSV headers
    const headers = Object.keys(data[0]);
    const cols: Column[] = headers.map((header) => ({
      name: header,
      data_type: this.inferDataType(data, header),
      type: header.includes('_output') || header.includes('_result') ? 'return' : 'evaluate',
    }));

    // Create rows from CSV data
    const rows: Row[] = data.map((rowData) => ({
      cols: headers.map((header) => ({
        name: header,
        value: this.parseValue(
          rowData[header],
          cols.find((c) => c.name === header)?.data_type || 'string',
        ),
      })),
    }));

    return {
      decision_table: {
        version: '1.0',
        match_policy: 'first_match',
        no_match_policy: 'return_default',
        cols,
        rows,
        default_row: cols
          .filter((c) => c.type === 'return')
          .map((c) => ({
            name: c.name,
            value: null,
          })),
        metadata: {
          name: 'Imported from CSV',
          description: 'Decision table imported from CSV file',
          created_date: new Date().toISOString(),
          modified_date: new Date().toISOString(),
          tags: ['imported', 'csv'],
        },
      },
    };
  }

  private inferDataType(
    data: any[],
    columnName: string,
  ): 'string' | 'integer' | 'decimal' | 'boolean' {
    const values = data
      .map((row) => row[columnName])
      .filter((v) => v !== null && v !== undefined && v !== '');

    if (values.length === 0) return 'string';

    // Check if all values are boolean
    if (
      values.every((v) =>
        ['true', 'false', 'yes', 'no', 'y', 'n', '1', '0'].includes(String(v).toLowerCase()),
      )
    ) {
      return 'boolean';
    }

    // Check if all values are integers
    if (values.every((v) => /^-?\d+$/.test(String(v)))) {
      return 'integer';
    }

    // Check if all values are decimals
    if (values.every((v) => /^-?\d+\.?\d*$/.test(String(v)) && !isNaN(Number(v)))) {
      return 'decimal';
    }

    return 'string';
  }

  private parseValue(value: any, dataType: string): any {
    if (value === null || value === undefined || value === '') return null;

    switch (dataType) {
      case 'integer':
        return parseInt(String(value), 10);
      case 'decimal':
        return parseFloat(String(value));
      case 'boolean':
        const strValue = String(value).toLowerCase();
        return ['true', 'yes', 'y', '1'].includes(strValue);
      default:
        return String(value);
    }
  }

  private parseTestCasesContent(content: string, extension: string): TestCase[] {
    if (extension === 'json') {
      const data = JSON.parse(content);
      if (Array.isArray(data)) {
        return data.map((tc, index) => ({
          id: tc.id || `test_${index}`,
          name: tc.name || `Test Case ${index + 1}`,
          description: tc.description || '',
          inputs: tc.inputs || {},
          expected_outputs: tc.expected_outputs || {},
          status: 'pending',
          created_date: tc.created_date || new Date().toISOString(),
          tags: tc.tags || [],
        }));
      }
    } else if (extension === 'csv') {
      const parseResult = Papa.parse<Record<string, any>>(content, {
        header: true,
        skipEmptyLines: true,
      });

      if (!parseResult.data) {
        return [];
      }

      return parseResult.data.map((row: any, index: number) => ({
        id: row.id || `test_${index}`,
        name: row.name || `Test Case ${index + 1}`,
        description: row.description || '',
        inputs: this.extractInputsFromRow(row, 'input_'),
        expected_outputs: this.extractInputsFromRow(row, 'expected_'),
        status: 'pending',
        created_date: new Date().toISOString(),
        tags: row.tags ? row.tags.split(',').map((t: string) => t.trim()) : [],
      }));
    }

    throw new Error(`Unsupported test case format: ${extension}`);
  }

  private extractInputsFromRow(row: any, prefix: string): Record<string, any> {
    const result: Record<string, any> = {};
    Object.keys(row).forEach((key) => {
      if (key.startsWith(prefix)) {
        const fieldName = key.substring(prefix.length);
        result[fieldName] = row[key];
      }
    });
    return result;
  }

  private exportAsJson(
    decisionTable: DecisionTable,
    filename: string,
    options: ExportOptions,
  ): boolean {
    let exportData: any = { ...decisionTable };

    if (!options.include_metadata && exportData.decision_table.metadata) {
      delete exportData.decision_table.metadata;
    }

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    saveAs(blob, `${filename}.json`);
    return true;
  }

  private exportAsCsv(
    decisionTable: DecisionTable,
    filename: string,
    options: ExportOptions,
  ): boolean {
    const config = decisionTable.decision_table;
    const headers = config.cols.map((col) => col.name);

    const rows = config.rows.map((row) => {
      const csvRow: any = {};
      headers.forEach((header) => {
        const colValue = row.cols.find((col) => col.name === header);
        csvRow[header] = colValue ? colValue.value : '';
      });
      return csvRow;
    });

    const csvContent = Papa.unparse({
      fields: headers,
      data: rows,
    });

    const blob = new Blob([csvContent], { type: 'text/csv' });
    saveAs(blob, `${filename}.csv`);
    return true;
  }

  private exportAsExcel(
    decisionTable: DecisionTable,
    filename: string,
    options: ExportOptions,
  ): boolean {
    // For now, export as CSV since we don't have Excel library
    // In a real implementation, you would use a library like xlsx
    return this.exportAsCsv(decisionTable, filename, options);
  }

  private exportAsPdf(
    decisionTable: DecisionTable,
    filename: string,
    options: ExportOptions,
  ): boolean {
    const doc = new jsPDF();
    const config = decisionTable.decision_table;

    // Add title
    doc.setFontSize(16);
    doc.text('Decision Table', 10, 10);

    // Add metadata if included
    if (options.include_metadata && config.metadata) {
      doc.setFontSize(12);
      doc.text(`Name: ${config.metadata.name || 'Unnamed'}`, 10, 25);
      doc.text(`Description: ${config.metadata.description || 'No description'}`, 10, 35);
      doc.text(`Version: ${config.version}`, 10, 45);
    }

    // Add table data (simplified)
    let yPosition = options.include_metadata ? 60 : 25;
    doc.setFontSize(10);

    config.cols.forEach((col, index) => {
      doc.text(`${col.name} (${col.type})`, 10, yPosition + index * 10);
    });

    doc.save(`${filename}.pdf`);
    return true;
  }

  private exportAsHtml(
    decisionTable: DecisionTable,
    filename: string,
    options: ExportOptions,
  ): boolean {
    const config = decisionTable.decision_table;
    let html = `
<!DOCTYPE html>
<html>
<head>
    <title>Decision Table</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        table { border-collapse: collapse; width: 100%; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; }
        .evaluate { background-color: #e3f2fd; }
        .return { background-color: #e8f5e8; }
    </style>
</head>
<body>
    <h1>Decision Table</h1>
`;

    if (options.include_metadata && config.metadata) {
      html += `
    <h2>Metadata</h2>
    <p><strong>Name:</strong> ${config.metadata.name || 'Unnamed'}</p>
    <p><strong>Description:</strong> ${config.metadata.description || 'No description'}</p>
    <p><strong>Version:</strong> ${config.version}</p>
    <p><strong>Match Policy:</strong> ${config.match_policy}</p>
`;
    }

    html += `
    <h2>Rules</h2>
    <table>
        <thead>
            <tr>
                <th>Rule #</th>
`;

    config.cols.forEach((col) => {
      const className = col.type === 'evaluate' ? 'evaluate' : 'return';
      html += `<th class="${className}">${col.name}</th>`;
    });

    html += `
            </tr>
        </thead>
        <tbody>
`;

    config.rows.forEach((row, index) => {
      html += `<tr><td>${index + 1}</td>`;
      config.cols.forEach((col) => {
        const colValue = row.cols.find((c) => c.name === col.name);
        html += `<td>${colValue ? colValue.value : ''}</td>`;
      });
      html += '</tr>';
    });

    html += `
        </tbody>
    </table>
</body>
</html>
`;

    const blob = new Blob([html], { type: 'text/html' });
    saveAs(blob, `${filename}.html`);
    return true;
  }

  private exportAsMarkdown(
    decisionTable: DecisionTable,
    filename: string,
    options: ExportOptions,
  ): boolean {
    const config = decisionTable.decision_table;
    let markdown = `# Decision Table\n\n`;

    if (options.include_metadata && config.metadata) {
      markdown += `## Metadata\n\n`;
      markdown += `- **Name:** ${config.metadata.name || 'Unnamed'}\n`;
      markdown += `- **Description:** ${config.metadata.description || 'No description'}\n`;
      markdown += `- **Version:** ${config.version}\n`;
      markdown += `- **Match Policy:** ${config.match_policy}\n\n`;
    }

    markdown += `## Rules\n\n`;
    markdown += `| Rule # |`;

    config.cols.forEach((col) => {
      markdown += ` ${col.name} |`;
    });
    markdown += '\n|--------|';

    config.cols.forEach(() => {
      markdown += '--------|';
    });
    markdown += '\n';

    config.rows.forEach((row, index) => {
      markdown += `| ${index + 1} |`;
      config.cols.forEach((col) => {
        const colValue = row.cols.find((c) => c.name === col.name);
        markdown += ` ${colValue ? colValue.value : ''} |`;
      });
      markdown += '\n';
    });

    const blob = new Blob([markdown], { type: 'text/markdown' });
    saveAs(blob, `${filename}.md`);
    return true;
  }

  private convertTestCasesToCsv(testCases: TestCase[]): string {
    if (testCases.length === 0) return '';

    // Get all unique input and output keys
    const inputKeys = new Set<string>();
    const outputKeys = new Set<string>();

    testCases.forEach((tc) => {
      Object.keys(tc.inputs).forEach((key) => inputKeys.add(key));
      Object.keys(tc.expected_outputs).forEach((key) => outputKeys.add(key));
    });

    const headers = [
      'id',
      'name',
      'description',
      'status',
      ...Array.from(inputKeys).map((key) => `input_${key}`),
      ...Array.from(outputKeys).map((key) => `expected_${key}`),
    ];

    const rows = testCases.map((tc) => {
      const row: any = {
        id: tc.id,
        name: tc.name,
        description: tc.description || '',
        status: tc.status,
      };

      inputKeys.forEach((key) => {
        row[`input_${key}`] = tc.inputs[key] || '';
      });

      outputKeys.forEach((key) => {
        row[`expected_${key}`] = tc.expected_outputs[key] || '';
      });

      return row;
    });

    return Papa.unparse({
      fields: headers,
      data: rows,
    });
  }
}
