import { ApiError } from '@/api-client/errors';
import { getProfile } from '@/features/profile/lib/dal';
import { UnavailableError } from './hydrateTop';

/**
 * getProfile for recap lists: a profile that can't be fetched (deleted or
 * deactivated account) throws UnavailableError, which hydrateTop treats as
 * "skip this row, backfill with the next one".
 *
 * The deployed API reports those as a 500 with 'Profile not found' in the
 * message rather than a 404 — match the message until the backend fix
 * ships. Real 404/400s are already covered by hydrateTop's isGone, and
 * anything else still rejects so a flaky lookup can't silently reorder.
 */
export function getProfileOrSkip(did: string) {
  return getProfile(did).catch((error: unknown) => {
    if (error instanceof ApiError && /Profile not found/i.test(error.message)) {
      throw new UnavailableError(error.message);
    }
    throw error;
  });
}
