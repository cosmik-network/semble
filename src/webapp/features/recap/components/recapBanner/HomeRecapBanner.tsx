import {
  getOnboardingStatus,
  isOnboardingPending,
} from '@/features/onboarding/lib/dal.server';
import { getSession } from '@/lib/auth/dal.server';
import { isRecapPromoLive } from '../../lib/recapPromo';
import {
  getPromotableRecap,
  isRecapPromoDismissed,
} from '../../lib/recapPromo.server';
import { getRecapStoryHref } from '../../lib/recapLinks';
import RecapBanner, { RecapYear } from './RecapBanner';

export default async function HomeRecapBanner() {
  if (!isRecapPromoLive()) return null;

  const user = await getSession();
  if (!user) return null;

  // Before the recap, whose stats queries are slow on a cold cache
  const [{ status }, dismissed] = await Promise.all([
    getOnboardingStatus(),
    isRecapPromoDismissed('home'),
  ]);
  if (isOnboardingPending(status) || dismissed) return null;

  if (!(await getPromotableRecap(user.id))) return null;

  return (
    <RecapBanner
      title={
        <>
          Your <RecapYear /> on Semble
        </>
      }
      description="What you saved, connected and found first"
      href={getRecapStoryHref(user.handle)}
      cta="See your recap"
      placement="home"
    />
  );
}
