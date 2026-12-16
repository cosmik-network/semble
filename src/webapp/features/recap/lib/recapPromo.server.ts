import { cookies } from 'next/headers';
import { cache } from 'react';
import { buildRecap } from './buildRecap';
import { getRecap } from './dal.server';
import {
  getRecapDismissedCookie,
  type RecapPromoPlacement,
} from './recapPromo';

export async function isRecapPromoDismissed(placement: RecapPromoPlacement) {
  return (await cookies()).has(getRecapDismissedCookie(placement));
}

/** Null without an archetype (too little activity) or when the fetch fails. */
export const getPromotableRecap = cache(async (did: string) => {
  try {
    const recap = buildRecap(await getRecap(did));
    return recap.archetype ? recap : null;
  } catch {
    return null;
  }
});
