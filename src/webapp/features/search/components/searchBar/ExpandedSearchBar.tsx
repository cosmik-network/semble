'use client';

import {
  ActionIcon,
  Card,
  Group,
  SegmentedControl,
  Stack,
  TextInput,
} from '@mantine/core';
import { IoArrowForward, IoSearch } from 'react-icons/io5';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { track } from '@vercel/analytics';
import posthog from 'posthog-js';
import classes from './SearchBar.module.css';

type SearchType = 'cards' | 'collections' | 'profiles';

const SEARCH_TYPES: { value: SearchType; label: string }[] = [
  { value: 'cards', label: 'Cards' },
  { value: 'collections', label: 'Collections' },
  { value: 'profiles', label: 'Profiles' },
];

export default function ExpandedSearchBar() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState('');
  const [searchType, setSearchType] = useState<SearchType>('cards');

  const onSearch = () => {
    const params = new URLSearchParams({ query: search });
    startTransition(() => router.push(`/search/${searchType}?${params}`));
  };

  return (
    <Card className={classes.root} p="xs" radius="xl" w="100%" withBorder>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (search) onSearch();
        }}
      >
        <Stack gap="sm">
          <TextInput
            autoFocus
            aria-label="Search"
            variant="unstyled"
            enterKeyHint="search"
            leftSection={<IoSearch size={18} />}
            leftSectionPointerEvents="none"
            placeholder={`Search for ${searchType}`}
            size="md"
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
          />
          <Group gap="xs" justify="space-between" wrap="nowrap">
            <SegmentedControl
              aria-label="Search for"
              radius="xl"
              value={searchType}
              onChange={(value) => setSearchType(value as SearchType)}
              data={SEARCH_TYPES}
            />
            <ActionIcon
              type="submit"
              aria-label="Submit search"
              size={36}
              radius="xl"
              disabled={!search}
              loading={isPending}
              onClick={() => {
                track('Search: search button clicked');
                posthog.capture('Search: search button clicked');
              }}
            >
              <IoArrowForward size={18} />
            </ActionIcon>
          </Group>
        </Stack>
      </form>
    </Card>
  );
}
