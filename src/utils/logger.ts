export interface LogEntry {
  timestamp: string;
  category: string;
  operation: string;
  tableName: string;
  durationMs: number;
  rowsAffected?: number;
}

class DatabaseLogger {
  private isEnabled: boolean = true;

  public setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
  }

  public logQuery(
    category: 'INSERT' | 'SELECT' | 'UPDATE' | 'DELETE' | 'TRANSACTION' | 'DDL',
    tableName: string,
    durationMs: number,
    rowsAffected?: number
  ): LogEntry {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      category: 'DB',
      operation: category,
      tableName,
      durationMs: parseFloat(durationMs.toFixed(2)),
      rowsAffected,
    };

    if (this.isEnabled && process.env.NODE_ENV !== 'test_quiet') {
      const rowsText = rowsAffected !== undefined ? ` | rows=${rowsAffected}` : '';
      // Structured secret-safe log format
      // eslint-disable-next-line no-console
      console.log(`[DB] ${entry.operation} ${entry.tableName} | ${entry.durationMs}ms${rowsText}`);
    }

    return entry;
  }
}

export const dbLogger = new DatabaseLogger();
