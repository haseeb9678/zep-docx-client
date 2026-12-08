export function shouldRetrySave(
  failureCount: number,
  online: boolean,
  statusCode: number | undefined,
  hasGraphQLErrors: boolean,
): boolean {
  if (!online || failureCount >= 2) return false;
  if (statusCode === undefined) return !hasGraphQLErrors;
  return statusCode === 408 || statusCode === 425 || statusCode === 429 || statusCode >= 500;
}

export function saveRetryDelay(attempt: number, random = Math.random()): number {
  const maximum = Math.min(500 * 2 ** Math.max(0, attempt), 5_000);
  return Math.floor(Math.max(0, Math.min(1, random)) * maximum);
}
