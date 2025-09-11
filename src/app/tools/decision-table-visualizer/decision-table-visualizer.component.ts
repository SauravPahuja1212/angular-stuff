import {
  Component,
  OnInit,
  OnDestroy,
  ViewChild,
  ElementRef,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import {
  DecisionTable,
  DecisionTableConfig,
  EvaluationResult,
  TestCase,
  CoverageReport,
  ValidationResult,
  ExportOptions,
  ImportResult,
} from './models/decision-table.model';
import { DecisionEngineService } from './services/decision-engine.service';
import { FileManagerService } from './services/file-manager.service';
import { TableViewerV2Component } from './components/table-viewer/table-viewer-v2.component';
import { TestConsoleComponent } from './components/test-console/test-console.component';
import { PersistenceService } from './services/persistence.service';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatNavList } from '@angular/material/list';
import { MatIcon } from '@angular/material/icon';

@Component({
  selector: 'app-decision-table-visualizer',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableViewerV2Component,
    TestConsoleComponent,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatNavList,
    MatIcon,
  ],
  template: `
    <div class="visualizer-container">
      <!-- Main Header -->
      <div class="main-header">
        <div class="header-left">
          <h1 class="app-title">
            <i class="icon-table">⚡</i>
            Decision Table Visualizer
          </h1>
          <div class="breadcrumb" *ngIf="currentTable">
            <span class="breadcrumb-item">{{ getTableName() }}</span>
            <span class="breadcrumb-separator">></span>
            <span class="breadcrumb-item active">{{ getCurrentView() }}</span>
          </div>
        </div>
        <div class="header-right">
          <div class="view-selector">
            <button
              class="view-tab"
              [class.active]="currentView === 'table'"
              (click)="setCurrentView('table')"
            >
              <i>⊞</i>
              Table
            </button>
            <button
              class="view-tab"
              [class.active]="currentView === 'test'"
              (click)="setCurrentView('test')"
            >
              <i>⚗</i>
              Test
            </button>
            <button
              class="view-tab"
              [class.active]="currentView === 'flow'"
              (click)="setCurrentView('flow')"
            >
              <i>◈</i>
              Flow
            </button>
            <button
              class="view-tab"
              [class.active]="currentView === 'coverage'"
              (click)="setCurrentView('coverage')"
            >
              <i>◐</i>
              Coverage
            </button>
          </div>
          <div class="header-actions">
            <button class="btn btn-outline" (click)="openFileDialog()" title="Load Decision Table">
              <i>↗</i>
              Load
            </button>
            <button class="btn btn-outline" (click)="openBulkDialog()" title="Bulk Load Tables">
              <i>⇪</i>
              Bulk Load
            </button>
            <button
              class="btn btn-outline"
              *ngIf="currentTable"
              (click)="showRecent()"
              title="Back to Recent Tables"
            >
              <i>⟲</i>
              Recent
            </button>
            <button
              class="btn btn-outline"
              (click)="exportCurrentTable()"
              [disabled]="!currentTable"
              title="Export Table"
            >
              <i>↓</i>
              Export
            </button>
            <button class="btn btn-primary" (click)="createNewTable()" title="Create New Table">
              <i>+</i>
              New Table
            </button>
          </div>
        </div>
      </div>

      <!-- Status Bar -->
      <div class="status-bar" *ngIf="currentTable || statusMessage">
        <div class="status-left">
          <div class="table-info" *ngIf="currentTable">
            <span class="info-item">
              <i class="icon icon-version"></i>
              Version: {{ currentTable.decision_table.version }}
            </span>
            <span class="info-item">
              <i class="icon icon-policy"></i>
              Policy: {{ currentTable.decision_table.match_policy }}
            </span>
            <span class="info-item" *ngIf="validationResult">
              <i class="icon" [class]="validationResult.valid ? 'icon-check' : 'icon-warning'"></i>
              {{ validationResult.valid ? 'Valid' : validationResult.errors.length + ' Errors' }}
            </span>
          </div>
          <div class="status-message" *ngIf="statusMessage" [class]="statusMessageType">
            {{ statusMessage }}
          </div>
        </div>
        <div class="status-right">
          <div class="loading-indicator" *ngIf="isLoading">
            <div class="spinner"></div>
            <span>{{ loadingMessage }}</span>
          </div>
          <div class="last-evaluation" *ngIf="lastEvaluationResult">
            <span class="eval-info">
              Last test: {{ lastEvaluationResult.execution_time.toFixed(2) }}ms
              {{ lastEvaluationResult.matched ? '(Matched)' : '(Default)' }}
            </span>
          </div>
        </div>
      </div>

      <!-- Content Area -->
      <div class="content-area" [class.loading]="isLoading">
        <!-- Welcome / Recent Tables -->
        <div class="welcome-screen" *ngIf="!currentTable && currentView === 'table'">
          <div class="welcome-content">
            <div class="welcome-icon">⚡</div>
            <h2 class="welcome-title">Decision Table Visualizer</h2>
            <p class="welcome-subtitle">
              Load an existing decision table or create a new one to get started. Visualize, test,
              and analyze your business rules with ease.
            </p>
            <div class="welcome-actions">
              <button class="btn btn-primary" (click)="openFileDialog()">
                <i>↗</i>
                Load Decision Table
              </button>
              <button class="btn btn-outline" (click)="createNewTable()">
                <i>+</i>
                Create New Table
              </button>
            </div>
            <div class="recent-files" *ngIf="recentTables.length > 0">
              <h4 class="recent-title">Recent Tables</h4>
              <mat-nav-list>
                <a
                  mat-list-item
                  *ngFor="let meta of recentTables"
                  (click)="loadRecentTable(meta.id)"
                >
                  <mat-icon matListItemIcon>table_chart</mat-icon>
                  <div matListItemTitle>{{ meta.name }}</div>
                  <div matListItemLine>{{ formatDate(meta.savedAt) }}</div>
                </a>
              </mat-nav-list>
            </div>
          </div>
        </div>

        <!-- Table View -->
        <div class="view-content" *ngIf="currentTable && currentView === 'table' && showTableView">
          <app-table-viewer-v2
            [decisionTable]="currentTable"
            [evaluationResult]="lastEvaluationResult"
            (ruleSelected)="onRuleSelected($event)"
          ></app-table-viewer-v2>
        </div>

        <!-- Test Console View -->
        <div class="view-content" *ngIf="currentView === 'test'">
          <app-test-console
            [decisionTable]="currentTable"
            [tableId]="currentTableId ?? null"
            (evaluationCompleted)="onEvaluationCompleted($event)"
            (testCaseCreated)="onTestCaseCreated($event)"
          ></app-test-console>
        </div>

        <!-- Flow Diagram View -->
        <div class="view-content" *ngIf="currentView === 'flow'">
          <div class="coverage-panel">
            <div class="panel-header">
              <h3>Flow Diagram</h3>
            </div>
            <div class="panel-content">
              <ul>
                <li *ngFor="let col of currentTable?.decision_table?.cols ?? []">
                  <strong>{{ col.type | uppercase }}</strong
                  >: {{ col.name }} ({{ col.data_type }})
                </li>
              </ul>
              <p *ngIf="!currentTable">Load a table to see its basic flow structure.</p>
            </div>
          </div>
        </div>

        <!-- Coverage Analysis View -->
        <div class="view-content" *ngIf="currentView === 'coverage'">
          <div class="coverage-panel">
            <div class="panel-header">
              <h3>Coverage Analysis</h3>
              <button
                class="btn btn-secondary"
                (click)="generateCoverageReport()"
                [disabled]="!currentTable || isGeneratingCoverage"
              >
                {{ isGeneratingCoverage ? 'Generating...' : 'Generate Report' }}
              </button>
            </div>
            <div class="panel-content">
              <div class="coverage-summary" *ngIf="coverageReport">
                <div class="coverage-metric">
                  <div class="metric-value">
                    {{ coverageReport.coverage_percentage.toFixed(1) }}%
                  </div>
                  <div class="metric-label">Coverage</div>
                </div>
                <div class="coverage-metric">
                  <div class="metric-value">{{ coverageReport.covered_rules }}</div>
                  <div class="metric-label">Covered Rules</div>
                </div>
                <div class="coverage-metric">
                  <div class="metric-value">{{ coverageReport.total_rules }}</div>
                  <div class="metric-label">Total Rules</div>
                </div>
                <div class="coverage-metric">
                  <div class="metric-value">{{ coverageReport.uncovered_rule_indices.length }}</div>
                  <div class="metric-label">Uncovered Rules</div>
                </div>
              </div>
              <div class="coverage-details" *ngIf="coverageReport">
                <h4>Rule Hit Counts</h4>
                <div class="hit-counts-grid">
                  <div
                    class="hit-count-item"
                    *ngFor="let hitCount of coverageReport.rule_hit_counts"
                    [class]="getHitCountClass(hitCount.hit_count)"
                  >
                    <span class="rule-index">Rule {{ hitCount.rule_index + 1 }}</span>
                    <span class="hit-count">{{ hitCount.hit_count }} hits</span>
                    <span class="last-hit" *ngIf="hitCount.last_hit">
                      Last: {{ formatDate(hitCount.last_hit) }}
                    </span>
                  </div>
                </div>
              </div>
              <div class="no-coverage" *ngIf="!coverageReport">
                <i class="icon icon-coverage-empty"></i>
                <p>Run tests to generate coverage report</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Loading Overlay -->
        <div class="loading-overlay" *ngIf="isLoading">
          <div class="loading-content">
            <div class="loading-spinner"></div>
            <div class="loading-text">{{ loadingMessage }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Hidden File Inputs -->
    <input
      type="file"
      #fileInput
      style="display: none"
      accept=".json,.csv"
      (change)="onFileSelected($event)"
    />
    <input
      type="file"
      #bulkInput
      style="display: none"
      accept=".json,.csv"
      multiple
      (change)="onBulkSelected($event)"
    />

    <!-- Export Modal (placeholder) -->
    <div class="modal-backdrop" *ngIf="showExportModal" (click)="closeExportModal()">
      <div class="modal" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h3 class="modal-title">
            <i>↓</i>
            Export Decision Table
          </h3>
          <button class="modal-close" (click)="closeExportModal()">×</button>
        </div>
        <div class="modal-body">
          <div class="export-options">
            <div class="option-group">
              <label>Format:</label>
              <select [(ngModel)]="exportOptions.format">
                <option value="json">JSON</option>
                <option value="csv">CSV</option>
                <option value="excel">Excel</option>
                <option value="pdf">PDF</option>
                <option value="html">HTML</option>
                <option value="markdown">Markdown</option>
              </select>
            </div>
            <div class="option-group">
              <label>
                <input type="checkbox" [(ngModel)]="exportOptions.include_metadata" />
                Include Metadata
              </label>
            </div>
            <div class="option-group">
              <label>
                <input type="checkbox" [(ngModel)]="exportOptions.include_test_cases" />
                Include Test Cases
              </label>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" (click)="closeExportModal()">Cancel</button>
          <button class="btn btn-primary" (click)="confirmExport()">Export</button>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./decision-table-visualizer.component.scss'],
})
export class DecisionTableVisualizerComponent implements OnInit, OnDestroy {
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;
  @ViewChild('bulkInput') bulkInput!: ElementRef<HTMLInputElement>;

  // Core data
  currentTable: DecisionTable | null = null;
  currentTableId: string | null = null;
  currentView: 'table' | 'test' | 'flow' | 'coverage' | 'docs' = 'table';
  showTableView = true;

  // State management
  isLoading = false;
  loadingMessage = '';
  statusMessage = '';
  statusMessageType: 'info' | 'success' | 'warning' | 'error' = 'info';

  // Results and analysis
  lastEvaluationResult: EvaluationResult | null = null;
  validationResult: ValidationResult | null = null;
  coverageReport: CoverageReport | null = null;

  // UI state
  showExportModal = false;
  isGeneratingCoverage = false;

  // Export configuration
  exportOptions: ExportOptions = {
    format: 'json',
    include_metadata: true,
    include_test_cases: false,
    include_documentation: true,
  };

  // Recent tables
  recentTables: Array<{ id: string; name: string; savedAt: string }> = [];

  private destroy$ = new Subject<void>();

  constructor(
    private decisionEngine: DecisionEngineService,
    private fileManager: FileManagerService,
    private cdr: ChangeDetectorRef,
    private persistence: PersistenceService
  ) {}

  ngOnInit(): void {
    this.refreshRecentTables();
    this.setStatusMessage('Ready to load decision table', 'info');
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // View management
  setCurrentView(view: typeof this.currentView): void {
    this.currentView = view;
    this.clearStatusMessage();
  }

  getCurrentView(): string {
    switch (this.currentView) {
      case 'table':
        return 'Table View';
      case 'test':
        return 'Test Console';
      case 'flow':
        return 'Flow Diagram';
      case 'coverage':
        return 'Coverage Analysis';
      case 'docs':
        return 'Documentation';
      default:
        return 'Unknown View';
    }
  }

  // File operations
  openFileDialog(): void {
    this.fileInput.nativeElement.click();
  }
  openBulkDialog(): void {
    this.bulkInput.nativeElement.click();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    this.loadDecisionTable(file);

    // Clear the input
    input.value = '';
  }

  onBulkSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = input.files;
    if (!files || files.length === 0) return;

    this.setLoading(true, `Bulk loading ${files.length} file(s)...`);

    const tasks: Promise<void>[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      tasks.push(
        new Promise((resolve) => {
          this.fileManager
            .loadDecisionTable(f)
            .pipe(takeUntil(this.destroy$))
            .subscribe({
              next: (result) => {
                if (result.success && result.decision_table) {
                  const id = this.persistence.saveTable(result.decision_table, f.name);
                  this.setStatusMessage(`Loaded: ${f.name}`, 'success');
                } else {
                  this.setStatusMessage(`Failed: ${f.name}`, 'warning');
                }
                resolve();
              },
              error: () => {
                this.setStatusMessage(`Error: ${f.name}`, 'error');
                resolve();
              },
            });
        })
      );
    }

    Promise.all(tasks).then(() => {
      this.setLoading(false);
      this.refreshRecentTables();
      // Show recent list after bulk load
      this.currentTable = null;
      this.currentView = 'table';
      this.cdr.detectChanges();
    });

    input.value = '';
  }

  loadDecisionTable(file: File): void {
    this.setLoading(true, 'Loading decision table...');

    this.fileManager
      .loadDecisionTable(file)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (result: ImportResult) => {
          if (result.success && result.decision_table) {
            this.currentTable = result.decision_table;
            this.currentTableId = this.persistence.saveTable(this.currentTable, file.name);
            this.validateCurrentTable();
            this.setStatusMessage(`Loaded ${result.imported_rules} rules successfully`, 'success');
            this.currentView = 'table';
            this.showTableView = false;
            setTimeout(() => {
              this.showTableView = true;
              this.cdr.detectChanges();
            });
            this.refreshRecentTables();
            // Load any saved coverage for this table
            const savedCoverage = this.persistence.getCoverage(this.currentTableId!);
            if (savedCoverage) this.coverageReport = savedCoverage;
          } else {
            this.setStatusMessage(`Failed to load: ${result.errors.join(', ')}`, 'error');
          }
          this.setLoading(false);
        },
        error: (error) => {
          this.setStatusMessage(`Error loading file: ${error.message}`, 'error');
          this.setLoading(false);
        },
      });
  }

  loadRecentTable(id: string): void {
    const table = this.persistence.loadTable(id);
    if (!table) {
      this.setStatusMessage('Unable to load saved table', 'error');
      return;
    }
    this.currentTable = table;
    this.currentTableId = id;
    this.validateCurrentTable();
    this.setStatusMessage('Loaded saved table', 'success');
    this.currentView = 'table';
    const savedCoverage = this.persistence.getCoverage(id);
    this.coverageReport = savedCoverage;
    this.showTableView = false;
    setTimeout(() => {
      this.showTableView = true;
      this.cdr.detectChanges();
    });
  }

  createNewTable(): void {
    // Create a minimal decision table structure
    this.currentTable = {
      decision_table: {
        version: '1.0',
        match_policy: 'first_match',
        no_match_policy: 'return_default',
        cols: [
          {
            name: 'condition_1',
            data_type: 'string',
            type: 'evaluate',
            description: 'First condition',
          },
          {
            name: 'result',
            data_type: 'string',
            type: 'return',
            description: 'Result value',
          },
        ],
        rows: [
          {
            cols: [
              { name: 'condition_1', value: 'example_value' },
              { name: 'result', value: 'example_result' },
            ],
          },
        ],
        default_row: [{ name: 'result', value: 'default_result' }],
        metadata: {
          name: 'New Decision Table',
          description: 'A new decision table created in the visualizer',
          created_date: new Date().toISOString(),
          modified_date: new Date().toISOString(),
          tags: ['new'],
          author: 'Decision Table Visualizer',
        },
      },
    };

    const name = this.getTableName();
    this.currentTableId = this.persistence.saveTable(this.currentTable, name);

    this.validateCurrentTable();
    this.currentView = 'table';
    this.setStatusMessage('New decision table created', 'success');
    this.refreshRecentTables();
  }

  exportCurrentTable(): void {
    if (!this.currentTable) return;
    this.showExportModal = true;
  }

  confirmExport(): void {
    if (!this.currentTable) return;

    this.setLoading(true, 'Exporting decision table...');
    const filename = this.getTableName().replace(/\s+/g, '_').toLowerCase();

    this.fileManager
      .exportDecisionTable(this.currentTable, filename, this.exportOptions)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (success) => {
          if (success) {
            this.setStatusMessage('Export completed successfully', 'success');
          } else {
            this.setStatusMessage('Export failed', 'error');
          }
          this.setLoading(false);
          this.closeExportModal();
        },
        error: (error) => {
          this.setStatusMessage(`Export error: ${error.message}`, 'error');
          this.setLoading(false);
          this.closeExportModal();
        },
      });
  }

  closeExportModal(): void {
    this.showExportModal = false;
  }

  // Table operations
  validateCurrentTable(): void {
    if (!this.currentTable) return;

    this.decisionEngine
      .validateDecisionTable(this.currentTable)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (validation) => {
          this.validationResult = validation;
        },
        error: (error) => {
          console.error('Validation error:', error);
        },
      });
  }

  enterEditMode(): void {
    this.setStatusMessage('Edit mode not implemented yet', 'warning');
  }

  // Event handlers
  onRuleSelected(event: { ruleIndex: number; rule: any }): void {
    console.log('Rule selected:', event);
  }

  onCellValueChanged(event: { ruleIndex: number; columnName: string; newValue: any }): void {
    console.log('Cell value changed:', event);
  }

  onEvaluationCompleted(result: EvaluationResult): void {
    this.lastEvaluationResult = result;

    if (result.matched) {
      this.setStatusMessage(
        `Rule ${result.matched_rule_index! + 1} matched in ${result.execution_time.toFixed(2)}ms`,
        'success'
      );
    } else {
      this.setStatusMessage(
        `No rules matched, used defaults in ${result.execution_time.toFixed(2)}ms`,
        'info'
      );
    }
  }

  onTestCaseCreated(testCase: TestCase): void {
    this.setStatusMessage(`Test case "${testCase.name}" created`, 'success');
  }

  // Coverage analysis
  generateCoverageReport(): void {
    if (!this.currentTable) return;

    this.isGeneratingCoverage = true;
    const tableName = this.getTableName();

    this.decisionEngine
      .generateCoverageReport(this.currentTable, tableName)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (report) => {
          this.coverageReport = report;
          if (this.currentTableId) {
            this.persistence.saveCoverage(this.currentTableId, report);
          }
          this.setStatusMessage(
            `Coverage report generated: ${report.coverage_percentage.toFixed(1)}% coverage`,
            'success'
          );
          this.isGeneratingCoverage = false;
        },
        error: (error) => {
          this.setStatusMessage(`Coverage generation failed: ${error.message}`, 'error');
          this.isGeneratingCoverage = false;
        },
      });
  }

  getHitCountClass(hitCount: number): string {
    if (hitCount === 0) return 'no-hits';
    if (hitCount < 5) return 'low-hits';
    if (hitCount < 20) return 'medium-hits';
    return 'high-hits';
  }

  // Utility methods
  getTableName(): string {
    return this.currentTable?.decision_table.metadata?.name || 'Unnamed Table';
  }

  formatDate(dateStr: string | Date): string {
    const date = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  }

  setLoading(loading: boolean, message = ''): void {
    this.isLoading = loading;
    this.loadingMessage = message;

    if (!loading) {
      this.loadingMessage = '';
    }

    this.cdr.detectChanges();
  }

  setStatusMessage(message: string, type: typeof this.statusMessageType): void {
    this.statusMessage = message;
    this.statusMessageType = type;

    if (type !== 'error') {
      setTimeout(() => {
        if (this.statusMessage === message) {
          this.clearStatusMessage();
        }
      }, 5000);
    }
  }

  clearStatusMessage(): void {
    this.statusMessage = '';
  }

  private refreshRecentTables(): void {
    this.recentTables = this.persistence.listRecentTables();
  }

  showRecent(): void {
    this.currentTable = null;
    this.currentTableId = null;
    this.currentView = 'table';
  }
}
