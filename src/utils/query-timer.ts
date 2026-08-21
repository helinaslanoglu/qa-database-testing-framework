export interface QueryTimingResult<T> {
  result: T;
  durationMs: number;
}

export function measureQuery<T>(queryFn: () => T): QueryTimingResult<T> {
  const startTime = process.hrtime.bigint();
  const result = queryFn();
  const endTime = process.hrtime.bigint();

  // Convert nanoseconds to milliseconds (with microsecond precision)
  const durationMs = Number(endTime - startTime) / 1_000_000;

  return {
    result,
    durationMs,
  };
}
