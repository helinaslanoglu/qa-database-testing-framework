import { test, expect } from '../../src/fixtures/test.fixture.js';
import { getDatabaseDiagnostics } from '../../src/utils/db-observability.js';
import { dbLogger } from '../../src/utils/logger.js';
import { createUserData } from '../../src/data/user.factory.js';

test.describe('Database Observability & Diagnostic Auditing @smoke @health @observability', () => {
  test('OBSERVABILITY: should extract database diagnostics and system metadata', async ({ db }) => {
    const diag = getDatabaseDiagnostics(db);

    expect(diag.connectionOpen).toBe(true);
    expect(diag.sqliteVersion).not.toBe('unknown');
    expect(diag.schemaVersion).toBe('1.0.0');
    expect(diag.foreignKeysEnabled).toBe(true);
    expect(diag.tableList).toEqual(expect.arrayContaining(['users', 'posts', 'schema_version']));
    expect(diag.tableRowCounts.users).toBe(0);
    expect(diag.tableRowCounts.posts).toBe(0);
    expect(diag.tableRowCounts.schema_version).toBe(1);
  });

  test('STRUCTURED LOGGING: should produce secret-safe log entries for database operations', async ({ db }) => {
    const userPayload = createUserData({ first_name: 'LoggedUser' });
    const logEntry = dbLogger.logQuery('INSERT', 'users', 2.15, 1);

    expect(logEntry.category).toBe('DB');
    expect(logEntry.operation).toBe('INSERT');
    expect(logEntry.tableName).toBe('users');
    expect(logEntry.durationMs).toBe(2.15);
    expect(logEntry.rowsAffected).toBe(1);

    // Perform database insertion and verify updated diagnostics row count
    db.execute(
      `INSERT INTO users (first_name, last_name, email) VALUES (?, ?, ?);`,
      [userPayload.first_name, userPayload.last_name, userPayload.email]
    );

    const updatedDiag = getDatabaseDiagnostics(db);
    expect(updatedDiag.tableRowCounts.users).toBe(1);
  });
});
