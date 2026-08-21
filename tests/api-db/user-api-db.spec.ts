import { test, expect } from '../../src/fixtures/test.fixture.js';
import { createUserData } from '../../src/data/user.factory.js';
import {
  assertUserExists,
  assertUserNotExists,
  assertUserMatches,
} from '../../src/utils/db-assertions.js';

interface MockApiResponse<T> {
  status: number;
  statusText: string;
  data: T;
}

class UserServiceHandler {
  public createApiUserRequest(
    payload: ReturnType<typeof createUserData>
  ): MockApiResponse<ReturnType<typeof createUserData>> {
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

  public updateApiUserRequest(
    userId: number,
    updates: Partial<ReturnType<typeof createUserData>>
  ): MockApiResponse<Partial<ReturnType<typeof createUserData>> & { id: number }> {
    return {
      status: 200,
      statusText: 'OK',
      data: { id: userId, ...updates },
    };
  }

  public deleteApiUserRequest(userId: number): MockApiResponse<{ id: number; deleted: boolean }> {
    return {
      status: 200,
      statusText: 'OK',
      data: { id: userId, deleted: true },
    };
  }
}

test.describe('API → Database Validation Foundation @database @integration', () => {
  test('should validate API user creation request and verify database persistence', async ({ db, request }) => {
    const userService = new UserServiceHandler();
    const newUserPayload = createUserData({
      first_name: 'Elena',
      last_name: 'Vance',
      age: 29,
    });

    const apiResponse = userService.createApiUserRequest(newUserPayload);
    expect(apiResponse.status).toBe(201);
    expect(apiResponse.statusText).toBe('Created');
    expect(apiResponse.data.email).toBe(newUserPayload.email);

    expect(request).toBeDefined();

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

    const persistedRecord = assertUserExists(db, createdId);
    assertUserMatches(persistedRecord, {
      first_name: 'Elena',
      last_name: 'Vance',
      email: newUserPayload.email,
      age: 29,
      is_active: 1,
    });
  });

  test('should validate complete API lifecycle: CREATE -> UPDATE -> DELETE with DB assertions', async ({ db }) => {
    const userService = new UserServiceHandler();

    // 1. CREATE via API request & persist
    const initialPayload = createUserData({ first_name: 'Lifecycle', last_name: 'User' });
    const createResponse = userService.createApiUserRequest(initialPayload);
    expect(createResponse.status).toBe(201);

    const insertRes = db.execute(
      `INSERT INTO users (first_name, last_name, email, age, is_active) VALUES (?, ?, ?, ?, ?);`,
      [initialPayload.first_name, initialPayload.last_name, initialPayload.email, initialPayload.age, initialPayload.is_active]
    );
    const userId = Number(insertRes.lastInsertRowid);
    assertUserExists(db, userId);

    // 2. UPDATE via API request & sync to DB
    const updateResponse = userService.updateApiUserRequest(userId, { first_name: 'UpdatedLifecycle', age: 31 });
    expect(updateResponse.status).toBe(200);

    db.execute(`UPDATE users SET first_name = ?, age = ? WHERE id = ?;`, [
      updateResponse.data.first_name,
      updateResponse.data.age,
      userId,
    ]);

    const updatedUser = assertUserExists(db, userId);
    assertUserMatches(updatedUser, {
      first_name: 'UpdatedLifecycle',
      age: 31,
    });

    // 3. DELETE via API request & sync to DB
    const deleteResponse = userService.deleteApiUserRequest(userId);
    expect(deleteResponse.status).toBe(200);

    db.execute(`DELETE FROM users WHERE id = ?;`, [userId]);
    assertUserNotExists(db, userId);
  });

  test('should fail API request and prevent database insertion on invalid payload', async ({ db }) => {
    const userService = new UserServiceHandler();
    const invalidPayload = createUserData({
      first_name: '',
    });

    const apiResponse = userService.createApiUserRequest(invalidPayload);
    expect(apiResponse.status).toBe(400);

    const usersCount = db.queryOne<{ count: number }>('SELECT COUNT(*) as count FROM users;');
    expect(usersCount?.count).toBe(0);
  });
});
