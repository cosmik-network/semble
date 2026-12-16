import { Avatar, VisuallyHidden } from '@mantine/core';
import { getSubject } from '../../../lib/recapText';
import type { RecapPartProps } from '../../../lib/recapView';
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
            <span className={classes.year}>
              2{/* The avatar stands in for the 0, when there is one */}
              {profile.avatarUrl ? (
                <>
                  <Avatar
                    src={profile.avatarUrl}
                    alt=""
                    aria-hidden
                    radius={999}
                    className={classes.zero}
                    style={{ width: '0.64em', height: '0.76em' }}
                  />
                  <VisuallyHidden>0</VisuallyHidden>
                </>
              ) : (
                '0'
              )}
              26
            </span>{' '}
            <span>on Semble</span>
          </span>
        }
      />
    </div>
  );
}
