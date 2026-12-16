import { Avatar, Group, Stack, Text } from '@mantine/core';
import type { UrlMetadata } from '@semble/types';
import { BiWorld } from 'react-icons/bi';
import { LinkAnchor } from '@/components/link/MantineLink';
import { getDisplayUrl, getDomain, getSembleHref } from '@/lib/utils/link';
import { countPeople } from '../../../lib/storyCopy';

interface Props {
  url: string;
  count: number;
  /** Missing until it loads, or when the site has none. */
  metadata?: UrlMetadata;
  /** Gives the top link a bigger picture and title. */
  large?: boolean;
}

export default function LinkRow(props: Props) {
  const title = props.metadata?.title || getDisplayUrl(props.url);

  return (
    <Group gap="sm" wrap="nowrap">
      <Avatar
        src={props.metadata?.imageUrl}
        alt=""
        size={props.large ? 88 : 40}
        radius="md"
        bd="1px solid var(--mantine-color-default-border)"
      >
        <BiWorld size={props.large ? 32 : 20} />
      </Avatar>
      <Stack gap={props.large ? 4 : 0} miw={0}>
        <LinkAnchor
          href={getSembleHref(props.url)}
          title={title}
          c="bright"
          fz={props.large ? 'lg' : 'md'}
          fw={props.large ? 600 : 500}
          lh={props.large ? 1.3 : 1.4}
          underline="hover"
          lineClamp={props.large ? 2 : 1}
          style={{ overflowWrap: 'anywhere' }}
        >
          {title}
        </LinkAnchor>
        <Text fz="sm" c="dimmed" lh={1.4} truncate>
          {/* The headline already gives the large row's count */}
          {props.large
            ? getDomain(props.url)
            : `${countPeople(props.count)} found it later · ${getDomain(props.url)}`}
        </Text>
      </Stack>
    </Group>
  );
}
