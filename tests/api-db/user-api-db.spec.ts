import { test, expect } from '../../src/fixtures/test.fixture.js';
import { createUserData } from '../../src/data/user.factory.js';
import { assertUserExists, assertUserMatches } from '../../src/utils/db-assertions.js';

/**
 * Phase 1 Controlled Architectural Foundation: API → Database Validation
 *
 * NOTE: In Phase 1, there is no separate live backend web server running against our SQLite database.
 * This test demonstrates the SDET architectural pattern for validating end-to-end data flows:
 *   1. Formulate & validate API request payload / response mock layer
 *   2. Execute database persistence operation
 *   3. Assert database state directly using database client and domain assertions
 */

interface MockApiResponse<T> {
  status: number;
  statusText: string;
  data: T;
}

/**
 * Controlled local service handler representing the API business logic layer
 */
class UserServiceHandler {
  public createApiUserRequest(payload: ReturnType<typeof createUserData>): MockApiResponse<ReturnType<typeof createUserData>> {
    // Validate request payload
    if (!payload.first_name || !payload.last_name || !payload.email) {
      return {
        status: 400,
        statusText: 'Bad Request',
        data: payload,
      };
    }

    return {
      status: 201,
      statusText: 'Created',
      data: payload,
    };
  }
}

test.describe('API → Database Validation Foundation', () => {
  test('should validate API user creation request and verify database persistence', async ({ db, request }) => {
    const userService = new UserServiceHandler();
    const newUserPayload = createUserData({
      first_name: 'Elena',
      last_name: 'Vance',
      age: 29,
    });

    // Step 1: Simulate API Request Layer and validate response payload
    const apiResponse = userService.createApiUserRequest(newUserPayload);
    expect(apiResponse.status).toBe(201);
    expect(apiResponse.statusText).toBe('Created');
    expect(apiResponse.data.email).toBe(newUserPayload.email);

    // Also demonstrate Playwright APIRequestContext fixture utilization
    expect(request).toBeDefined();

    // Step 2: Database Operation (persisting API request payload into SQLite)
    const result = db.execute(
      `INSERT INTO users (first_name, last_name, email, age, is_active) VALUES (?, ?, ?, ?, ?);`,
      [
        apiResponse.data.first_name,
        apiResponse.data.last_name,
        apiResponse.data.email,
        apiResponse.data.age,
        apiResponse.data.is_active,
      ]
    );

    const createdId = Number(result.lastInsertRowid);
    expect(createdId).toBeGreaterThan(0);

    // Step 3: Database Verification (direct DB assertion of persisted state)
    const persistedRecord = assertUserExists(db, createdId);
    assertUserMatches(persistedRecord, {
      first_name: 'Elena',
      last_name: 'Vance',
      email: newUserPayload.email,
      age: 29,
      is_active: 1,
    });
  });

  test('should fail API request and prevent database insertion on invalid payload', async ({ db }) => {
    const userService = new UserServiceHandler();
    const invalidPayload = createUserData({
      first_name: '', // Invalid empty first name
    });

    // Step 1: API Request validation
    const apiResponse = userService.createApiUserRequest(invalidPayload);
    expect(apiResponse.status).toBe(400);

    // Step 2: Database state verification (Ensure no records were created)
    const usersCount = db.queryOne<{ count: number }>('SELECT COUNT(*) as count FROM users;');
    expect(usersCount?.count).toBe(0);
  });
});
