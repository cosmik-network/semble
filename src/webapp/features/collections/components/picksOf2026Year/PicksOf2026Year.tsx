import { Text } from '@mantine/core';

/** Not plain violet, which falls under 4.5:1 on the tinted banner and pills */
export default function PicksOf2026Year() {
  return (
    <Text
      span
      inherit
      c="light-dark(var(--mantine-color-violet-8), var(--mantine-color-violet-3))"
      fw={800}
    >
      2026
    </Text>
  );
}
