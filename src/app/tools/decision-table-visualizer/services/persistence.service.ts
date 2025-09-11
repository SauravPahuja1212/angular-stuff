import { Injectable } from '@angular/core';
import { DecisionTable, TestCase, CoverageReport } from '../models/decision-table.model';

interface StoredTableMeta {
  id: string; // derived from name or hash
  name: string;
  savedAt: string;
}

@Injectable({ providedIn: 'root' })
export class PersistenceService {
  private readonly KEY_RECENT_TABLES = 'dtv_recent_tables_v1';
  private readonly KEY_TABLE_PREFIX = 'dtv_table_'; // + id
  private readonly KEY_TESTS_PREFIX = 'dtv_tests_'; // + id
  private readonly KEY_COVERAGE_PREFIX = 'dtv_coverage_'; // + id

  // Tables
  listRecentTables(): StoredTableMeta[] {
    const raw = localStorage.getItem(this.KEY_RECENT_TABLES);
    if (!raw) return [];
    try {
      return JSON.parse(raw) as StoredTableMeta[];
    } catch {
      return [];
    }
  }

  saveTable(table: DecisionTable, name: string): string {
    const id = this.generateId(name);
    const meta: StoredTableMeta = { id, name, savedAt: new Date().toISOString() };

    // Save meta list (dedupe by id)
    const metas = this.listRecentTables().filter((m) => m.id !== id);
    metas.unshift(meta);
    localStorage.setItem(this.KEY_RECENT_TABLES, JSON.stringify(metas.slice(0, 20)));

    // Save table payload
    localStorage.setItem(this.KEY_TABLE_PREFIX + id, JSON.stringify(table));

    return id;
  }

  loadTable(id: string): DecisionTable | null {
    const raw = localStorage.getItem(this.KEY_TABLE_PREFIX + id);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as DecisionTable;
    } catch {
      return null;
    }
  }

  deleteTable(id: string): void {
    localStorage.removeItem(this.KEY_TABLE_PREFIX + id);
    const metas = this.listRecentTables().filter((m) => m.id !== id);
    localStorage.setItem(this.KEY_RECENT_TABLES, JSON.stringify(metas));
  }

  // Tests
  listTestCases(tableId: string): TestCase[] {
    const raw = localStorage.getItem(this.KEY_TESTS_PREFIX + tableId);
    if (!raw) return [];
    try {
      return JSON.parse(raw) as TestCase[];
    } catch {
      return [];
    }
  }

  saveTestCase(tableId: string, testCase: TestCase): void {
    const all = this.listTestCases(tableId).filter((tc) => tc.id !== testCase.id);
    all.unshift(testCase);
    localStorage.setItem(this.KEY_TESTS_PREFIX + tableId, JSON.stringify(all.slice(0, 100)));
  }

  saveTestCases(tableId: string, testCases: TestCase[]): void {
    const existing = this.listTestCases(tableId);
    const byId = new Map<string, TestCase>(existing.map((tc) => [tc.id, tc]));
    testCases.forEach((tc) => byId.set(tc.id, tc));
    const merged = Array.from(byId.values());
    localStorage.setItem(this.KEY_TESTS_PREFIX + tableId, JSON.stringify(merged.slice(0, 200)));
  }

  // Coverage
  getCoverage(tableId: string): CoverageReport | null {
    const raw = localStorage.getItem(this.KEY_COVERAGE_PREFIX + tableId);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as CoverageReport;
    } catch {
      return null;
    }
  }

  saveCoverage(tableId: string, report: CoverageReport): void {
    localStorage.setItem(this.KEY_COVERAGE_PREFIX + tableId, JSON.stringify(report));
  }

  // Utils
  generateId(name: string): string {
    const base = name
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-_]/g, '');
    return base || 'table-' + Date.now();
  }
}
