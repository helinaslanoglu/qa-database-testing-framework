import { test, expect } from '../../src/fixtures/test.fixture.js';
import { tableExists, getTableColumns, countRows } from '../../src/utils/db-helpers.js';
import { createUserData } from '../../src/data/user.factory.js';
import { UserRecord } from '../../src/models/user.model.js';

test.describe('Database Connection & Schema Verification @database @connection', () => {
  test('should establish connection successfully and verify open state', async ({ db }) => {
    expect(db.isOpen()).toBe(true);
  });

  test('should verify users table exists in the database schema', async ({ db }) => {
    const exists = tableExists(db, 'users');
    expect(exists).toBe(true);
  });

  test('should verify users table has all expected columns', async ({ db }) => {
    const columns = getTableColumns(db, 'users');
    const expectedColumns = [
      'id',
      'first_name',
      'last_name',
      'email',
      'age',
      'is_active',
      'created_at',
    ];

    expect(columns).toEqual(expect.arrayContaining(expectedColumns));
    expect(columns.length).toBe(expectedColumns.length);
  });

  test('should execute basic SELECT query on users table', async ({ db }) => {
    const initialRowCount = countRows(db, 'users');
    expect(initialRowCount).toBe(0);

    const users = db.query<UserRecord>('SELECT * FROM users;');
    expect(Array.isArray(users)).toBe(true);
    expect(users.length).toBe(0);
  });

  test('should insert and query a record through the database abstraction', async ({ db }) => {
    const userData = createUserData({
      first_name: 'ConnectionTest',
      last_name: 'User',
    });

    const result = db.execute(
      `INSERT INTO users (first_name, last_name, email, age, is_active) VALUES (?, ?, ?, ?, ?);`,
      [userData.first_name, userData.last_name, userData.email, userData.age, userData.is_active]
    );

    expect(result.changes).toBe(1);
    expect(result.lastInsertRowid).toBeGreaterThan(0);

    const insertedUser = db.queryOne<UserRecord>(
      `SELECT * FROM users WHERE id = ?;`,
      [result.lastInsertRowid]
    );

    expect(insertedUser).not.toBeNull();
    expect(insertedUser?.first_name).toBe('ConnectionTest');
    expect(insertedUser?.last_name).toBe('User');
    expect(insertedUser?.email).toBe(userData.email);
  });
});
