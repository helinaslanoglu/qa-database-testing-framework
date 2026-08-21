import { test, expect } from '../../src/fixtures/test.fixture.js';
import { createMultipleUsers } from '../../src/data/user.factory.js';
import { UserRecord } from '../../src/models/user.model.js';
import { measureQuery } from '../../src/utils/query-timer.js';
import { config } from '../../src/config/env.config.js';

test.describe('Query Performance & Timing SLA Testing @database @performance', () => {
  test.beforeEach(async ({ db }) => {
    // Seed test dataset
    const users = createMultipleUsers(25);
    for (const u of users) {
      db.execute(
        `INSERT INTO users (first_name, last_name, email, age) VALUES (?, ?, ?, ?);`,
        [u.first_name, u.last_name, u.email, u.age]
      );
    }
  });

  test('QUERY DURATION SLA: should execute SELECT query within configured performance threshold', async ({ db }) => {
    const timing = measureQuery(() => {
      return db.query<UserRecord>(`SELECT * FROM users WHERE age >= ? ORDER BY id DESC;`, [25]);
    });

    expect(timing.result.length).toBeGreaterThan(0);
    expect(timing.durationMs).toBeGreaterThan(0);

    // Verify query duration satisfies configured SLA threshold
    expect(
      timing.durationMs,
      `Query duration (${timing.durationMs.toFixed(2)}ms) exceeded SLA threshold (${config.querySlaMs}ms)`
    ).toBeLessThan(config.querySlaMs);
  });

  test('JOIN QUERY PERFORMANCE: should execute relational JOIN query within SLA threshold', async ({ db }) => {
    const timing = measureQuery(() => {
      return db.query(`
        SELECT u.id, u.first_name, COUNT(p.id) as post_count
        FROM users u
        LEFT JOIN posts p ON u.id = p.user_id
        GROUP BY u.id;
      `);
    });

    expect(timing.result.length).toBe(25);
    expect(timing.durationMs).toBeLessThan(config.querySlaMs);
  });
});
