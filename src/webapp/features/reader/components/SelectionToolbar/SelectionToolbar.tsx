import { Button, Divider, Group } from '@mantine/core';
import { LuHighlighter } from 'react-icons/lu';
import { FaBluesky } from 'react-icons/fa6';
import { getAppOrigin, getSembleHref } from '@/lib/utils/link';

// Bluesky caps a post at 300 characters
const MAX_POST_LENGTH = 300;
const BLUESKY_BLUE = '#0085ff';
// Concentric with the popover: its lg radius minus the 4px dropdown padding
export const BUTTON_RADIUS = 'calc(var(--mantine-radius-lg) - 4px)';

function blueskyShareHref(quote: string, url: string) {
  const link = `${getAppOrigin()}${getSembleHref(url)}`;
  // Code points, so emoji are never split; the 4 covers the quotes and gap
  const chars = Array.from(quote);
  const room = MAX_POST_LENGTH - Array.from(link).length - 4;

  let text = link;
  if (room > 1) {
    const clipped =
      chars.length > room ? `${chars.slice(0, room - 1).join('')}…` : quote;
    text = `“${clipped}”\n\n${link}`;
  }
  return `https://bsky.app/intent/compose?text=${encodeURIComponent(text)}`;
}

interface Props {
  quote: string;
  url: string;
  onAnnotate: () => void;
}

export default function SelectionToolbar(props: Props) {
  return (
    <Group
      gap={2}
      wrap="nowrap"
      role="toolbar"
      aria-label="Selection"
      // Keeps the text selection alive while a button is pressed
      onMouseDown={(e) => e.preventDefault()}
    >
      <Button
        variant="subtle"
        color="gray"
        radius={BUTTON_RADIUS}
        leftSection={<LuHighlighter size={16} />}
        onClick={props.onAnnotate}
      >
        Annotate
      </Button>
      <Divider orientation="vertical" my={8} mx={4} />
      <Button
        component="a"
        href={blueskyShareHref(props.quote, props.url)}
        target="_blank"
        rel="noopener noreferrer"
        variant="subtle"
        color={BLUESKY_BLUE}
        radius={BUTTON_RADIUS}
        rightSection={<FaBluesky size={15} />}
      >
        Share via
      </Button>
    </Group>
  );
}
