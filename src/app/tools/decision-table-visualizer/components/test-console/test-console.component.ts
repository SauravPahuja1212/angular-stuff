import { Component, Input, Output, EventEmitter, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormsModule,
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  FormControl,
} from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, takeUntil } from 'rxjs';
import {
  DecisionTable,
  DecisionTableConfig,
  Column,
  TestCase,
  EvaluationResult,
  ExecutionTrace,
  TestStatus,
  DataType,
} from '../../models/decision-table.model';
import { DecisionEngineService } from '../../services/decision-engine.service';
import { FileManagerService } from '../../services/file-manager.service';
import { PersistenceService } from '../../services/persistence.service';

@Component({
  selector: 'app-test-console',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="test-console-container">
      <!-- Header -->
      <div class="console-header">
        <div class="header-left">
          <h3 class="console-title">
            <i class="icon icon-test"></i>
            Test Console
          </h3>
          <div class="console-stats" *ngIf="testResults.length > 0">
            <span class="stat-badge passed">{{ getPassedCount() }} Passed</span>
            <span class="stat-badge failed">{{ getFailedCount() }} Failed</span>
            <span class="stat-badge total">{{ testResults.length }} Total</span>
          </div>
        </div>
        <div class="header-right">
          <button class="btn btn-secondary" (click)="loadTestCases()" [disabled]="!decisionTable">
            Load Tests
          </button>
          <button
            class="btn btn-secondary"
            (click)="exportResults()"
            [disabled]="testResults.length === 0"
          >
            Export Results
          </button>
          <button
            class="btn btn-primary"
            (click)="runAllTests()"
            [disabled]="!decisionTable || testCases.length === 0 || isRunning"
          >
            {{ isRunning ? 'Running...' : 'Run All Tests' }}
          </button>
        </div>
      </div>

      <div class="console-content">
        <!-- Input Form Panel -->
        <div class="input-panel">
          <div class="panel-header">
            <h4>Test Inputs</h4>
            <div class="panel-controls">
              <span class="execution-time" *ngIf="lastEvaluationResult">
                {{ lastEvaluationResult.execution_time.toFixed(2) }}ms
              </span>
              <button
                class="btn btn-small btn-secondary"
                (click)="clearInputs()"
                [disabled]="!hasInputs()"
              >
                Clear
              </button>
              <button
                class="btn btn-small btn-secondary"
                (click)="saveAsTestCase()"
                [disabled]="!hasInputs() || !lastEvaluationResult"
              >
                Save as Test
              </button>
              <button
                class="btn btn-small btn-primary"
                (click)="evaluateInputs()"
                [disabled]="!decisionTable || !hasInputs() || isEvaluating"
              >
                {{ isEvaluating ? 'Testing...' : 'Test' }}
              </button>
            </div>
          </div>

          <form [formGroup]="inputForm" class="input-form" *ngIf="decisionTable">
            <div class="form-group" *ngFor="let column of getInputColumns()">
              <label [for]="column.name" class="form-label">
                {{ column.display_name || column.name }}
                <span class="data-type">({{ column.data_type }})</span>
                <span class="required" *ngIf="column.required">*</span>
              </label>

              <!-- String input -->
              <input
                *ngIf="column.data_type === 'string'"
                type="text"
                [id]="column.name"
                [formControlName]="column.name"
                class="form-control"
                [placeholder]="getPlaceholder(column)"
              />

              <!-- Integer input -->
              <input
                *ngIf="column.data_type === 'integer'"
                type="number"
                [id]="column.name"
                [formControlName]="column.name"
                class="form-control"
                [placeholder]="getPlaceholder(column)"
                step="1"
              />

              <!-- Decimal input -->
              <input
                *ngIf="column.data_type === 'decimal'"
                type="number"
                [id]="column.name"
                [formControlName]="column.name"
                class="form-control"
                [placeholder]="getPlaceholder(column)"
                step="0.01"
              />

              <!-- Boolean input -->
              <select
                *ngIf="column.data_type === 'boolean'"
                [id]="column.name"
                [formControlName]="column.name"
                class="form-control"
              >
                <option value="">Select...</option>
                <option value="true">True</option>
                <option value="false">False</option>
              </select>

              <!-- Date input -->
              <input
                *ngIf="column.data_type === 'date'"
                type="date"
                [id]="column.name"
                [formControlName]="column.name"
                class="form-control"
              />

              <div class="field-help" *ngIf="column.description">
                {{ column.description }}
              </div>
            </div>

            <!-- Quick Input Presets -->
            <div class="quick-presets" *ngIf="testCases.length > 0">
              <label class="form-label">Quick Load:</label>
              <div class="preset-buttons">
                <button
                  type="button"
                  class="btn btn-small btn-outline"
                  *ngFor="let testCase of testCases.slice(0, 5)"
                  (click)="loadTestCaseInputs(testCase)"
                >
                  {{ testCase.name }}
                </button>
              </div>
            </div>
          </form>

          <div class="no-table-message" *ngIf="!decisionTable">
            <i class="icon icon-info"></i>
            Load a decision table to start testing
          </div>
        </div>

        <!-- Results Panel + Recent Scenarios -->
        <div class="results-panel">
          <div class="panel-header">
            <h4>Test Results</h4>
            <div class="panel-controls" *ngIf="lastEvaluationResult">
              <button
                class="btn btn-small btn-secondary"
                (click)="showExecutionTrace = !showExecutionTrace"
              >
                {{ showExecutionTrace ? 'Hide' : 'Show' }} Trace
              </button>
            </div>
          </div>

          <!-- Single Test Result -->
          <div class="single-result" *ngIf="lastEvaluationResult">
            <div class="result-status" [class]="getResultStatusClass()">
              <i class="icon" [class]="getResultIcon()"></i>
              <span class="status-text">{{ getResultStatusText() }}</span>
            </div>

            <div class="result-outputs" *ngIf="lastEvaluationResult.outputs">
              <h5>Outputs:</h5>
              <div class="output-grid">
                <div class="output-item" *ngFor="let output of getOutputEntries()">
                  <span class="output-key">{{ output.key }}:</span>
                  <span class="output-value">{{ formatOutputValue(output.value) }}</span>
                </div>
              </div>
            </div>

            <!-- Execution Trace -->
            <div
              class="execution-trace"
              *ngIf="showExecutionTrace && lastEvaluationResult.execution_trace"
            >
              <h5>Execution Trace:</h5>
              <div class="trace-list">
                <div
                  class="trace-item"
                  *ngFor="let trace of lastEvaluationResult.execution_trace"
                  [class]="getTraceItemClass(trace)"
                >
                  <div class="trace-step">Step {{ trace.step }}</div>
                  <div class="trace-condition">{{ trace.condition }}</div>
                  <div
                    class="trace-result"
                    [class]="trace.condition_result ? 'success' : 'failure'"
                  >
                    {{ trace.condition_result ? '✓' : '✗' }}
                  </div>
                  <div class="trace-description">{{ trace.description }}</div>
                </div>
              </div>
            </div>
          </div>

          <div class="no-results" *ngIf="!lastEvaluationResult">
            <i class="icon icon-test"></i>
            Enter inputs and click "Test" to see results
          </div>

          <!-- Recent Scenarios -->
          <div class="panel-header" *ngIf="recentScenarios.length > 0">
            <h4>Recent Scenarios</h4>
          </div>
          <div class="panel-content" *ngIf="recentScenarios.length > 0">
            <div class="test-cases-list">
              <div class="test-case-item" *ngFor="let sc of recentScenarios; let i = index">
                <div class="test-case-header">
                  <div class="test-case-info">
                    <h5 class="test-case-name">{{ sc.name }}</h5>
                    <p class="test-case-description" *ngIf="sc.description">{{ sc.description }}</p>
                  </div>
                  <div class="test-case-controls">
                    <button class="btn btn-small btn-outline" (click)="loadTestCaseInputs(sc)">
                      Load
                    </button>
                    <button class="btn btn-small btn-outline" (click)="rerunScenario(sc, i)">
                      Re-run
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Test Cases Management -->
      <div class="test-cases-panel" *ngIf="testCases.length > 0 || showTestCases">
        <div class="panel-header">
          <h4>Test Cases ({{ testCases.length }})</h4>
          <div class="panel-controls">
            <button class="btn btn-small btn-secondary" (click)="showTestCases = !showTestCases">
              {{ showTestCases ? 'Hide' : 'Show' }}
            </button>
            <button
              class="btn btn-small btn-secondary"
              (click)="createNewTestCase()"
              [disabled]="!decisionTable"
            >
              New Test
            </button>
          </div>
        </div>

        <div class="test-cases-content" *ngIf="showTestCases">
          <!-- Bulk Test Progress -->
          <div class="bulk-progress" *ngIf="isRunning">
            <div class="progress-bar">
              <div class="progress-fill" [style.width.%]="getBulkProgress()"></div>
            </div>
            <div class="progress-text">
              Running test {{ currentTestIndex + 1 }} of {{ testCases.length }}
            </div>
          </div>

          <!-- Test Cases List -->
          <div class="test-cases-list">
            <div
              class="test-case-item"
              *ngFor="let testCase of testCases; let i = index"
              [class]="getTestCaseClass(testCase)"
            >
              <div class="test-case-header">
                <div class="test-case-info">
                  <h5 class="test-case-name">{{ testCase.name }}</h5>
                  <p class="test-case-description" *ngIf="testCase.description">
                    {{ testCase.description }}
                  </p>
                </div>
                <div class="test-case-controls">
                  <span class="test-status" [class]="testCase.status">
                    {{ getStatusIcon(testCase.status) }} {{ testCase.status }}
                  </span>
                  <button
                    class="btn btn-small btn-outline"
                    (click)="runSingleTest(testCase, i)"
                    [disabled]="isRunning"
                  >
                    Run
                  </button>
                  <button class="btn btn-small btn-outline" (click)="loadTestCaseInputs(testCase)">
                    Load
                  </button>
                  <button class="btn btn-small btn-danger" (click)="deleteTestCase(i)">
                    Delete
                  </button>
                </div>
              </div>

              <!-- Test Case Details -->
              <div class="test-case-details" *ngIf="testCase.status !== 'pending'">
                <div class="test-inputs">
                  <strong>Inputs:</strong>
                  <span class="input-value" *ngFor="let input of getInputEntries(testCase.inputs)">
                    {{ input.key }}: {{ input.value }}
                  </span>
                </div>
                <div class="test-expected">
                  <strong>Expected:</strong>
                  <span
                    class="expected-value"
                    *ngFor="let expected of getInputEntries(testCase.expected_outputs)"
                  >
                    {{ expected.key }}: {{ expected.value }}
                  </span>
                </div>
                <div class="test-actual" *ngIf="testCase.actual_outputs">
                  <strong>Actual:</strong>
                  <span
                    class="actual-value"
                    *ngFor="let actual of getInputEntries(testCase.actual_outputs)"
                    [class]="getActualValueClass(actual, testCase.expected_outputs)"
                  >
                    {{ actual.key }}: {{ actual.value }}
                  </span>
                </div>
                <div class="test-timing" *ngIf="testCase.execution_time">
                  <strong>Execution Time:</strong> {{ testCase.execution_time.toFixed(2) }}ms
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Hidden file input for loading test cases -->
    <input
      type="file"
      #fileInput
      style="display: none"
      accept=".json,.csv"
      (change)="onFileSelected($event)"
    />
  `,
  styleUrls: ['./test-console.component.scss'],
})
export class TestConsoleComponent implements OnInit, OnDestroy {
  @Input() decisionTable: DecisionTable | null = null;
  @Input() tableId: string | null = null;
  @Output() evaluationCompleted = new EventEmitter<EvaluationResult>();
  @Output() testCaseCreated = new EventEmitter<TestCase>();
  @Output() testsUpdated = new EventEmitter<void>();

  // Form and input management
  inputForm: FormGroup = new FormGroup({});

  // Test execution state
  lastEvaluationResult: EvaluationResult | null = null;
  testCases: TestCase[] = [];
  recentScenarios: TestCase[] = [];
  testResults: TestCase[] = [];

  // UI state
  isEvaluating: boolean = false;
  isRunning: boolean = false;
  currentTestIndex: number = 0;
  showExecutionTrace: boolean = false;
  showTestCases: boolean = false;

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private decisionEngine: DecisionEngineService,
    private fileManager: FileManagerService,
    private persistence: PersistenceService
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.setupFormSubscriptions();
    this.loadRecentScenarios();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  ngOnChanges(): void {
    if (this.decisionTable) {
      this.initializeForm();
    }
    this.loadRecentScenarios();
  }

  // Form initialization and management
  private initializeForm(): void {
    if (!this.decisionTable) {
      this.inputForm = new FormGroup({});
      return;
    }

    const formControls: { [key: string]: FormControl } = {};

    this.getInputColumns().forEach((column) => {
      formControls[column.name] = new FormControl(column.default_value || null);
    });

    this.inputForm = new FormGroup(formControls);
    this.setupFormSubscriptions();
  }

  private setupFormSubscriptions(): void {
    this.inputForm.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe(() => {
        if (this.hasInputs() && this.decisionTable) {
          this.evaluateInputs();
        }
      });
  }

  // Input management
  getInputColumns(): Column[] {
    if (!this.decisionTable) return [];
    return this.decisionTable.decision_table.cols.filter((col) => col.type === 'evaluate');
  }

  getPlaceholder(column: Column): string {
    switch (column.data_type) {
      case 'string':
        return 'Enter text...';
      case 'integer':
        return 'Enter number...';
      case 'decimal':
        return 'Enter decimal...';
      case 'boolean':
        return 'Select true/false...';
      case 'date':
        return 'Select date...';
      default:
        return `Enter ${column.data_type}...`;
    }
  }

  hasInputs(): boolean {
    const values = this.inputForm.value;
    return Object.keys(values).some(
      (key) => values[key] !== null && values[key] !== undefined && values[key] !== ''
    );
  }

  clearInputs(): void {
    this.inputForm.reset();
    this.lastEvaluationResult = null;
  }

  // Test execution
  evaluateInputs(): void {
    if (!this.decisionTable || !this.hasInputs()) return;

    this.isEvaluating = true;
    const inputs = this.cleanInputValues(this.inputForm.value);

    this.decisionEngine.evaluate(this.decisionTable, inputs).subscribe({
      next: (result) => {
        this.lastEvaluationResult = result;
        this.evaluationCompleted.emit(result);
        this.isEvaluating = false;
        this.persistScenarioFromLastResult();
      },
      error: (error) => {
        console.error('Evaluation error:', error);
        this.isEvaluating = false;
      },
    });
  }

  rerunScenario(testCase: TestCase, index: number): void {
    if (!this.decisionTable) return;
    this.isEvaluating = true;
    const inputs = this.cleanInputValues(testCase.inputs);
    this.decisionEngine.evaluate(this.decisionTable, inputs).subscribe({
      next: (result) => {
        this.lastEvaluationResult = result;
        this.isEvaluating = false;
        this.persistScenario(testCase);
      },
      error: () => {
        this.isEvaluating = false;
      },
    });
  }

  runSingleTest(testCase: TestCase, index: number): void {
    if (!this.decisionTable) return;

    this.isEvaluating = true;
    const inputs = this.cleanInputValues(testCase.inputs);

    this.decisionEngine.evaluate(this.decisionTable, inputs).subscribe({
      next: (result) => {
        const updatedTestCase: TestCase = {
          ...testCase,
          actual_outputs: result.outputs,
          execution_time: result.execution_time,
          status: this.compareOutputs(testCase.expected_outputs, result.outputs) ? 'pass' : 'fail',
          last_run: new Date().toISOString(),
        };
        this.testCases[index] = updatedTestCase;
        this.updateTestResults();
        this.isEvaluating = false;
        this.persistScenario(updatedTestCase);
      },
      error: () => {
        this.testCases[index].status = 'error';
        this.isEvaluating = false;
      },
    });
  }

  runAllTests(): void {
    if (!this.decisionTable || this.testCases.length === 0) return;

    this.isRunning = true;
    this.currentTestIndex = 0;

    const runNext = () => {
      if (this.currentTestIndex >= this.testCases.length) {
        this.isRunning = false;
        this.updateTestResults();
        this.testsUpdated.emit();
        return;
      }

      const tc = this.testCases[this.currentTestIndex];
      this.runSingleTest(tc, this.currentTestIndex);
      setTimeout(() => {
        this.currentTestIndex++;
        runNext();
      }, 100);
    };

    runNext();
  }

  // Test case management
  saveAsTestCase(): void {
    if (!this.lastEvaluationResult || !this.hasInputs()) return;

    const testCase: TestCase = {
      id: `test_${Date.now()}`,
      name: `Test Case ${this.testCases.length + 1}`,
      description: 'Generated from console test',
      inputs: this.cleanInputValues(this.inputForm.value),
      expected_outputs: { ...this.lastEvaluationResult.outputs },
      status: 'pending',
      created_date: new Date().toISOString(),
      tags: ['console-generated'],
    };

    this.testCases.push(testCase);
    this.testCaseCreated.emit(testCase);
    this.persistScenario(testCase);
  }

  createNewTestCase(): void {
    const newTestCase: TestCase = {
      id: `test_${Date.now()}`,
      name: `New Test Case ${this.testCases.length + 1}`,
      description: '',
      inputs: {},
      expected_outputs: {},
      status: 'pending',
      created_date: new Date().toISOString(),
      tags: [],
    };

    this.testCases.push(newTestCase);
    this.showTestCases = true;
  }

  loadTestCaseInputs(testCase: TestCase): void {
    this.inputForm.patchValue(testCase.inputs);
  }

  deleteTestCase(index: number): void {
    this.testCases.splice(index, 1);
    this.updateTestResults();
  }

  // File operations
  loadTestCases(): void {
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fileInput?.click();
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (!file) return;

    this.fileManager.loadTestCases(file).subscribe({
      next: (testCases) => {
        this.testCases = [...this.testCases, ...testCases];
        this.showTestCases = true;
      },
      error: (error) => {
        console.error('Failed to load test cases:', error);
      },
    });

    // Clear file input
    event.target.value = '';
  }

  exportResults(): void {
    if (this.testResults.length === 0) return;

    const filename = `test_results_${new Date().toISOString().split('T')[0]}`;
    this.fileManager.exportTestCases(this.testResults, filename, 'json').subscribe({
      next: (success) => {
        if (!success) {
          console.error('Failed to export test results');
        }
      },
      error: (error) => {
        console.error('Export error:', error);
      },
    });
  }

  // Persistence helpers
  private persistScenarioFromLastResult(): void {
    if (!this.tableId || !this.lastEvaluationResult) return;
    const scenario: TestCase = {
      id: `recent_${Date.now()}`,
      name: `Scenario ${new Date().toLocaleTimeString()}`,
      description: 'Recent evaluated scenario',
      inputs: this.cleanInputValues(this.inputForm.value),
      expected_outputs: {},
      actual_outputs: this.lastEvaluationResult.outputs,
      execution_time: this.lastEvaluationResult.execution_time,
      status: this.lastEvaluationResult.matched ? 'pass' : 'fail',
      created_date: new Date().toISOString(),
      last_run: new Date().toISOString(),
      tags: ['recent'],
    };
    this.persistence.saveTestCase(this.tableId, scenario);
    this.loadRecentScenarios();
    this.testsUpdated.emit();
  }

  private persistScenario(tc: TestCase): void {
    if (!this.tableId) return;
    this.persistence.saveTestCase(this.tableId, tc);
    this.loadRecentScenarios();
    this.testsUpdated.emit();
  }

  private loadRecentScenarios(): void {
    if (!this.tableId) {
      this.recentScenarios = [];
      return;
    }
    this.recentScenarios = this.persistence.listTestCases(this.tableId).slice(0, 10);
  }

  // Utility methods
  private cleanInputValues(values: any): Record<string, any> {
    const cleaned: Record<string, any> = {};

    Object.keys(values).forEach((key) => {
      let value = values[key];

      if (value !== null && value !== undefined && value !== '') {
        if (value === 'true') value = true;
        else if (value === 'false') value = false;

        cleaned[key] = value;
      }
    });

    return cleaned;
  }

  formatOutputValue(value: any): string {
    if (value === null || value === undefined) return 'null';
    if (typeof value === 'boolean') return value ? 'true' : 'false';
    return String(value);
  }

  private compareOutputs(expected: Record<string, any>, actual: Record<string, any>): boolean {
    const expectedKeys = Object.keys(expected);
    const actualKeys = Object.keys(actual);

    if (expectedKeys.length !== actualKeys.length) return false;

    return expectedKeys.every((key) => expected[key] === actual[key]);
  }

  private updateTestResults(): void {
    this.testResults = this.testCases.filter((tc) => tc.status !== 'pending');
  }

  // Display methods
  getResultStatusClass(): string {
    if (!this.lastEvaluationResult) return '';

    const classes = ['result-status'];

    if (this.lastEvaluationResult.matched) {
      classes.push('success');
    } else {
      classes.push('default');
    }

    return classes.join(' ');
  }

  getResultIcon(): string {
    if (!this.lastEvaluationResult) return '';

    return this.lastEvaluationResult.matched ? 'icon-success' : 'icon-default';
  }

  getResultStatusText(): string {
    if (!this.lastEvaluationResult) return '';

    if (this.lastEvaluationResult.matched) {
      return `Rule ${this.lastEvaluationResult.matched_rule_index! + 1} Matched`;
    } else {
      return 'No Rules Matched (Using Defaults)';
    }
  }

  getOutputEntries(): { key: string; value: any }[] {
    if (!this.lastEvaluationResult?.outputs) return [];

    return Object.entries(this.lastEvaluationResult.outputs).map(([key, value]) => ({
      key,
      value,
    }));
  }

  getInputEntries(inputs: Record<string, any>): { key: string; value: any }[] {
    return Object.entries(inputs).map(([key, value]) => ({ key, value }));
  }

  getTraceItemClass(trace: ExecutionTrace): string {
    const classes = ['trace-item'];

    if (trace.condition_result) {
      classes.push('success');
    } else {
      classes.push('failure');
    }

    return classes.join(' ');
  }

  getTestCaseClass(testCase: TestCase): string {
    const classes = ['test-case-item'];
    classes.push(`status-${testCase.status}`);
    return classes.join(' ');
  }

  getStatusIcon(status: TestStatus): string {
    switch (status) {
      case 'pass':
        return '✓';
      case 'fail':
        return '✗';
      case 'error':
        return '⚠';
      case 'skipped':
        return '⊝';
      default:
        return '○';
    }
  }

  getActualValueClass(actual: { key: string; value: any }, expected: Record<string, any>): string {
    const expectedValue = expected[actual.key];
    return actual.value === expectedValue ? 'match' : 'mismatch';
  }

  getPassedCount(): number {
    return this.testResults.filter((t) => t.status === 'pass').length;
  }

  getFailedCount(): number {
    return this.testResults.filter((t) => t.status === 'fail').length;
  }

  getBulkProgress(): number {
    if (this.testCases.length === 0) return 0;
    return (this.currentTestIndex / this.testCases.length) * 100;
  }
}
