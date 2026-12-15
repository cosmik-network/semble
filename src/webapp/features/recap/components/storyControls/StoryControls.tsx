import { useRef } from 'react';
import { flushSync } from 'react-dom';
import { Button, Group } from '@mantine/core';
import { IoArrowBack, IoArrowForward } from 'react-icons/io5';
import { LinkButton } from '@/components/link/MantineLink';
import shellClasses from '../recapShell/RecapShell.module.css';
import classes from './StoryControls.module.css';

interface Props {
  isFirst: boolean;
  isLast: boolean;
  onBack: () => void;
  onNext: () => void;
  overviewHref: string;
}

export default function StoryControls(props: Props) {
  const footerRef = useRef<HTMLDivElement>(null);

  // The first and last slides have other buttons, so the one that was pressed
  // can disappear and take the keyboard focus with it
  const step = (move: () => void) => {
    flushSync(move);
    const footer = footerRef.current;
    if (!footer || footer.contains(document.activeElement)) return;
    (footer.lastElementChild as HTMLElement).focus();
  };

  return (
    <footer className={classes.root}>
      <Group
        ref={footerRef}
        className={classes.bar}
        data-bare={props.isFirst || undefined}
        gap="xs"
        wrap="nowrap"
      >
        {!props.isFirst && (
          <Button
            className={`${classes.button} ${classes.back} ${shellClasses.surface}`}
            size="md"
            onClick={() => step(props.onBack)}
            aria-label="Back"
          >
            <IoArrowBack size={20} />
          </Button>
        )}
        {props.isLast ? (
          <LinkButton
            href={props.overviewHref}
            className={classes.button}
            variant="light"
            color="gray"
            // The light variant's gray text is too faint
            c="bright"
            size="md"
          >
            See the full recap
          </LinkButton>
        ) : (
          // One button that changes its label, so it keeps focus after Start
          <Button
            key="next"
            className={`${classes.button} ${classes.next}`}
            size="md"
            rightSection={<IoArrowForward size={18} />}
            onClick={() => step(props.onNext)}
          >
            {props.isFirst ? 'Start' : 'Next'}
          </Button>
        )}
      </Group>
    </footer>
  );
}
