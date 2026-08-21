import { DatabaseClient } from '../clients/database/DatabaseClient.js';

export interface TransactionStepResult<T> {
  success: boolean;
  data?: T;
  error?: Error;
}

export class TransactionHelper {
  private readonly db: DatabaseClient;

  constructor(db: DatabaseClient) {
    this.db = db;
  }

  /**
   * Executes a transactional callback through the DatabaseClient abstraction.
   * Automatically commits on success and rolls back if an error is thrown.
   */
  public executeTransaction<T>(action: () => T): T {
    return this.db.transaction(action);
  }

  /**
   * Executes a transactional callback expected to fail and rollback.
   * Returns a result object indicating success or captured rollback error.
   */
  public executeWithRollbackCatch<T>(action: () => T): TransactionStepResult<T> {
    try {
      const data = this.db.transaction(action);
      return { success: true, data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error : new Error(String(error)),
      };
    }
  }
}
