import type { CSSProperties } from 'react';
import { Card, Stack, Text } from '@mantine/core';
import type { RecapPartProps } from '../../../lib/recapView';
import { getSubject } from '../../../lib/recapText';
import { getFinder, getTopLinkCopy } from '../../../lib/storyCopy';
import useLinkPreviews from '../../../lib/useLinkPreviews';
import SlideFrame from '../slideFrame/SlideFrame';
import LinkRow from './LinkRow';
import classes from './TopLinkSlide.module.css';

export default function TopLinkSlide(props: RecapPartProps) {
  const links = props.recap.firstLinks;
  const previews = useLinkPreviews(links);
  const [top, ...rest] = links.map((link, index) => ({
    ...link,
    metadata: previews[index].data?.metadata,
  }));
  if (!top) return null;
  const finder = getFinder(props);
  const { possessive } = getSubject(props.recap.profile, props.isOwner);

  return (
    <SlideFrame {...getTopLinkCopy(props, top)}>
      <Stack gap="calc(var(--mantine-spacing-xl) * 1.5)" maw="30rem">
        <Stack component="section" gap={8}>
          <Text component="h2" fz="md" fw={600} c="bright" lh={1.2}>
            {possessive} top find
          </Text>
          <Card withBorder radius="lg" p="sm">
            <LinkRow large {...top} />
          </Card>
        </Stack>
        {rest.length > 0 && (
          <Stack component="section" gap={8} className={classes.more}>
            <Text component="h2" fz="md" fw={600} c="bright" lh={1.2}>
              {rest.length === 1
                ? `Another link ${finder} found first`
                : `More links ${finder} found first`}
            </Text>
            <Card withBorder radius="lg" p="sm">
              <Stack
                component="ul"
                gap="md"
                p={0}
                m={0}
                style={{ listStyle: 'none' }}
              >
                {rest.map((link, index) => (
                  <li
                    key={link.url}
                    className={classes.link}
                    style={{ '--index': index } as CSSProperties}
                  >
                    <LinkRow {...link} />
                  </li>
                ))}
              </Stack>
            </Card>
          </Stack>
        )}
      </Stack>
    </SlideFrame>
  );
}
