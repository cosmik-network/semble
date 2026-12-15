import type { CSSProperties, ReactElement, ReactNode } from 'react';
import { Box, Stack, Text, Title } from '@mantine/core';
import type { Sentence } from '../../../lib/storyCopy';
import classes from './SlideFrame.module.css';

interface Props {
  /** An element for a headline with its own layout. */
  headline: Sentence | ReactElement;
  support?: string;
  /** Sets the headline's focus on its own line, as large as the column allows. */
  display?: boolean;
  /** The headline's focus is a person's name, which is blue. */
  person?: boolean;
  /** Centered, and fills the height it's given. Without media, the headline's
      focus gets as large as the screen allows. */
  cover?: boolean;
  /** For the big moments: the media arrives first, then the text. */
  staged?: boolean;
  /** Sits above the headline. */
  media?: ReactNode;
  /** Sits below the text at every width, unlike children. */
  action?: ReactNode;
  children?: ReactNode;
  /** Less room between the text and what's below it, where they stack. */
  snug?: boolean;
}

export default function SlideFrame(props: Props) {
  const focus =
    Array.isArray(props.headline) &&
    props.headline.find((part) => typeof part !== 'string');
  const length = focus ? focus.focus.length : 0;
  const hasBody = Boolean(props.action || props.children);

  return (
    <div
      className={classes.root}
      data-columns={props.children ? true : undefined}
      data-cover={props.cover || undefined}
      data-staged={props.staged || undefined}
      data-snug={props.snug || undefined}
    >
      <Stack gap="md" className={classes.head}>
        {props.media}
        <Stack gap="sm" className={classes.text}>
          <Title
            order={1}
            className={classes.headline}
            style={{ '--length': length } as CSSProperties}
          >
            {!Array.isArray(props.headline)
              ? props.headline
              : props.headline.map((part, index) =>
                  typeof part === 'string' ? (
                    part
                  ) : (
                    <Box
                      key={index}
                      component="span"
                      className={
                        props.display ? classes.display : classes.focus
                      }
                      data-person={props.person || undefined}
                    >
                      {part.focus}
                    </Box>
                  ),
                )}
          </Title>
          {props.support && (
            <Text c="dimmed" className={classes.support}>
              {props.support}
            </Text>
          )}
        </Stack>
      </Stack>

      {hasBody && (
        <Stack gap="xl" className={classes.body}>
          {props.action && <div>{props.action}</div>}
          {props.children}
        </Stack>
      )}
    </div>
  );
}
