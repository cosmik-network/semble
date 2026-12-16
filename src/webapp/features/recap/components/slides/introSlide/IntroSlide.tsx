import { getSubject } from '../../../lib/recapText';
import type { RecapPartProps } from '../../../lib/recapView';
import RecapYear from '../../recapYear/RecapYear';
import SlideFrame from '../slideFrame/SlideFrame';
import classes from './IntroSlide.module.css';

export default function IntroSlide(props: RecapPartProps) {
  const { profile } = props.recap;

  return (
    <div className={classes.root}>
      <SlideFrame
        cover
        staged
        headline={
          <span className={classes.headline}>
            <span>{getSubject(profile, props.isOwner).possessive}</span>{' '}
            <RecapYear
              avatarUrl={profile.avatarUrl}
              className={classes.year}
              settle
            />{' '}
            <span>on Semble</span>
          </span>
        }
      />
    </div>
  );
}
