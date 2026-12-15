import { isRecapPromoLive } from '../../lib/recapPromo';
import { isRecapPromoDismissed } from '../../lib/recapPromo.server';
import { NETWORK_RECAP_PATH } from '../../lib/recapLinks';
import RecapBanner, { RecapYear } from './RecapBanner';

interface Props {
  placement: 'explore' | 'home-network';
}

export default async function NetworkRecapBanner(props: Props) {
  if (!isRecapPromoLive() || (await isRecapPromoDismissed(props.placement)))
    return null;

  const isFeature = props.placement === 'explore';

  return (
    <RecapBanner
      title={
        <>
          Semble in <RecapYear />
        </>
      }
      description={
        isFeature
          ? 'A year of curating together: the people, collections and links that shaped Semble.'
          : 'The people, collections and links of the year'
      }
      href={NETWORK_RECAP_PATH}
      cta="See the network recap"
      placement={props.placement}
      layout={isFeature ? 'feature' : 'compact'}
    />
  );
}
