import { Card, SimpleGrid, Stack, Text } from '@mantine/core';

interface Stat {
  label: string;
  value: string | number;
}

interface Props {
  stats: Stat[];
  /** Replaces the card's border, e.g. with the recap sky's surface. */
  tileClassName?: string;
}

export default function RecapStatTiles(props: Props) {
  return (
    <SimpleGrid
      cols={{ base: 2, xs: 3, sm: 4, lg: 5 }}
      spacing="sm"
      style={{ listStyle: 'none' }}
      component="ul"
      p={0}
      m={0}
    >
      {props.stats.map((stat) => (
        <Card
          key={stat.label}
          withBorder={!props.tileClassName}
          className={props.tileClassName}
          radius="lg"
          p="sm"
          component="li"
          h="100%"
        >
          <Stack gap="xxs" h="100%" justify="space-between">
            <Text fz="h1" lh="h1" c="bright" fw={700}>
              {stat.value}
            </Text>
            <Text fz="sm" c="dimmed">
              {stat.label}
            </Text>
          </Stack>
        </Card>
      ))}
    </SimpleGrid>
  );
}
