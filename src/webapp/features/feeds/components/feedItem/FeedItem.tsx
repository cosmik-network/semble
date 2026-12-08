'use client';

import type { FeedItem as FeedItemType } from '@/api-client';
import { ActivityType } from '@/api-client';
import { Stack } from '@mantine/core';
import UrlCard from '@/features/cards/components/urlCard/UrlCard';
import AnnotationCard from '@/features/cards/components/annotationCard/AnnotationCard';
import FeedActivityStatus from '../feedActivityStatus/FeedActivityStatus';
import ConnectionFeedItem from '../connectionFeedItem/ConnectionFeedItem';
import AnnotationBundle from '../annotationBundle/AnnotationBundle';
import { getSembleHref } from '@/lib/utils/link';
import { CardSaveAnalyticsContext } from '@/features/analytics/types';

interface Props {
  item: FeedItemType;
  analyticsContext?: CardSaveAnalyticsContext;
}

export default function FeedItem(props: Props) {
  if (props.item.activityType === ActivityType.CONNECTION_CREATED) {
    return <ConnectionFeedItem item={props.item} />;
  }

  if (props.item.activityType === ActivityType.USER_ANNOTATED_URL) {
    const [first] = props.item.annotations;
    // A single annotation keeps its source in its card, as anywhere else
    const isBundle = props.item.annotations.length > 1;
    return (
      <Stack gap={'xs'} align="stretch" h={'100%'}>
        <FeedActivityStatus
          user={props.item.user}
          activityType={ActivityType.USER_ANNOTATED_URL}
          createdAt={props.item.createdAt}
          annotatedSource={
            isBundle && first
              ? {
                  url: first.url,
                  href: getSembleHref(first.url, { viaCardId: first.id }),
                  count: props.item.annotations.length,
                }
              : undefined
          }
          note={isBundle ? undefined : first?.note}
        />
        <AnnotationBundle
          annotations={props.item.annotations}
          analyticsContext={props.analyticsContext}
        />
      </Stack>
    );
  }

  return (
    <Stack gap={'xs'} align="stretch" h={'100%'}>
      <FeedActivityStatus
        user={props.item.user}
        activityType={ActivityType.CARD_COLLECTED}
        collections={props.item.collections}
        createdAt={props.item.createdAt}
        note={
          props.item.card.type === 'ANNOTATION'
            ? props.item.card.note
            : props.item.card.note?.text
        }
      />
      {props.item.card.type === 'ANNOTATION' ? (
        <AnnotationCard
          annotation={props.item.card}
          showActions
          linkToAnnotation
          analyticsContext={props.analyticsContext}
        />
      ) : (
        <UrlCard
          id={props.item.card.id}
          url={props.item.card.url}
          uri={props.item.card.uri}
          note={props.item.card.note}
          cardAuthor={props.item.card.author}
          cardContent={props.item.card.cardContent}
          urlLibraryCount={props.item.card.urlLibraryCount}
          urlIsInLibrary={props.item.card.urlInLibrary}
          urlConnectionCount={props.item.card.urlConnectionCount ?? 0}
          urlIsConnected={props.item.card.urlIsConnected}
          authorHandle={props.item.user.handle}
          viaCardId={props.item.card.id}
          analyticsContext={props.analyticsContext}
        />
      )}
    </Stack>
  );
}
