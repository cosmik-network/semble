'use client';

import {
  Avatar,
  Button,
  CloseButton,
  Combobox,
  Group,
  ScrollArea,
  Skeleton,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  useCombobox,
} from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { useQuery } from '@tanstack/react-query';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { MdErrorOutline, MdOutlinePeopleAlt } from 'react-icons/md';
import { HiOutlineUserCircle } from 'react-icons/hi';
import { IoCheckmark, IoSearch } from 'react-icons/io5';
import {
  lookupBlueskyProfile,
  searchBlueskyUsers,
} from '@/features/platforms/bluesky/lib/dal';
import { filterButtonProps } from '@/components/filterBar/FilterBar';

export default function ProfileFilter(props: {
  value: string | null;
  onChange: (handle: string | null) => void;
  position?: 'bottom-start' | 'bottom-end';
}) {
  const [search, setSearch] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const [debounced] = useDebouncedValue(search, 200);
  const combobox = useCombobox({
    onDropdownClose: () => {
      combobox.resetSelectedOption();
      setSearch('');
    },
  });

  // The URL only holds the handle, so the avatar needs a lookup
  const { data: selected } = useQuery({
    queryKey: ['bluesky profile', props.value],
    queryFn: () => lookupBlueskyProfile(props.value!),
    enabled: !!props.value,
    staleTime: Infinity,
  });

  const typed = search.trim();
  const query = debounced.trim();
  const { data, isFetching, error } = useQuery({
    queryKey: ['bluesky user search', query],
    queryFn: () => searchBlueskyUsers(query),
    enabled: query.length > 0,
  });
  const actors = data ?? [];

  const isLoading =
    !!typed && (typed !== query || (isFetching && actors.length === 0));

  const { selectFirstOption } = combobox;
  useEffect(() => {
    if (data?.length) selectFirstOption();
  }, [data, selectFirstOption]);

  return (
    <Combobox
      store={combobox}
      width={300}
      position={props.position ?? 'bottom-end'}
      radius="lg"
      shadow="sm"
      onOptionSubmit={(val) => {
        props.onChange(val);
        combobox.closeDropdown();
      }}
    >
      <Combobox.Target withAriaAttributes={false}>
        <Button
          {...filterButtonProps(!!props.value)}
          leftSection={
            selected?.avatar ? (
              <Avatar
                size={20}
                src={selected.avatar.replace('avatar', 'avatar_thumbnail')}
                alt=""
              />
            ) : (
              <HiOutlineUserCircle size={18} />
            )
          }
          onClick={() => combobox.toggleDropdown()}
        >
          {props.value ?? 'Any profile'}
        </Button>
      </Combobox.Target>

      <Combobox.Dropdown p="xs">
        <Stack gap="xs">
          <Combobox.EventsTarget>
            <TextInput
              ref={inputRef}
              autoFocus
              variant="filled"
              aria-label="Search by name or handle"
              placeholder="alice.bsky.social"
              leftSection={<IoSearch size={16} />}
              rightSection={
                search ? (
                  <CloseButton
                    aria-label="Clear search"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setSearch('');
                      inputRef.current?.focus();
                    }}
                  />
                ) : null
              }
              value={search}
              onChange={(e) => setSearch(e.currentTarget.value)}
            />
          </Combobox.EventsTarget>

          {isLoading ? (
            <Stack gap={0} aria-busy="true" aria-label="Loading profiles">
              {Array.from({ length: 3 }).map((_, i) => (
                <Group key={i} gap="sm" wrap="nowrap" px={10} py={6}>
                  <Skeleton height={32} width={32} radius="md" />
                  <Stack gap={6} flex={1}>
                    <Skeleton height={10} width="60%" />
                    <Skeleton height={8} width="40%" />
                  </Stack>
                </Group>
              ))}
            </Stack>
          ) : (
            <Combobox.Options>
              <ScrollArea.Autosize type="scroll" mah={280}>
                {!typed &&
                  (props.value ? (
                    <Group gap="sm" wrap="nowrap" px={10} py={6}>
                      <Avatar
                        size={32}
                        src={selected?.avatar?.replace(
                          'avatar',
                          'avatar_thumbnail',
                        )}
                        alt=""
                      />
                      <Stack gap={0} miw={0} flex={1}>
                        <Text fz="sm" fw={600} lineClamp={1}>
                          {selected?.displayName || props.value}
                        </Text>
                        <Text fz="xs" fw={500} c="dimmed" lineClamp={1}>
                          @{props.value}
                        </Text>
                      </Stack>
                      <Button
                        size="xs"
                        variant="light"
                        color="red"
                        aria-label={`Remove @${props.value} filter`}
                        onClick={() => {
                          props.onChange(null);
                          combobox.closeDropdown();
                        }}
                      >
                        Remove
                      </Button>
                    </Group>
                  ) : (
                    <FilterHint
                      icon={<MdOutlinePeopleAlt size={20} />}
                      title="Filter by profile"
                      description="Search by name or handle to show results from one profile."
                    />
                  ))}
                {typed && error && (
                  <FilterHint
                    icon={<MdErrorOutline size={20} />}
                    title="Unable to search profiles"
                    description="Check your connection and try again."
                  />
                )}
                {typed && !isFetching && !error && actors.length === 0 && (
                  <FilterHint
                    icon={<IoSearch size={20} />}
                    title={`No profiles match “${query}”`}
                    description="Check the spelling or try their full handle."
                  />
                )}
                {typed &&
                  actors.map((user) => (
                    <Combobox.Option
                      key={user.did}
                      value={user.handle}
                      active={user.handle === props.value}
                    >
                      <Group gap="sm" wrap="nowrap">
                        <Avatar
                          size={32}
                          src={user.avatar?.replace(
                            'avatar',
                            'avatar_thumbnail',
                          )}
                          alt=""
                        />
                        <Stack gap={0} miw={0} flex={1}>
                          <Text fz="sm" fw={600} lineClamp={1}>
                            {user.displayName || user.handle}
                          </Text>
                          <Text fz="xs" fw={500} c="dimmed" lineClamp={1}>
                            @{user.handle}
                          </Text>
                        </Stack>
                        {user.handle === props.value && (
                          <IoCheckmark size={16} />
                        )}
                      </Group>
                    </Combobox.Option>
                  ))}
              </ScrollArea.Autosize>
            </Combobox.Options>
          )}
        </Stack>
      </Combobox.Dropdown>
    </Combobox>
  );
}

function FilterHint(props: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Stack align="center" gap={6} px="md" py="md">
      <ThemeIcon variant="light" color="gray" size={40} radius="xl">
        {props.icon}
      </ThemeIcon>
      <Stack gap={2} align="center">
        <Text fz="sm" fw={600} ta="center" maw={240} lineClamp={2}>
          {props.title}
        </Text>
        <Text fz="xs" fw={500} c="dimmed" ta="center" maw={220}>
          {props.description}
        </Text>
      </Stack>
    </Stack>
  );
}
