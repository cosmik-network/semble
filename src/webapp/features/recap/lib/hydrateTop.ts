import { ApiError } from '@/api-client/errors';

/** Thrown by a resolver for a row whose item exists but can't be shown. */
export class UnavailableError extends Error {}

const isGone = (error: unknown) =>
  error instanceof UnavailableError ||
  (error instanceof ApiError &&
    (error.statusCode === 404 || error.statusCode === 400));

/**
 * Resolves the first `limit` rows that still exist. Deleted or unavailable
 * rows are skipped and later rows take their place; any other failure
 * rejects, so a flaky lookup can't silently reorder the top.
 */
export async function hydrateTop<Row, Item>(
  rows: Row[],
  resolve: (row: Row) => Promise<Item>,
  limit = rows.length,
): Promise<{ row: Row; item: Item }[]> {
  const hydrated: { row: Row; item: Item }[] = [];
  const pending = [...rows];

  while (hydrated.length < limit && pending.length > 0) {
    const batch = pending.splice(0, limit - hydrated.length);
    const entries = await Promise.all(
      batch.map((row) =>
        resolve(row).then(
          (item) => ({ row, item }),
          (error: unknown) => {
            if (isGone(error)) return null;
            throw error;
          },
        ),
      ),
    );
    hydrated.push(...entries.filter((entry) => entry !== null));
  }

  return hydrated;
}
