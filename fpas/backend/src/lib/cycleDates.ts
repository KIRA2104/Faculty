/** Treat cycle deadlines as inclusive calendar dates, regardless of legacy midnight timestamps. */
export function isCycleDeadlinePassed(deadline: Date, now = new Date()): boolean {
  const inclusiveEnd = new Date(Date.UTC(
    deadline.getUTCFullYear(),
    deadline.getUTCMonth(),
    deadline.getUTCDate(),
    23, 59, 59, 999
  ));
  return now.getTime() > inclusiveEnd.getTime();
}
