'use client';

import {
  Avatar,
  Card,
  Combobox,
  Group,
  Image,
  Input,
  Loader,
  ScrollArea,
  SegmentedControl,
  Skeleton,
  Stack,
  Text,
  TextInput,
  type TextInputProps,
  ThemeIcon,
  useCombobox,
  VisuallyHidden,
} from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { Fragment, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { searchUrls } from '../../lib/dal';
import { BiHighlight, BiPlus } from 'react-icons/bi';
import { getCollectionPageUrl, getDomain } from '@/lib/utils/link';
import { useMyCardsInfinite } from '@/features/cards/lib/queries/useMyCards';
import {
  CollectionAccessType,
  type UrlMetadata,
  type AnnotationCard,
  isUrlCard,
} from '@semble/types';
import SourceCardPreview from './SourceCardPreview';
import UrlOptionRow from '@/features/cards/components/urlOptionRow/UrlOptionRow';
import useSearchCollections from '@/features/collections/lib/queries/useSearchCollections';
import { getRecordKey } from '@/lib/utils/atproto';
import { annotationQuote } from '@/features/cards/lib/annotation';
import type { ConnectionLinkInputMethod } from '@/features/analytics/types';

type SearchFilter = 'cards' | 'collections';

/** Combobox option values for annotation picks — resolved back to the object on submit */
const ANNOTATION_OPTION_PREFIX = 'annotation:';

function isValidUrl(value: string): boolean {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

function useUrlSearch(debounced: string, allowAnnotations: boolean) {
  return useQuery({
    queryKey: ['url search', debounced, allowAnnotations],
    queryFn: () =>
      searchUrls({
        searchQuery: debounced,
        limit: 10,
        cardType: allowAnnotations ? 'ALL' : 'URL',
      }),
    enabled: debounced.trim().length > 0,
  });
}

interface Props {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  error?: React.ReactNode;
  /**
   * `method` is left out when the link is cleared. `inLibrary` is whether the
   * user already has the link, when the picked option says so.
   */
  onUrlSelect: (
    url: string,
    method?: ConnectionLinkInputMethod,
    inLibrary?: boolean,
  ) => void;
  /**
   * When provided (with allowAnnotations), annotation cards from search and
   * recent cards become selectable options and land here instead of
   * onUrlSelect.
   */
  onAnnotationSelect?: (
    annotation: AnnotationCard,
    method?: ConnectionLinkInputMethod,
    inLibrary?: boolean,
  ) => void;
  /** Include annotation cards in search results and recent cards */
  allowAnnotations?: boolean;
  onUrlClear?: () => void;
  onInputChange?: (rawValue: string) => void;
  /**
   * When provided, the input is rendered as a standard Mantine `TextInput`
   * (with a visible label) and these props are spread onto it. Use this to
   * customize variant, size, leftSection, etc. When omitted, the input keeps
   * the legacy card-wrapped unstyled layout used by the connection form.
   */
  inputProps?: Omit<
    TextInputProps,
    | 'id'
    | 'label'
    | 'placeholder'
    | 'value'
    | 'onChange'
    | 'onFocus'
    | 'onBlur'
    | 'error'
    | 'required'
  > & { [K in `data-${string}`]?: unknown };
}

export default function UrlSearchInput(props: Props) {
  const combobox = useCombobox({
    onDropdownClose: () => combobox.resetSelectedOption(),
  });

  const [inputValue, setInputValue] = useState(props.value);
  const [confirmedUrl, setConfirmedUrl] = useState<string | null>(
    isValidUrl(props.value) ? props.value : null,
  );
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [debounced] = useDebouncedValue(inputValue, 200);
  const [searchFilter, setSearchFilter] = useState<SearchFilter>('cards');

  const {
    data: searchResults,
    isFetching,
    error,
  } = useUrlSearch(
    searchFilter === 'cards' ? debounced : '',
    !!props.allowAnnotations,
  );
  const { data: recentCards, isLoading: isLoadingRecentCards } =
    useMyCardsInfinite({
      limit: 5,
      cardTypes: props.allowAnnotations ? ['URL', 'ANNOTATION'] : undefined,
    });

  const collectionSearch = useSearchCollections({
    searchText: searchFilter === 'collections' ? debounced : '',
    limit: 5,
    enabled: searchFilter === 'collections' && debounced.trim().length > 0,
  });

  // Recent cards: URL cards always; annotation cards when allowed
  const recentUrlCards = (recentCards?.pages[0]?.cards ?? []).filter(isUrlCard);
  const recentAnnotations = props.allowAnnotations
    ? (recentCards?.pages[0]?.cards ?? []).filter(
        (card): card is Extract<typeof card, { type: 'ANNOTATION' }> =>
          card.type === 'ANNOTATION',
      )
    : [];

  // URL search hits — annotation hits become options when allowed
  const urls =
    (searchResults?.results ?? []).filter(
      (result): result is Extract<typeof result, { cardType: 'URL' }> =>
        result.cardType === 'URL',
    ) ?? [];
  const annotationHits = props.allowAnnotations
    ? (searchResults?.results ?? []).filter(
        (
          result,
        ): result is Extract<typeof result, { cardType: 'ANNOTATION' }> =>
          result.cardType === 'ANNOTATION',
      )
    : [];

  // Resolvable annotation picks by combobox option value. Search hits are
  // AnnotationSearchResultViews, recent cards are AnnotationCards — both
  // carry everything a connection endpoint needs.
  const annotationsById = new Map<string, AnnotationCard>();
  for (const annotation of [...annotationHits, ...recentAnnotations]) {
    annotationsById.set(
      `${ANNOTATION_OPTION_PREFIX}${annotation.id}`,
      annotation as AnnotationCard,
    );
  }
  const collections =
    collectionSearch.data?.pages.flatMap((page) => page.collections ?? []) ??
    [];
  const isCollectionSearchFetching = collectionSearch.isFetching;
  const collectionSearchError = collectionSearch.error;

  // Sync when the external value changes (e.g. after swap)
  const [prevValue, setPrevValue] = useState(props.value);
  if (props.value !== prevValue) {
    setInputValue(props.value);
    setPrevValue(props.value);
    if (isValidUrl(props.value)) {
      setConfirmedUrl(props.value);
    } else {
      setConfirmedUrl(null);
    }
  }

  const handleClear = () => {
    setConfirmedUrl(null);
    setInputValue('');
    props.onUrlSelect('');
    props.onUrlClear?.();
  };

  const buildCollectionUrl = (collection: {
    uri?: string;
    author: { handle: string };
  }): string | null => {
    if (!collection.uri) return null;
    const rkey = getRecordKey(collection.uri);
    if (!rkey) return null;
    return getCollectionPageUrl({ handle: collection.author.handle, rkey });
  };

  if (confirmedUrl) {
    return (
      <Fragment>
        <SourceCardPreview sourceUrl={confirmedUrl} onRemove={handleClear} />
        <VisuallyHidden>
          <Input.Label htmlFor={props.id} required>
            {props.label}
          </Input.Label>
        </VisuallyHidden>
      </Fragment>
    );
  }

  const isSearchFetching =
    searchFilter === 'cards' ? isFetching : isCollectionSearchFetching;

  const cardOptions = urls.map((urlView) => (
    <Combobox.Option key={urlView.url} value={urlView.url} p={5}>
      <UrlOptionRow
        url={urlView.url}
        title={urlView.metadata.title}
        imageUrl={urlView.metadata.imageUrl}
      />
    </Combobox.Option>
  ));

  const canPickAnnotations =
    !!props.allowAnnotations && !!props.onAnnotationSelect;

  const annotationOptionRow = (annotation: AnnotationCard) => (
    <Group gap="xs" wrap="nowrap">
      <ThemeIcon radius={'xl'} variant="light" color="blue" size={'sm'}>
        <BiHighlight />
      </ThemeIcon>
      <Stack gap={0} style={{ flex: 1 }}>
        <Text size="sm" fs="italic" lineClamp={1} c={'bright'}>
          {annotationQuote(annotation) || annotation.note || 'Annotation'}
        </Text>
        <Text size="xs" c="dimmed" lineClamp={1}>
          {getDomain(annotation.url)}
        </Text>
      </Stack>
    </Group>
  );

  const annotationOption = (annotation: AnnotationCard) => (
    <Combobox.Option
      key={annotation.id}
      value={`${ANNOTATION_OPTION_PREFIX}${annotation.id}`}
      p={5}
    >
      {annotationOptionRow(annotation)}
    </Combobox.Option>
  );

  const collectionOptions = collections.map((collection) => {
    const collectionUrl = buildCollectionUrl(collection);

    if (!collectionUrl) return null;

    return (
      <Combobox.Option key={collection.id} value={collectionUrl} p={5}>
        <Group gap={'xs'} align="center" justify="space-between" wrap="nowrap">
          <Text
            fw={500}
            c={
              collection.accessType === CollectionAccessType.OPEN
                ? 'green'
                : 'bright'
            }
            lineClamp={2}
            size="sm"
          >
            {collection.name}
          </Text>

          <Avatar
            src={collection.author?.avatarUrl?.replace(
              'avatar',
              'avatar_thumbnail',
            )}
            alt={`${collection.author?.handle}'s avatar`}
            size={'sm'}
          />
        </Group>
      </Combobox.Option>
    );
  });

  const hasSearchResults =
    searchFilter === 'cards'
      ? cardOptions.length > 0 || annotationHits.length > 0
      : collectionOptions.filter(Boolean).length > 0;

  const currentError = searchFilter === 'cards' ? error : collectionSearchError;

  const isPlainLayout = !!props.inputProps;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.currentTarget.value;
    setInputValue(val);
    props.onInputChange?.(val);
    combobox.openDropdown();
  };

  const handleFocus = () => {
    setIsInputFocused(true);
    combobox.openDropdown();
  };

  const handleBlur = () => {
    setIsInputFocused(false);
  };

  const inputElement = isPlainLayout ? (
    <TextInput
      {...props.inputProps}
      id={props.id}
      label={props.label}
      placeholder={props.placeholder}
      value={inputValue}
      onChange={handleInputChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
      error={props.error}
      required
    />
  ) : (
    <Input
      id={props.id}
      component="input"
      type="text"
      py={2.5}
      placeholder={props.placeholder}
      value={inputValue}
      onChange={handleInputChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
      rightSection={null}
      variant="unstyled"
      size="md"
      required
      error={props.error}
    />
  );

  const comboboxBlock = (
    <Combobox
      shadow="sm"
      radius={'md'}
      store={combobox}
      position="bottom-start"
      onOptionSubmit={(url) => {
        // Mirrors which list the dropdown is showing: recent cards until a
        // search has run, then "Add this link" above the active filter's results
        const method: ConnectionLinkInputMethod =
          debounced.trim().length === 0
            ? 'recent_card'
            : url === inputValue
              ? 'pasted'
              : searchFilter === 'cards'
                ? 'search_card'
                : 'search_collection';

        // Annotation picks resolve back to the card and bypass the URL flow
        if (url.startsWith(ANNOTATION_OPTION_PREFIX)) {
          const annotation = annotationsById.get(url);
          if (annotation && props.onAnnotationSelect) {
            // Recent annotation cards are the user's own; search hits are not
            const fromRecent = recentAnnotations.some(
              (recent) => recent.id === annotation.id,
            );
            props.onAnnotationSelect(
              annotation,
              fromRecent ? 'recent_card' : 'search_card',
              fromRecent ? true : undefined,
            );
          }
          setInputValue('');
          setConfirmedUrl(null);
          combobox.closeDropdown();
          return;
        }

        // Recent cards come from the user's own library; card search results
        // carry their status; anything else is unknown
        const inLibrary =
          method === 'recent_card'
            ? true
            : method === 'search_card'
              ? urls.find((u) => u.url === url)?.urlInLibrary
              : undefined;
        props.onUrlSelect(url, method, inLibrary);
        setInputValue(url);
        if (isValidUrl(url)) {
          setConfirmedUrl(url);
        }
        combobox.closeDropdown();
      }}
    >
      <Combobox.Target>{inputElement}</Combobox.Target>

      <Combobox.Dropdown
        hidden={
          (inputValue.trim().length === 0 &&
            debounced.trim().length === 0 &&
            !(
              isInputFocused &&
              (isLoadingRecentCards ||
                recentUrlCards.length + recentAnnotations.length > 0)
            )) ||
          (inputValue.trim().length === 0 && debounced.trim().length > 0)
        }
      >
        <Combobox.Options>
          <ScrollArea.Autosize
            type="scroll"
            mah={{ base: 150, xs: 300 }}
            offsetScrollbars={'present'}
          >
            {debounced.trim().length === 0 ? (
              <Fragment>
                <Text size="sm" fw={500} c="dimmed" py="xs" px={5}>
                  Recent cards
                </Text>
                {isLoadingRecentCards ? (
                  <Stack gap={5} p={5}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Group key={i} gap="xs" align="center" wrap="nowrap">
                        <Skeleton height={35} width={35} radius="sm" />
                        <Stack gap={4} style={{ flex: 1 }}>
                          <Skeleton height={12} width="70%" radius="xl" />
                          <Skeleton height={10} width="40%" radius="xl" />
                        </Stack>
                      </Group>
                    ))}
                  </Stack>
                ) : (
                  <Fragment>
                    {recentUrlCards.map((card) => (
                      <Combobox.Option key={card.url} value={card.url} p={5}>
                        <UrlOptionRow
                          url={card.url}
                          title={card.cardContent.title}
                          imageUrl={card.cardContent.imageUrl}
                        />
                      </Combobox.Option>
                    ))}
                    {canPickAnnotations &&
                      recentAnnotations.map((annotation) =>
                        annotationOption(annotation as AnnotationCard),
                      )}
                  </Fragment>
                )}
              </Fragment>
            ) : (
              <Fragment>
                {currentError && (
                  <Combobox.Empty>Could not search</Combobox.Empty>
                )}
                {!currentError && inputValue.trim() && (
                  <Fragment>
                    <Combobox.Option value={inputValue}>
                      <Group gap="xs" wrap="nowrap" p={0}>
                        <ThemeIcon
                          radius={'xl'}
                          size={'sm'}
                          variant="light"
                          color="gray"
                        >
                          <BiPlus />
                        </ThemeIcon>
                        <Stack gap={0} style={{ flex: 1 }}>
                          <Text size="sm" fw={600} c={'bright'}>
                            Add this link
                          </Text>
                          <Text size="xs" c="dimmed" lineClamp={1}>
                            {inputValue}
                          </Text>
                        </Stack>
                      </Group>
                    </Combobox.Option>

                    {(hasSearchResults || true) && (
                      <Fragment>
                        <Text size="sm" fw={500} c="dimmed" py="xs" px={5}>
                          Search results
                        </Text>
                        <SegmentedControl
                          value={searchFilter}
                          onChange={(value) => {
                            setSearchFilter(value as SearchFilter);
                            combobox.resetSelectedOption();
                          }}
                          data={[
                            { label: 'Cards', value: 'cards' },
                            {
                              label: 'Collections',
                              value: 'collections',
                            },
                          ]}
                          size="xs"
                          mb="xs"
                        />
                      </Fragment>
                    )}
                  </Fragment>
                )}
                {searchFilter === 'cards' && (
                  <Fragment>
                    {isFetching ? (
                      <Stack gap={5} p={5}>
                        {Array.from({ length: 3 }).map((_, i) => (
                          <Group key={i} gap="xs" align="center" wrap="nowrap">
                            <Skeleton height={35} width={35} radius="sm" />
                            <Stack gap={4} style={{ flex: 1 }}>
                              <Skeleton height={12} width="70%" radius="xl" />
                              <Skeleton height={10} width="40%" radius="xl" />
                            </Stack>
                          </Group>
                        ))}
                      </Stack>
                    ) : cardOptions.length > 0 || annotationHits.length > 0 ? (
                      <Fragment>
                        {cardOptions}
                        {canPickAnnotations &&
                          annotationHits.map((annotation) =>
                            annotationOption(annotation as AnnotationCard),
                          )}
                      </Fragment>
                    ) : (
                      debounced.trim().length > 0 && (
                        <Combobox.Empty>No cards found</Combobox.Empty>
                      )
                    )}
                  </Fragment>
                )}
                {searchFilter === 'collections' && (
                  <Fragment>
                    {isCollectionSearchFetching ? (
                      <Stack gap={5} p={5}>
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Group
                            key={i}
                            gap="xs"
                            align="center"
                            justify="space-between"
                            wrap="nowrap"
                          >
                            <Skeleton height={20} width="70%" radius="xl" />
                            <Skeleton height={26} width={26} radius="md" />
                          </Group>
                        ))}
                      </Stack>
                    ) : collectionOptions.filter(Boolean).length > 0 ? (
                      <Fragment>{collectionOptions}</Fragment>
                    ) : (
                      debounced.trim().length > 0 && (
                        <Combobox.Empty>No collections found</Combobox.Empty>
                      )
                    )}
                  </Fragment>
                )}
              </Fragment>
            )}
          </ScrollArea.Autosize>
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  );

  if (isPlainLayout) {
    return comboboxBlock;
  }

  return (
    <Card padding="xs" radius="lg" withBorder>
      <Stack gap={0}>
        {comboboxBlock}
        <VisuallyHidden>
          <Input.Label htmlFor={props.id} required>
            {props.label}
          </Input.Label>
        </VisuallyHidden>
      </Stack>
    </Card>
  );
}
