import { Center, Loader } from '@mantine/core';
import RecapBackground from '@/features/recap/components/recapBackground/RecapBackground';

export default function Loading() {
  return (
    <Center h="100svh" pos="relative" style={{ isolation: 'isolate' }}>
      <RecapBackground />
      <Loader aria-label="Loading recap" />
    </Center>
  );
}
