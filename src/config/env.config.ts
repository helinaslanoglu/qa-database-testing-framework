import path from 'path';
import dotenv from 'dotenv';

// Load .env file if available
dotenv.config();

export interface EnvironmentConfig {
  nodeEnv: string;
  databasePath: string;
  querySlaMs: number;
  isTest: boolean;
}

const rootDir = process.cwd();

export const config: EnvironmentConfig = {
  nodeEnv: process.env.NODE_ENV || 'test',
  databasePath: path.resolve(
    rootDir,
    process.env.DATABASE_PATH || './test-data/test.db'
  ),
  querySlaMs: parseInt(process.env.DB_QUERY_SLA_MS || '100', 10),
  isTest: (process.env.NODE_ENV || 'test') === 'test',
};
