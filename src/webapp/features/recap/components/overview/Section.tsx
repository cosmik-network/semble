import type { ReactNode } from 'react';
import { Badge, Stack, Text, Title } from '@mantine/core';

interface Props {
  badge: string;
  title: string;
  description?: string;
  children: ReactNode;
}

export default function Section(props: Props) {
  return (
    <Stack component="section" gap="xl" align="center" w="100%">
      <Stack gap="xs" align="center" ta="center">
        <Badge variant="default">{props.badge}</Badge>
        <Title order={2} maw={420} style={{ textWrap: 'balance' }}>
          {props.title}
        </Title>
        {props.description && (
          <Text fw={500} fz="lg" c="dimmed" maw={340}>
            {props.description}
          </Text>
        )}
      </Stack>
      <Stack gap="xs" w="100%" maw={900}>
        {props.children}
      </Stack>
    </Stack>
  );
}
