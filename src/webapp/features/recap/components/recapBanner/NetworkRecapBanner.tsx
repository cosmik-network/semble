import { Suspense } from 'react';
import { getSession } from '@/lib/auth/dal.server';
import {
  getPromotableRecap,
  isRecapPromoDismissed,
  isRecapPromoShown,
} from '../../lib/recapPromo.server';
import { getRecapStoryHref, NETWORK_RECAP_PATH } from '../../lib/recapLinks';
import RecapBanner, { RecapYear } from './RecapBanner';
import RecapCtaButton from './RecapCtaButton';

interface Props {
  placement: 'explore' | 'home-network';
}

export default async function NetworkRecapBanner(props: Props) {
  const dismissible = props.placement !== 'explore';
  if (
    !(await isRecapPromoShown()) ||
    (dismissible && (await isRecapPromoDismissed(props.placement)))
  )
    return null;

  return (
    <RecapBanner
      title={
        <>
          Semble in <RecapYear />
        </>
      }
      description="The people, collections and links of the year"
      href={NETWORK_RECAP_PATH}
      cta="See the network recap"
      secondaryCta={
        props.placement === 'explore' && (
          // Its own boundary, as the recap's stats queries are slow when cold
          <Suspense fallback={null}>
            <PersonalRecapButton />
          </Suspense>
        )
      }
      placement={props.placement}
      dismissible={dismissible}
    />
  );
}

async function PersonalRecapButton() {
  const user = await getSession();
  if (!user || !(await getPromotableRecap(user.id))) return null;

  return (
    <RecapCtaButton
      href={getRecapStoryHref(user.handle)}
      placement="explore-personal"
      variant="default"
    >
      See yours
    </RecapCtaButton>
  );
}
