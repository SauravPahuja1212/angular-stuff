import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import {
  DecisionTable,
  DecisionTableConfig,
  Row,
  Column,
  EvaluationResult,
} from '../../models/decision-table.model';

@Component({
  selector: 'app-table-viewer-v2',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
  ],
  template: `
    <div class="tv2-container">
      <div class="tv2-toolbar">
        <div class="left">
          <h3 class="title">{{ getTableName() }}</h3>
          <div class="meta">
            <span>{{ getRowCount() }} rules</span>
            <span>•</span>
            <span>{{ getConditionCount() }} conditions</span>
            <span>•</span>
            <span>{{ getOutcomeCount() }} outcomes</span>
          </div>
        </div>
        <div class="right">
          <mat-form-field appearance="outline" class="filter-field">
            <mat-icon matPrefix>search</mat-icon>
            <input
              matInput
              placeholder="Quick filter"
              [(ngModel)]="quickFilter"
              (input)="applyFilter()"
            />
          </mat-form-field>
        </div>
      </div>

      <div class="tv2-table-wrapper">
        <table mat-table [dataSource]="dataSource" matSort class="tv2-table">
          <ng-container matColumnDef="ruleIndex">
            <th mat-header-cell *matHeaderCellDef mat-sort-header sticky>Rule #</th>
            <td mat-cell *matCellDef="let row">{{ row.ruleIndex }}</td>
          </ng-container>

          <ng-container *ngFor="let col of materialColumns" [matColumnDef]="col.name">
            <th mat-header-cell *matHeaderCellDef mat-sort-header sticky>
              {{ col.header }}
            </th>
            <td mat-cell *matCellDef="let row">
              {{ formatValue(row[col.name], col.data_type) }}
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns; sticky: true"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns"></tr>
        </table>
      </div>

      <mat-paginator
        [pageSizeOptions]="[10, 25, 50, 100]"
        [pageSize]="25"
        showFirstLastButtons
      ></mat-paginator>
    </div>
  `,
  styleUrls: ['./table-viewer-v2.component.scss'],
})
export class TableViewerV2Component implements OnChanges {
  @Input() decisionTable: DecisionTable | null = null;
  @Input() evaluationResult: EvaluationResult | null = null;

  @Output() ruleSelected = new EventEmitter<{ ruleIndex: number; rule: Row }>();

  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  dataSource = new MatTableDataSource<any>([]);
  displayedColumns: string[] = [];
  materialColumns: Array<{ name: string; header: string; data_type: string }> = [];
  quickFilter = '';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['decisionTable']) {
      this.buildColumnsAndData();
    }
  }

  private buildColumnsAndData(): void {
    if (!this.decisionTable) {
      this.dataSource.data = [];
      this.displayedColumns = [];
      this.materialColumns = [];
      return;
    }

    const config: DecisionTableConfig = this.decisionTable.decision_table;

    // Columns
    this.materialColumns = config.cols.map((c) => ({
      name: c.name,
      header: c.display_name || c.name,
      data_type: c.data_type,
    }));
    this.displayedColumns = ['ruleIndex', ...this.materialColumns.map((c) => c.name)];

    // Rows
    const rows = config.rows.map((row, index) => {
      const rowData: any = { ruleIndex: index + 1 };
      config.cols.forEach((c) => {
        const cv = row.cols.find((v) => v.name === c.name);
        rowData[c.name] = cv ? cv.value : null;
      });
      return rowData;
    });

    this.dataSource = new MatTableDataSource(rows);
    if (this.sort) this.dataSource.sort = this.sort;
    if (this.paginator) this.dataSource.paginator = this.paginator;
    this.applyFilter();
  }

  applyFilter(): void {
    this.dataSource.filter = (this.quickFilter || '').trim().toLowerCase();
  }

  getTableName(): string {
    return this.decisionTable?.decision_table.metadata?.name || 'Decision Table';
  }

  getRowCount(): number {
    return this.decisionTable?.decision_table.rows.length || 0;
  }

  getConditionCount(): number {
    return this.decisionTable?.decision_table.cols.filter((c) => c.type === 'evaluate').length || 0;
  }

  getOutcomeCount(): number {
    return this.decisionTable?.decision_table.cols.filter((c) => c.type === 'return').length || 0;
  }

  formatValue(value: any, type: string): string {
    if (value === null || value === undefined) return '';
    switch (type) {
      case 'boolean':
        return value ? 'Yes' : 'No';
      case 'date':
        return new Date(value).toLocaleDateString();
      case 'datetime':
        return new Date(value).toLocaleString();
      case 'decimal':
        return typeof value === 'number' ? value.toFixed(2) : String(value);
      default:
        return String(value);
    }
  }
}
