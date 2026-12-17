'use client';

import { Group } from '@mantine/core';
import { FaSeedling } from 'react-icons/fa6';
import { LinkButton } from '@/components/link/MantineLink';
import { ActivitySource, UrlType, ActivityType } from '@semble/types';
import {
  FilterBar,
  FilterOption,
  FilterSelect,
  filterButtonProps,
} from '@/components/filterBar/FilterBar';
import PicksFilter from '@/features/feeds/components/picksFilter/PicksFilter';
import {
  isPicksOf2026Tag,
  PICKS_OF_2026_TAG,
} from '@/features/collections/lib/picksOf2026';
import UrlTypeSelect from '@/features/search/components/urlTypeSelect/UrlTypeSelect';
import { useSettings } from '@/providers/settings';
import { useFeatureFlags } from '@/lib/clientFeatureFlags';
import {
  activityTypeOptions,
  feedOptions,
  FeedView,
  MARGIN_UNAVAILABLE_REASON,
  sourceOptions,
} from '@/features/feeds/lib/feedOptions';
import {
  HomeFeedFilter,
  homeFeedStateFromSettings,
  trackHomeFeedAction,
  trackHomeFeedFilterChanged,
  trackHomeFeedFiltersCleared,
} from '@/features/feeds/lib/analytics';

export default function FeedControls() {
  const { settings, updateSetting, updateSettings } = useSettings();
  const { data: featureFlags } = useFeatureFlags();

  // Every view is offered, guest or not: the two answered off the session
  // render a login CTA in `MyFeedContainer` rather than an error, so picking
  // one shows a reader what they would get instead of hiding it from them.

  // Margin serves neither a following feed nor an activity-type filter, so
  // picking it resets both rather than leaving the feed on a combination it
  // cannot answer.
  const feedState = homeFeedStateFromSettings(settings);
  const trackFilter = (
    filter: HomeFeedFilter,
    from: string | null,
    to: string | null,
  ) => {
    if (from !== to) trackHomeFeedFilterChanged(feedState, filter, to);
  };

  const handleSourceClick = (source: ActivitySource | null) => {
    trackFilter('source', settings.feedSource, source);
    updateSettings(
      source === ActivitySource.MARGIN
        ? { feedSource: source, feedView: 'global', feedActivityType: null }
        : { feedSource: source },
    );
  };

  const handleFeedClick = (feed: FeedView) => {
    trackFilter('view', settings.feedView, feed);
    updateSetting('feedView', feed);
  };

  const handleTypeClick = (type?: UrlType) => {
    trackFilter('url_type', settings.feedUrlType, type ?? null);
    updateSetting('feedUrlType', type ?? null);
  };

  const handleActivityTypeClick = (activityType: ActivityType | null) => {
    trackFilter('activity_type', settings.feedActivityType, activityType);
    updateSetting('feedActivityType', activityType);
  };

  const handlePicksChange = (active: boolean) => {
    const tag = active ? PICKS_OF_2026_TAG : null;
    trackFilter('tag', settings.feedTag, tag);
    updateSetting('feedTag', tag);
  };

  const hasActiveFilters =
    settings.feedSource !== null ||
    settings.feedView !== 'global' ||
    settings.feedUrlType !== null ||
    settings.feedActivityType !== null ||
    settings.feedTag !== null;

  const handleClear = () => {
    trackHomeFeedFiltersCleared(feedState, 'menu');
    updateSettings({
      feedSource: null,
      feedView: 'global',
      feedUrlType: null,
      feedActivityType: null,
      feedTag: null,
    });
  };

  const isMarginSource = settings.feedSource === ActivitySource.MARGIN;

  return (
    <Group gap={'xs'} justify="space-between" wrap="nowrap">
      <FilterBar hasFilters={hasActiveFilters} onClearFilters={handleClear}>
        {featureFlags?.picksOf2026 && (
          <PicksFilter
            active={
              settings.feedTag !== null && isPicksOf2026Tag(settings.feedTag)
            }
            onChange={handlePicksChange}
          />
        )}
        <FilterSelect
          label="Feed"
          active={settings.feedView !== 'global'}
          value={settings.feedView}
          options={feedOptions}
          onChange={handleFeedClick}
        />
        <UrlTypeSelect
          value={settings.feedUrlType}
          onChange={(type) => handleTypeClick(type ?? undefined)}
          position="bottom-start"
          buttonProps={{
            ...filterButtonProps(settings.feedUrlType !== null),
            style: { flexShrink: 0 },
          }}
        />
        <FilterSelect
          label="Activity"
          active={settings.feedActivityType !== null}
          disabled={isMarginSource}
          disabledReason={MARGIN_UNAVAILABLE_REASON}
          value={settings.feedActivityType}
          options={ACTIVITY_OPTIONS}
          onChange={handleActivityTypeClick}
        />
        <FilterSelect
          label="Source"
          active={settings.feedSource !== null}
          value={settings.feedSource}
          options={SOURCE_OPTIONS}
          onChange={handleSourceClick}
        />
      </FilterBar>

      <Group gap={'xs'} wrap="nowrap">
        <LinkButton
          href={'/explore/open-collections'}
          color="green"
          variant="light"
          aria-label="Explore open collections"
          onClick={() => trackHomeFeedAction(feedState, 'open_explore')}
        >
          <FaSeedling />
        </LinkButton>
      </Group>
    </Group>
  );
}

const SOURCE_OPTIONS: FilterOption<ActivitySource | null>[] = sourceOptions.map(
  (option) => ({
    value: option.value,
    label: option.value === null ? 'All sources' : option.label,
    icon: option.icon ?? undefined,
  }),
);

const ACTIVITY_OPTIONS: FilterOption<ActivityType | null>[] = [
  { value: null, label: 'All activity' },
  ...activityTypeOptions,
];
