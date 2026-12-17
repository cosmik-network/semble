import { cookies } from 'next/headers';
import { cache } from 'react';
import { getServerFeatureFlags } from '@/lib/serverFeatureFlags';
import { buildRecap } from './buildRecap';
import { getRecap } from './dal.server';
import {
  getRecapDismissedCookie,
  isRecapPromoLive,
  type RecapPromoPlacement,
} from './recapPromo';

export async function isRecapEnabled() {
  return (await getServerFeatureFlags()).recap2026;
}

export async function isRecapPromoShown() {
  return isRecapPromoLive() && (await isRecapEnabled());
}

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
