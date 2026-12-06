/**
 * Kör `task` för varje element med högst `limit` samtidiga anrop. Resultaten
 * kommer i samma ordning som indata. Ett fel avbryter inte pågående anrop,
 * men det första felet kastas när alla anrop är klara.
 */
export async function mapWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  task: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  const errors: unknown[] = [];
  let next = 0;

  async function worker() {
    while (next < items.length) {
      const index = next;
      next += 1;
      try {
        results[index] = await task(items[index]!, index);
      } catch (error) {
        errors.push(error);
      }
    }
  }

  const workerCount = Math.max(1, Math.min(limit, items.length));
  await Promise.all(Array.from({ length: workerCount }, worker));

  if (errors.length > 0) throw errors[0];
  return results;
}
