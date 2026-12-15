import { SimpleGrid, Text } from '@mantine/core';
import type { GetProfileResponse } from '@/api-client';
import ProfileCard from '@/features/profile/components/profileCard/ProfileCard';
import { formatCount } from '../lib/recapText';

interface Props {
  items: {
    profile: GetProfileResponse;
    count: number;
    countLabel: string;
  }[];
}

export default function RecapUserGrid(props: Props) {
  if (props.items.length === 0) {
    return <Text c="dimmed">Nothing here yet.</Text>;
  }

  return (
    <SimpleGrid
      cols={{ base: 1, xs: 2, lg: 3 }}
      spacing="sm"
      component="ul"
      p={0}
      m={0}
      style={{ listStyle: 'none' }}
    >
      {props.items.map((item) => (
        <li key={item.profile.id}>
          <ProfileCard profile={item.profile}>
            <Text fz="sm" fw={600} c="bright">
              {formatCount(item.count)} {item.countLabel}
            </Text>
          </ProfileCard>
        </li>
      ))}
    </SimpleGrid>
  );
}
