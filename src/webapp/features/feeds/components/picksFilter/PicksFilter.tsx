'use client';

import { Box, Button, Text } from '@mantine/core';
import { IoClose } from 'react-icons/io5';
import RecapGlow from '@/features/recap/components/recapGlow/RecapGlow';
import classes from './PicksFilter.module.css';

interface Props {
  active: boolean;
  onChange: (active: boolean) => void;
}

export default function PicksFilter(props: Props) {
  return (
    <Button
      variant="default"
      radius="xl"
      className={classes.pill}
      aria-pressed={props.active}
      rightSection={props.active ? <IoClose size={16} /> : undefined}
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
