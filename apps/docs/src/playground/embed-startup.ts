/**
 * Rejects when the embed overruns its startup budget. The mount keeps
 * running underneath — a late success still clears the failure — but the
 * page never sits on a blank box without saying so.
 */
export function withStartupTimeout<T>(work: Promise<T>, ms: number, message: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms);
  });
  return Promise.race([work, timeout]).finally(() => {
    if (timer !== undefined) clearTimeout(timer);
  });
}
