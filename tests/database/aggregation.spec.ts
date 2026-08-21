import { test, expect } from '../../src/fixtures/test.fixture.js';
import { createMultipleUsers } from '../../src/data/user.factory.js';
import { UserRecord } from '../../src/models/user.model.js';
import { assertRowCount, assertQueryResult } from '../../src/utils/db-assertions.js';

test.describe('Advanced SQL Filtering, Aggregation & Pagination @database @aggregation', () => {
  test.beforeEach(async ({ db }) => {
    // Seed 10 users with deterministic attributes
    const userPayloads = createMultipleUsers(10);

    for (let i = 0; i < userPayloads.length; i++) {
      const u = userPayloads[i];
      // Alternate active status and specific age ranges
      const is_active = i % 2 === 0 ? 1 : 0;
      const age = 20 + (i * 5); // 20, 25, 30, 35, 40, 45, 50, 55, 60, 65

      db.execute(
        `INSERT INTO users (first_name, last_name, email, age, is_active) VALUES (?, ?, ?, ?, ?);`,
        [u.first_name, u.last_name, u.email, age, is_active]
      );
    }
  });

  test('SELECT FILTERING: should filter records by exact match, LIKE pattern, numeric range, and boolean status', async ({ db }) => {
    // Exact Match
    const exactUsers = db.query<UserRecord>(`SELECT * FROM users WHERE first_name = ?;`, ['User1']);
    assertQueryResult(exactUsers, 1);
    expect(exactUsers[0].first_name).toBe('User1');

    // Partial Match (LIKE)
    const likeUsers = db.query<UserRecord>(`SELECT * FROM users WHERE email LIKE ?;`, ['%@example.com%']);
    assertQueryResult(likeUsers, 10);

    // Numeric Range Filtering (age >= 40)
    const matureUsers = db.query<UserRecord>(`SELECT * FROM users WHERE age >= ?;`, [40]);
    assertQueryResult(matureUsers, 6);

    // Boolean Status Filtering (is_active = 1)
    const activeUsers = db.query<UserRecord>(`SELECT * FROM users WHERE is_active = ?;`, [1]);
    assertQueryResult(activeUsers, 5);
  });

  test('ORDER BY: should sort records in ascending and descending order by age', async ({ db }) => {
    const ascUsers = db.query<UserRecord>(`SELECT * FROM users ORDER BY age ASC;`);
    expect(ascUsers[0].age).toBe(20);
    expect(ascUsers[ascUsers.length - 1].age).toBe(65);

    const descUsers = db.query<UserRecord>(`SELECT * FROM users ORDER BY age DESC;`);
    expect(descUsers[0].age).toBe(65);
    expect(descUsers[descUsers.length - 1].age).toBe(20);
  });

  test('LIMIT / OFFSET PAGINATION: should accurately handle pagination boundaries', async ({ db }) => {
    // Page 1 (Limit 3, Offset 0)
    const page1 = db.query<UserRecord>(`SELECT * FROM users ORDER BY id ASC LIMIT 3 OFFSET 0;`);
    assertQueryResult(page1, 3);
    expect(page1[0].first_name).toBe('User1');

    // Page 2 (Limit 3, Offset 3)
    const page2 = db.query<UserRecord>(`SELECT * FROM users ORDER BY id ASC LIMIT 3 OFFSET 3;`);
    assertQueryResult(page2, 3);
    expect(page2[0].first_name).toBe('User4');

    // Empty Result Page (Offset beyond total dataset)
    const emptyPage = db.query<UserRecord>(`SELECT * FROM users ORDER BY id ASC LIMIT 3 OFFSET 50;`);
    assertQueryResult(emptyPage, 0);

    // Limit larger than dataset
    const largeLimit = db.query<UserRecord>(`SELECT * FROM users ORDER BY id ASC LIMIT 100 OFFSET 0;`);
    assertQueryResult(largeLimit, 10);
  });

  test('DISTINCT & COUNT: should compute aggregate counts and unique column values', async ({ db }) => {
    // Total Count
    const totalCount = db.queryOne<{ count: number }>(`SELECT COUNT(*) as count FROM users;`)?.count;
    expect(totalCount).toBe(10);

    // Filtered Count
    const filteredCount = db.queryOne<{ count: number }>(`SELECT COUNT(*) as count FROM users WHERE age > 30;`)?.count;
    expect(filteredCount).toBe(7);

    // DISTINCT is_active values
    const distinctStatus = db.query<{ is_active: number }>(`SELECT DISTINCT is_active FROM users ORDER BY is_active ASC;`);
    expect(distinctStatus.length).toBe(2);
    expect(distinctStatus[0].is_active).toBe(0);
    expect(distinctStatus[1].is_active).toBe(1);
  });

  test('CONDITIONAL UPDATE & DELETE: should update or delete targeted record without affecting unrelated rows', async ({ db }) => {
    // Target update to single user
    const updateRes = db.execute(`UPDATE users SET first_name = ? WHERE age = ?;`, ['FortyUser', 40]);
    expect(updateRes.changes).toBe(1);

    const updatedUser = db.queryOne<UserRecord>(`SELECT * FROM users WHERE age = ?;`, [40]);
    expect(updatedUser?.first_name).toBe('FortyUser');

    // Target delete to single user
    const deleteRes = db.execute(`DELETE FROM users WHERE age = ?;`, [20]);
    expect(deleteRes.changes).toBe(1);

    assertRowCount(db, 'users', 9);
  });
});
