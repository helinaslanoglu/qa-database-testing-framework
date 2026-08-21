import { test, expect } from '../../src/fixtures/test.fixture.js';
import {
  validateRuntimeSchema,
  getSchemaVersion,
  validateTableColumns,
  validateForeignKeyConstraint,
} from '../../src/utils/schema-validator.js';

test.describe('Runtime Schema & Metadata Validation @smoke @schema', () => {
  test('should verify database schema version is 1.0.0', async ({ db }) => {
    const version = getSchemaVersion(db);
    expect(version).toBe('1.0.0');
  });

  test('should validate users table column metadata and types at runtime', async ({ db }) => {
    const columnErrors = validateTableColumns(db, 'users', {
      id: { type: 'INTEGER', pk: true },
      first_name: { type: 'TEXT', notnull: true },
      last_name: { type: 'TEXT', notnull: true },
      email: { type: 'TEXT', notnull: true },
      is_active: { type: 'INTEGER', notnull: true },
    });

    expect(columnErrors.length).toBe(0);
  });

  test('should validate posts table foreign key constraint metadata', async ({ db }) => {
    const fkErrors = validateForeignKeyConstraint(db, 'posts', 'users', 'CASCADE');
    expect(fkErrors.length).toBe(0);
  });

  test('should pass comprehensive runtime schema validation check', async ({ db }) => {
    const result = validateRuntimeSchema(db);

    expect(result.version).toBe('1.0.0');
    expect(result.errors.length).toBe(0);
    expect(result.isValid).toBe(true);
  });
});
