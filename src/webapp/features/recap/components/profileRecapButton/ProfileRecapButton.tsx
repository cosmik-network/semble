import { isRecapPromoLive } from '../../lib/recapPromo';
import { getPromotableRecap } from '../../lib/recapPromo.server';
import { getRecapHref, getRecapStoryHref } from '../../lib/recapLinks';
import { RecapYear } from '../recapBanner/RecapBanner';
import RecapGlow from '../recapGlow/RecapGlow';
import classes from '../recapBanner/RecapBanner.module.css';
import RecapCtaButton from '../recapBanner/RecapCtaButton';

interface Props {
  did: string;
  handle: string;
  isOwner: boolean;
}

export default async function ProfileRecapButton(props: Props) {
  if (!isRecapPromoLive() || !(await getPromotableRecap(props.did)))
    return null;

  return (
    <RecapCtaButton
      href={
        props.isOwner
          ? getRecapStoryHref(props.handle)
          : getRecapHref(props.handle)
      }
      placement="profile"
      variant="default"
      radius="xl"
      w="fit-content"
      className={classes.pill}
    >
      <RecapGlow variant="pill" />
      <span className={classes.pillLabel}>
        {props.isOwner && 'Your '}
        <RecapYear /> recap
      </span>
    </RecapCtaButton>
  );
}
