import { NETWORK_RECAP_PATH } from '../../lib/recapLinks';
import { RecapYear } from '../recapBanner/RecapBanner';
import classes from '../recapBanner/RecapBanner.module.css';
import RecapCtaButton from '../recapBanner/RecapCtaButton';
import RecapGlow from '../recapGlow/RecapGlow';

export default function LandingRecapButton() {
  return (
    <RecapCtaButton
      href={NETWORK_RECAP_PATH}
      placement="landing"
      variant="default"
      size="compact-sm"
      radius="xl"
      className={classes.pill}
    >
      <RecapGlow variant="pill" />
      <span className={classes.pillLabel}>
        Semble <RecapYear /> Recap
      </span>
    </RecapCtaButton>
  );
}
