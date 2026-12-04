'use client';

import { ActionIcon, Card, CloseButton, Group, TextInput } from '@mantine/core';
import { IoArrowForward, IoSearch } from 'react-icons/io5';
import classes from './SearchBar.module.css';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { track } from '@vercel/analytics';
import posthog from 'posthog-js';

interface Props {
  query?: string;
}

export default function SearchBar(props: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [search, setSearch] = useState(props.query ?? '');
  const inputRef = useRef<HTMLInputElement>(null);

  const searchType = pathname.includes('/collections')
    ? 'collections'
    : pathname.includes('/profiles')
      ? 'profiles'
      : pathname.includes('/cards')
        ? 'cards'
        : null;

  const getPlaceholderText = () => {
    const handle = searchParams.get('handle');

    return !searchType
      ? 'Find cards, collections, and more'
      : handle && ['cards', 'collections'].includes(searchType)
        ? `Search for @${handle}'s ${searchType}`
        : `Search for ${searchType.toLowerCase()}`;
  };

  const onSearch = () => {
    const params = new URLSearchParams(searchParams.toString());

    if (search) {
      params.set('query', search);
    } else {
      params.delete('query');
    }

    startTransition(() => router.push(`?${params.toString()}`));
  };

  return (
    <Card className={classes.root} p={6} radius="xl" w="100%" withBorder>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (search) onSearch();
        }}
      >
        <Group gap="xs" justify="space-between" wrap="nowrap" w="100%">
          <TextInput
            ref={inputRef}
            aria-label="Search"
            variant="unstyled"
            enterKeyHint="search"
            leftSection={<IoSearch size={16} />}
            leftSectionPointerEvents="none"
            placeholder={getPlaceholderText()}
            flex={1}
            size="sm"
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            rightSection={
              <CloseButton
                radius="xl"
                aria-label="Clear search"
                style={{ display: search ? undefined : 'none' }}
                onMouseDown={(e) => {
                  e.preventDefault(); // don't blur
                }}
                onClick={() => {
                  setSearch('');
                  inputRef.current?.focus(); // refocus
                }}
              />
            }
          />
          <ActionIcon
            type="submit"
            aria-label="Submit search"
            size={32}
            radius="xl"
            disabled={!search}
            loading={isPending}
            onClick={() => {
              track('Search: search button clicked');
              posthog.capture('Search: search button clicked');
            }}
          >
            <IoArrowForward size={16} />
          </ActionIcon>
        </Group>
      </form>
    </Card>
  );
}
