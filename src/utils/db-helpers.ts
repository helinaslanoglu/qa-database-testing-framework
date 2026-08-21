import { DatabaseClient } from '../clients/database/DatabaseClient.js';

interface TableNameRow {
  name: string;
}

interface ColumnInfoRow {
  name: string;
}

interface CountRow {
  count: number;
}

export function tableExists(db: DatabaseClient, tableName: string): boolean {
  const sql = `SELECT name FROM sqlite_master WHERE type='table' AND name=?;`;
  const result = db.queryOne<TableNameRow>(sql, [tableName]);
  return result !== null;
}

export function getTableColumns(db: DatabaseClient, tableName: string): string[] {
  const sql = `PRAGMA table_info(${tableName});`;
  const rows = db.query<ColumnInfoRow>(sql);
  return rows.map((col) => col.name);
}

export function countRows(db: DatabaseClient, tableName: string): number {
  const sql = `SELECT COUNT(*) as count FROM ${tableName};`;
  const result = db.queryOne<CountRow>(sql);
  return result ? result.count : 0;
}

export function cleanupTable(db: DatabaseClient, tableName: string): void {
  db.execute(`DELETE FROM ${tableName};`);
}
