import { DatabaseClient } from '../clients/database/DatabaseClient.js';
import { countRows } from './db-helpers.js';
import { getSchemaVersion } from './schema-validator.js';

export interface DatabaseDiagnostics {
  connectionOpen: boolean;
  sqliteVersion: string;
  schemaVersion: string | null;
  foreignKeysEnabled: boolean;
  tableList: string[];
  tableRowCounts: Record<string, number>;
  timestamp: string;
}

export function getDatabaseDiagnostics(db: DatabaseClient): DatabaseDiagnostics {
  const connectionOpen = db.isOpen();

  let sqliteVersion = 'unknown';
  try {
    const row = db.queryOne<{ ver: string }>('SELECT sqlite_version() as ver;');
    if (row?.ver) {
      sqliteVersion = row.ver;
    }
  } catch {
    // Graceful fallback
  }

  let foreignKeysEnabled = false;
  try {
    const fkRow = db.queryOne<{ foreign_keys: number }>('PRAGMA foreign_keys;');
    foreignKeysEnabled = fkRow?.foreign_keys === 1;
  } catch {
    // Graceful fallback
  }

  const schemaVersion = getSchemaVersion(db);

  let tableList: string[] = [];
  try {
    const tables = db.query<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name ASC;"
    );
    tableList = tables.map((t) => t.name);
  } catch {
    // Graceful fallback
  }

  const tableRowCounts: Record<string, number> = {};
  for (const table of tableList) {
    try {
      tableRowCounts[table] = countRows(db, table);
    } catch {
      tableRowCounts[table] = -1;
    }
  }

  return {
    connectionOpen,
    sqliteVersion,
    schemaVersion,
    foreignKeysEnabled,
    tableList,
    tableRowCounts,
    timestamp: new Date().toISOString(),
  };
}
