import SearchTabs from '@/features/search/components/searchTabs/SearchTabs';
import SearchFilterBar from '@/features/search/components/searchFilterBar/SearchFilterBar';
import { Box, Container, Stack } from '@mantine/core';
import type { Metadata } from 'next';
import { Fragment } from 'react';

export const metadata: Metadata = {
  title: 'Search',
  description: 'Search for cards, collections, and more',
};

interface Props {
  children: React.ReactNode;
}

export default function Layout(props: Props) {
  return (
    <Fragment>
      <Box
        style={{
          position: 'sticky',
          top: 55,
          zIndex: 1,
        }}
        pt={'xs'}
        bg={'var(--mantine-color-body)'}
      >
        <Container px={'xs'} pt={0} size={'sm'}>
          <SearchTabs />
        </Container>
      </Box>
      <Container p={'xs'} pt={0} size={'sm'}>
        <Stack py={'xs'} gap={'lg'}>
          <SearchFilterBar />
          {props.children}
        </Stack>
      </Container>
    </Fragment>
  );
}
