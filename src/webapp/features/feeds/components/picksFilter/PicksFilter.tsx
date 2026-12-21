'use client';

import { Box, Button, Text } from '@mantine/core';
import RecapGlow from '@/features/recap/components/recapGlow/RecapGlow';
import classes from './PicksFilter.module.css';

interface Props {
  active: boolean;
  onChange: (active: boolean) => void;
}

/** The pill looks the same on or off; the switch inside it carries the state */
export default function PicksFilter(props: Props) {
  return (
    <Button
      variant="default"
      radius="xl"
      className={classes.pill}
      aria-pressed={props.active}
      leftSection={<span aria-hidden className={classes.track} />}
      onClick={() => props.onChange(!props.active)}
    >
      <RecapGlow variant="pill" tone="violet" />
      <Box component="span" pos="relative">
        Picks of{' '}
        <Text span inherit c="violet" fw={800}>
          2026
        </Text>
      </Box>
    </Button>
  );
}
