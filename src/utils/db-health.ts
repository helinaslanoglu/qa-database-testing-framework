import { DatabaseClient } from '../clients/database/DatabaseClient.js';
import { tableExists } from './db-helpers.js';

export interface HealthCheckResult {
  isHealthy: boolean;
  connectionOpen: boolean;
  canExecuteQuery: boolean;
  foreignKeysEnabled: boolean;
  requiredTablesPresent: boolean;
  missingTables: string[];
  diagnostics: string[];
}

export function checkDatabaseHealth(db: DatabaseClient): HealthCheckResult {
  const diagnostics: string[] = [];
  const missingTables: string[] = [];
  const requiredTables = ['schema_version', 'users', 'posts'];

  // 1. Connection check
  const connectionOpen = db.isOpen();
  if (!connectionOpen) {
    diagnostics.push('Database connection is NOT open.');
  }

  // 2. Execution check (SELECT 1)
  let canExecuteQuery = false;
  try {
    const res = db.queryOne<{ val: number }>('SELECT 1 as val;');
    canExecuteQuery = res?.val === 1;
    if (!canExecuteQuery) {
      diagnostics.push('Health check query (SELECT 1) returned invalid result.');
    }
  } catch (err) {
    diagnostics.push(`Health check query failed: ${err instanceof Error ? err.message : String(err)}`);
  }

  // 3. Foreign key pragma check
  let foreignKeysEnabled = false;
  try {
    const fkRes = db.queryOne<{ foreign_keys: number }>('PRAGMA foreign_keys;');
    foreignKeysEnabled = fkRes?.foreign_keys === 1;
    if (!foreignKeysEnabled) {
      diagnostics.push('PRAGMA foreign_keys is disabled (0).');
    }
  } catch (err) {
    diagnostics.push(`Failed to check foreign_keys pragma: ${err instanceof Error ? err.message : String(err)}`);
  }

  // 4. Required tables check
  for (const table of requiredTables) {
    if (!tableExists(db, table)) {
      missingTables.push(table);
      diagnostics.push(`Required schema table '${table}' is missing.`);
    }
  }

  const requiredTablesPresent = missingTables.length === 0;
  const isHealthy = connectionOpen && canExecuteQuery && foreignKeysEnabled && requiredTablesPresent;

  if (isHealthy) {
    diagnostics.push('Database health check passed cleanly.');
  }

  return {
    isHealthy,
    connectionOpen,
    canExecuteQuery,
    foreignKeysEnabled,
    requiredTablesPresent,
    missingTables,
    diagnostics,
  };
}
