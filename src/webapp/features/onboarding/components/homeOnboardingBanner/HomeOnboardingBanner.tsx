import { getOnboardingStatus, isOnboardingPending } from '../../lib/dal.server';
import { resumePoint } from '../../lib/resumePoint';
import HomeOnboardingBannerCard from './HomeOnboardingBannerCard';

export default async function HomeOnboardingBanner() {
  const { state, status } = await getOnboardingStatus();
  if (!isOnboardingPending(status)) return null;

  const isResuming = status === 'IN_PROGRESS';

  return (
    <HomeOnboardingBannerCard
      isResuming={isResuming}
      resume={resumePoint(isResuming, state)}
    />
  );
}
