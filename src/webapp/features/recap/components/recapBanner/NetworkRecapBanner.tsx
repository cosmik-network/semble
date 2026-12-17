import { isRecapPromoLive } from '../../lib/recapPromo';
import { isRecapPromoDismissed } from '../../lib/recapPromo.server';
import { NETWORK_RECAP_PATH } from '../../lib/recapLinks';
import RecapBanner, { RecapYear } from './RecapBanner';

interface Props {
  placement: 'explore' | 'home-network';
}

export default async function NetworkRecapBanner(props: Props) {
  const dismissible = props.placement !== 'explore';
  if (
    !isRecapPromoLive() ||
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
      placement={props.placement}
      dismissible={dismissible}
    />
  );
}
