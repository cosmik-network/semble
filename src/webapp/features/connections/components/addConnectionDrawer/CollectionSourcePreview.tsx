import {
  Anchor,
  Card,
  CloseButton,
  Group,
  Stack,
  Text,
  ThemeIcon,
  Tooltip,
} from '@mantine/core';
import type { Collection } from '@semble/types';
import { BiCollection } from 'react-icons/bi';
import { ROW_HEIGHT } from './SourceCardPreview';

interface Props {
  url: string;
  collection: Pick<Collection, 'name' | 'author' | 'cardCount'>;
  onRemove?: () => void;
}

/** A collection filling a link slot: its search row, at the size of the slot */
export default function CollectionSourcePreview(props: Props) {
  const count = props.collection.cardCount;

  return (
    <Card withBorder component="article" p={'xs'} radius={'lg'}>
      <Group gap="xs" wrap="nowrap" mih={ROW_HEIGHT}>
        <ThemeIcon variant="light" color="gray" size={45} radius="md">
          <BiCollection size={22} />
        </ThemeIcon>
        <Stack gap={0} style={{ flex: 1, minWidth: 0 }}>
          <Text fw={500} lineClamp={1} c={'bright'}>
            {props.collection.name}
          </Text>
          <Tooltip label={props.url}>
            <Anchor
              href={props.url}
              target="_blank"
              c={'gray'}
              fz={'sm'}
              lineClamp={1}
              w="fit-content"
              onClick={(e) => e.stopPropagation()}
            >
              Collection by @{props.collection.author.handle} · {count}{' '}
              {count === 1 ? 'card' : 'cards'}
            </Anchor>
          </Tooltip>
        </Stack>
        {props.onRemove && (
          <CloseButton
            radius="xl"
            size="md"
            onClick={props.onRemove}
            aria-label="Remove collection"
          />
        )}
      </Group>
    </Card>
  );
}
