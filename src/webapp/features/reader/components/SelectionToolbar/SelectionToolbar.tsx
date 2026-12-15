import { Button } from '@mantine/core';
import { LuHighlighter } from 'react-icons/lu';

// Concentric with the popover: its lg radius minus the 4px dropdown padding
export const BUTTON_RADIUS = 'calc(var(--mantine-radius-lg) - 4px)';

interface Props {
  onAnnotate: () => void;
}

export default function SelectionToolbar(props: Props) {
  return (
    <Button
      variant="subtle"
      color="gray"
      radius={BUTTON_RADIUS}
      leftSection={<LuHighlighter size={16} />}
      // Keeps the text selection alive while the button is pressed
      onMouseDown={(e) => e.preventDefault()}
      onClick={props.onAnnotate}
    >
      Annotate
    </Button>
  );
}
