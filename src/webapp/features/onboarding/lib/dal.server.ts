import { cache } from 'react';
import { createServerSembleClient } from '@/services/server.apiClient';

/** The dal.ts twin authenticates through the browser and cannot run in SSR. */
export const getOnboardingState = cache(async () => {
  const client = await createServerSembleClient();
  return client.getOnboardingState();
});

/** A failed lookup reads as not started, so setup is still offered. */
export const getOnboardingStatus = async () => {
  const state = await getOnboardingState().catch(() => null);
  return { state, status: state?.onboardingState ?? 'NOT_STARTED' };
};

export const isOnboardingPending = (status: string) =>
  status === 'NOT_STARTED' || status === 'IN_PROGRESS';
