import { getSession } from './auth/dal.server';
import {
  TEAM_HANDLES,
  EARLY_TESTERS_HANDLES,
} from '../../shared/constants/featureFlags';

export async function getServerFeatureFlags() {
  const user = await getSession();

  const show =
    process.env.VERCEL_ENV !== 'production' ||
    (user?.handle &&
      (EARLY_TESTERS_HANDLES.has(user.handle) ||
        TEAM_HANDLES.has(user.handle)));

  const showForTeam =
    process.env.VERCEL_ENV !== 'production' ||
    (user?.handle && TEAM_HANDLES.has(user.handle));

  return {
    cardSearch: show,
    urlTypeFilter: show,
    leafletMentions: show,
    animatedLandingTitle: show,
    openCollections: true,
    following: true,
    connections: true,
    graphView: false,
    onboarding: show,
    bskyFollows: showForTeam,
    canvas: true,
    recap2026: Boolean(showForTeam),
    picksOf2026: Boolean(showForTeam),
  };
}
