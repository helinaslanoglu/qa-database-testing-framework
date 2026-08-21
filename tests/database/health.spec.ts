import { test, expect } from '../../src/fixtures/test.fixture.js';
import { checkDatabaseHealth } from '../../src/utils/db-health.js';

test.describe('Database Health & Readiness Verification @smoke @health', () => {
  test('should verify database is completely healthy and ready for queries', async ({ db }) => {
    const health = checkDatabaseHealth(db);

    expect(health.connectionOpen).toBe(true);
    expect(health.canExecuteQuery).toBe(true);
    expect(health.foreignKeysEnabled).toBe(true);
    expect(health.requiredTablesPresent).toBe(true);
    expect(health.missingTables.length).toBe(0);
    expect(health.isHealthy).toBe(true);
    expect(health.diagnostics).toContain('Database health check passed cleanly.');
  });

  test('should execute SELECT 1 health query directly through client abstraction', async ({ db }) => {
    const result = db.queryOne<{ health: number }>('SELECT 1 as health;');
    expect(result).not.toBeNull();
    expect(result?.health).toBe(1);
  });
});
