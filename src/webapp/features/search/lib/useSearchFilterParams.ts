'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { CollectionAccessType, UrlType } from '@semble/types';

export type CardTypeFilter = 'URL' | 'ANNOTATION';
export type SearchTab = 'cards' | 'collections' | 'profiles';

const FILTER_KEYS = ['handle', 'urlType', 'cardType', 'accessType'] as const;
type FilterKey = (typeof FILTER_KEYS)[number];

// Tabs carry the query string across, so only count the filters the active tab shows
const TAB_FILTER_KEYS: Record<SearchTab, readonly FilterKey[]> = {
  cards: ['handle', 'urlType', 'cardType'],
  collections: ['handle', 'accessType'],
  profiles: [],
};

export default function useSearchFilterParams() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const tab: SearchTab = pathname.includes('/collections')
    ? 'collections'
    : pathname.includes('/profiles')
      ? 'profiles'
      : 'cards';

  const replace = (params: URLSearchParams) => {
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const setFilter = (key: FilterKey, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    replace(params);
  };

  const clearFilters = () => {
    const params = new URLSearchParams(searchParams.toString());
    FILTER_KEYS.forEach((key) => params.delete(key));
    replace(params);
  };

  return {
    tab,
    handle: searchParams.get('handle'),
    urlType: searchParams.get('urlType') as UrlType | null,
    cardType: searchParams.get('cardType') as CardTypeFilter | null,
    accessType: searchParams.get('accessType') as CollectionAccessType | null,
    hasFilters: TAB_FILTER_KEYS[tab].some((key) => searchParams.has(key)),
    setFilter,
    clearFilters,
  };
}
