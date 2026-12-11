import { Stack, Text } from '@mantine/core';
import { getSembleHref } from '@/lib/utils/link';
import { LinkAnchor, LinkText } from '@/components/link/MantineLink';

interface Row {
  url: string;
  count: string | number;
  countLabel: string;
}

/** Bare list of links (matched by URL) with their interaction counts. */
export default function RecapLinkList(props: { rows: Row[] }) {
  if (props.rows.length === 0) {
    return <Text c="dimmed">Nothing here yet.</Text>;
  }

  return (
    <Stack gap="xs" component="ul" style={{ listStyle: 'none' }}>
      {props.rows.map((row) => (
        <li key={row.url}>
          <Text fz="sm" lineClamp={1}>
            <LinkAnchor href={getSembleHref(row.url)} lineClamp={1}>
              {row.url}
            </LinkAnchor>{' '}
            <Text c="dimmed" span>
              — {row.count} {row.countLabel}
            </Text>
          </Text>
        </li>
      ))}
    </Stack>
  );
}
