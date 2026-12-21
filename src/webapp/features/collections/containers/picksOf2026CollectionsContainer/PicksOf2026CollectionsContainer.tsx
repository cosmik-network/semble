import { Suspense } from 'react';
import { Box, Container, Stack, Text, Title } from '@mantine/core';
import RecapGlow from '@/features/recap/components/recapGlow/RecapGlow';
import CollectionsContainerContentSkeleton from '../collectionsContainerContent/Skeleton.collectionsContainerContent';
import PicksOf2026CollectionsContainerContent from '../picksOf2026CollectionsContainerContent/PicksOf2026CollectionsContainerContent';
import PicksOf2026CreateButton from '../../components/picksOf2026CreateButton/PicksOf2026CreateButton';
import { PICKS_OF_2026_TAG } from '../../lib/picksOf2026';
import classes from './PicksOf2026CollectionsContainer.module.css';

export default function PicksOf2026CollectionsContainer() {
  return (
    <Box pos="relative">
      <div aria-hidden className={classes.background} />
      <RecapGlow variant="page" tone="violet" />

      <Container p="xs" size="xl" pos="relative">
        <Stack
          component="header"
          align="flex-start"
          gap="lg"
          pt={{ base: 40, sm: 80 }}
          pb={{ base: 32, sm: 56 }}
        >
          <Stack gap="xxs">
            <Title order={1}>
              Picks of{' '}
              {/* Darker than violet in light mode, to hold 3:1 on the wash */}
              <Text
                span
                inherit
                c="light-dark(var(--mantine-color-violet-8), var(--mantine-color-violet-4))"
                fw={800}
              >
                2026
              </Text>
            </Title>
            <Text fw={500} fz="lg" maw={480} style={{ textWrap: 'pretty' }}>
              Make a collection with{' '}
              <Text span inherit fw={700}>
                #{PICKS_OF_2026_TAG}
              </Text>{' '}
              in its description, and add the links that stuck with you this
              year. It will show up here with everyone else’s.
            </Text>
          </Stack>
          <PicksOf2026CreateButton label="Make yours" />
        </Stack>

        <Suspense fallback={<CollectionsContainerContentSkeleton />}>
          <PicksOf2026CollectionsContainerContent />
        </Suspense>
      </Container>
    </Box>
  );
}
