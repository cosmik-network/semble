import { Card, Group, SimpleGrid, Stack, Text, Title } from '@mantine/core';

interface Stat {
  label: string;
  value: string | number;
}

export default function RecapStatTiles(props: { stats: Stat[] }) {
  return (
    <SimpleGrid
      cols={{ base: 2, xs: 3, sm: 4, lg: 5 }}
      spacing="sm"
      style={{ listStyle: 'none' }}
      component="ul"
    >
      {props.stats.map((stat) => (
        <Card
          key={stat.label}
          withBorder
          radius="lg"
          p="sm"
          component="li"
          h="100%"
        >
          <Stack gap="xxs" h="100%" justify="space-between">
            <Title order={3} fz="h1" c="bright" fw={700}>
              {stat.value}
            </Title>
            <Group gap={4} wrap="nowrap">
              <Text fz="sm" c="dimmed" lineClamp={2}>
                {stat.label}
              </Text>
            </Group>
          </Stack>
        </Card>
      ))}
    </SimpleGrid>
  );
}
