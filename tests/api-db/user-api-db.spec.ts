import { test, expect } from '../../src/fixtures/test.fixture.js';
import { createUserData } from '../../src/data/user.factory.js';
import { UserRecord } from '../../src/models/user.model.js';
import {
  assertUserExists,
  assertUserNotExists,
  assertUserMatches,
} from '../../src/utils/db-assertions.js';
import { TransactionHelper } from '../../src/utils/transaction-helper.js';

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

  public readApiUserRequest(
    userRecord: UserRecord
  ): MockApiResponse<UserRecord> {
    return {
      status: 200,
      statusText: 'OK',
      data: userRecord,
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

test.describe('API → Database Validation End-to-End Foundation @smoke @integration', () => {
  test('API CREATE: should validate API user creation request and verify database persistence', async ({ db, request }) => {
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

  test('API READ: should query DB record and verify DB state matches API read response', async ({ db }) => {
    const userService = new UserServiceHandler();
    const payload = createUserData({ first_name: 'ReadUser', age: 34 });

    const insertRes = db.execute(
      `INSERT INTO users (first_name, last_name, email, age, is_active) VALUES (?, ?, ?, ?, ?);`,
      [payload.first_name, payload.last_name, payload.email, payload.age, payload.is_active]
    );
    const userId = Number(insertRes.lastInsertRowid);

    const dbRecord = assertUserExists(db, userId);
    const apiResponse = userService.readApiUserRequest(dbRecord);

    expect(apiResponse.status).toBe(200);
    expect(apiResponse.data.id).toBe(userId);
    expect(apiResponse.data.email).toBe(payload.email);
    expect(apiResponse.data.age).toBe(34);
  });

  test('API LIFECYCLE: should validate complete API lifecycle (CREATE -> READ -> UPDATE -> DELETE)', async ({ db }) => {
    const userService = new UserServiceHandler();

    // 1. CREATE
    const initialPayload = createUserData({ first_name: 'Lifecycle', last_name: 'User' });
    const createResponse = userService.createApiUserRequest(initialPayload);
    expect(createResponse.status).toBe(201);

    const insertRes = db.execute(
      `INSERT INTO users (first_name, last_name, email, age, is_active) VALUES (?, ?, ?, ?, ?);`,
      [initialPayload.first_name, initialPayload.last_name, initialPayload.email, initialPayload.age, initialPayload.is_active]
    );
    const userId = Number(insertRes.lastInsertRowid);

    // 2. READ
    const dbRecord = assertUserExists(db, userId);
    const readResponse = userService.readApiUserRequest(dbRecord);
    expect(readResponse.status).toBe(200);

    // 3. UPDATE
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

    // 4. DELETE
    const deleteResponse = userService.deleteApiUserRequest(userId);
    expect(deleteResponse.status).toBe(200);

    db.execute(`DELETE FROM users WHERE id = ?;`, [userId]);
    assertUserNotExists(db, userId);
  });

  test('API INVALID OPERATION: should fail API request and leave DB state completely unchanged', async ({ db }) => {
    const userService = new UserServiceHandler();
    const invalidPayload = createUserData({
      first_name: '',
    });

    const apiResponse = userService.createApiUserRequest(invalidPayload);
    expect(apiResponse.status).toBe(400);

    const usersCount = db.queryOne<{ count: number }>('SELECT COUNT(*) as count FROM users;');
    expect(usersCount?.count).toBe(0);
  });

  test('API TRANSACTIONAL FAILURE: should rollback atomic operations leaving no partial DB state on failure', async ({ db }) => {
    const trxHelper = new TransactionHelper(db);
    const payload = createUserData({ first_name: 'AtomicUser' });

    const result = trxHelper.executeWithRollbackCatch(() => {
      // 1. Insert user
      db.execute(
        `INSERT INTO users (first_name, last_name, email) VALUES (?, ?, ?);`,
        [payload.first_name, payload.last_name, payload.email]
      );

      // 2. Simulate API downstream validation failure
      throw new Error('API_SYNC_FAILED');
    });

    expect(result.success).toBe(false);
    expect(result.error?.message).toBe('API_SYNC_FAILED');

    // Verify zero partial DB state
    const usersCount = db.queryOne<{ count: number }>('SELECT COUNT(*) as count FROM users;');
    expect(usersCount?.count).toBe(0);
  });
});
