import { test, expect } from '../../src/fixtures/test.fixture.js';
import { createUserData } from '../../src/data/user.factory.js';
import { UserRecord } from '../../src/models/user.model.js';
import { assertUserNotExists, assertRowCount } from '../../src/utils/db-assertions.js';

test.describe('Negative Database Testing & Constraint Validation', () => {
  test('DUPLICATE EMAIL: should reject insertion of duplicate email address', async ({ db }) => {
    const user1 = createUserData({ email: 'duplicate.test@example.com' });
    const user2 = createUserData({ email: 'duplicate.test@example.com' });

    db.execute(
      `INSERT INTO users (first_name, last_name, email, age) VALUES (?, ?, ?, ?);`,
      [user1.first_name, user1.last_name, user1.email, user1.age]
    );

    expect(() => {
      db.execute(
        `INSERT INTO users (first_name, last_name, email, age) VALUES (?, ?, ?, ?);`,
        [user2.first_name, user2.last_name, user2.email, user2.age]
      );
    }).toThrow(/UNIQUE constraint failed: users.email/i);

    assertRowCount(db, 'users', 1);
  });

  test('MISSING NOT NULL FIELD: should reject insertion when required first_name is missing', async ({ db }) => {
    const userData = createUserData();

    expect(() => {
      db.execute(
        `INSERT INTO users (last_name, email, age) VALUES (?, ?, ?);`,
        [userData.last_name, userData.email, userData.age]
      );
    }).toThrow(/NOT NULL constraint failed: users.first_name/i);

    assertRowCount(db, 'users', 0);
  });

  test('NON-EXISTENT RECORD LOOKUP: should return null when querying non-existent user ID', async ({ db }) => {
    const nonExistentId = 999999;
    const result = db.queryOne<UserRecord>(`SELECT * FROM users WHERE id = ?;`, [nonExistentId]);

    expect(result).toBeNull();
    assertUserNotExists(db, nonExistentId);
  });

  test('NON-EXISTENT RECORD UPDATE: should return zero changes when updating non-existent user', async ({ db }) => {
    const nonExistentId = 888888;
    const result = db.execute(`UPDATE users SET first_name = ? WHERE id = ?;`, ['Ghost', nonExistentId]);

    expect(result.changes).toBe(0);
  });

  test('NON-EXISTENT RECORD DELETE: should return zero changes when deleting non-existent user', async ({ db }) => {
    const nonExistentId = 777777;
    const result = db.execute(`DELETE FROM users WHERE id = ?;`, [nonExistentId]);

    expect(result.changes).toBe(0);
  });

  /**
   * SQLite Semantic Behavior Documented:
   * SQLite uses Type Affinity rather than strict column types (unless STRICT mode tables are declared).
   * Therefore, inserting a numeric string into an INTEGER column converts it or accepts it without failing.
   */
  test('SQLITE SEMANTICS: demonstrates SQLite type affinity handling for integer columns', async ({ db }) => {
    const userData = createUserData({ email: 'affinity.test@example.com' });

    // Passing '35' as string to INTEGER column 'age'
    const result = db.execute(
      `INSERT INTO users (first_name, last_name, email, age) VALUES (?, ?, ?, ?);`,
      [userData.first_name, userData.last_name, userData.email, '35']
    );

    const insertedId = Number(result.lastInsertRowid);
    const fetchedUser = db.queryOne<UserRecord>(`SELECT * FROM users WHERE id = ?;`, [insertedId]);

    // SQLite converts numeric strings to numbers for INTEGER affinity columns
    expect(fetchedUser).not.toBeNull();
    expect(fetchedUser?.age).toBe(35);
  });
});
