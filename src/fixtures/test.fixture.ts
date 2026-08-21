import fs from 'fs';
import path from 'path';
import { test as base } from '@playwright/test';
import { DatabaseClient } from '../clients/database/DatabaseClient.js';
import { SqliteDatabaseClient } from '../clients/database/SqliteDatabaseClient.js';
import { config } from '../config/env.config.js';

export interface TestFixtures {
  db: DatabaseClient;
}

export const test = base.extend<TestFixtures>({
  db: async ({}, use, testInfo) => {
    const sanitizedTitle = testInfo.title.replace(/[^a-zA-Z0-9_-]/g, '_');
    const testDbPath = path.resolve(
      path.dirname(config.databasePath),
      `test_${testInfo.testId}_${sanitizedTitle}.db`
    );

    const client = new SqliteDatabaseClient(testDbPath);
    client.connect();

    const schemaPath = path.resolve(process.cwd(), 'config/schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
    client.initializeSchema(schemaSql);

    await use(client);

    client.close();

    if (fs.existsSync(testDbPath)) {
      try {
        fs.unlinkSync(testDbPath);
      } catch {
        // Safe teardown ignoring transient file locking on OS cleanup
      }
    }
  },
});

export { expect } from '@playwright/test';
