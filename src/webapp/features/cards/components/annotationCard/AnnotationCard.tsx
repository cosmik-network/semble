'use client';

import type { AnnotationCard as AnnotationCardType, User } from '@/api-client';
import type { AnnotationDisplay } from '../../lib/annotation';
import { Anchor, Blockquote, Card, Group, Stack, Text } from '@mantine/core';
import { BsHighlighter } from 'react-icons/bs';
import { MdOutlineStickyNote2 } from 'react-icons/md';
import Link from 'next/link';
import { getAnnotationHref, getSembleHref } from '@/lib/utils/link';
import { useSettings } from '@/providers/settings';
import CardAuthorRow from '../cardAuthorRow/CardAuthorRow';
import AnnotationCardActions from '../annotationCardActions/AnnotationCardActions';
import { CardSaveAnalyticsContext } from '@/features/analytics/types';
import styles from './AnnotationCard.module.css';

interface Props {
  /** A full annotation card, or a passage-level view (no note/author) */
  annotation: AnnotationCardType | AnnotationDisplay;
  cardAuthor?: User;
  showAuthor?: boolean;
  /** Shows the collect and connect affordances (profile/collection views) */
  showActions?: boolean;
  viaCardId?: string;
  analyticsContext?: CardSaveAnalyticsContext;
  /** Stacks the save and connect modals above a Drawer the card sits in */
  modalZIndex?: number;
  /**
   * Wraps the card in an overlay link to the annotation's own page
   * (list views where the whole card is clickable)
   */
  linkToAnnotation?: boolean;
}

export default function AnnotationCard(props: Props) {
  const { settings } = useSettings();

  const quote = props.annotation.selectors.find(
    (selector) => selector.type === 'TextQuoteSelector',
  );
  const hostname = (() => {
    try {
      return new URL(props.annotation.url).hostname;
    } catch {
      return props.annotation.url;
    }
  })();

  return (
    <Card
      component="article"
      radius={settings.cardView === 'list' ? 0 : 'lg'}
      p={settings.cardView === 'list' ? 'xs' : 'sm'}
      flex={1}
      h={'100%'}
      withBorder={settings.cardView !== 'list'}
      className={styles.root}
    >
      {props.linkToAnnotation && (
        <Link
          href={getAnnotationHref(props.annotation.cid, {
            viaCardId: props.annotation.id,
          })}
          className={styles.link}
          aria-label={quote?.exact ?? props.annotation.url}
        />
      )}
      <Stack justify="space-between" flex={1} gap="sm" h={'100%'}>
        <Stack gap="xs">
          <Blockquote
            color="blue"
            iconSize={22}
            icon={<BsHighlighter />}
            styles={{ root: { marginTop: 0, marginBottom: 0 } }}
          >
            <Text size="sm" fs="italic" lineClamp={5}>
              {quote?.exact ?? props.annotation.url}
            </Text>
          </Blockquote>

          <Anchor
            component={Link}
            href={getSembleHref(props.annotation.url, {
              viaCardId: props.annotation.id,
            })}
            size="xs"
            c="dimmed"
            truncate
          >
            {hostname}
          </Anchor>
        </Stack>

        <Stack gap="xs">
          {'note' in props.annotation && props.annotation.note && (
            <Group gap={6} c="dimmed" wrap="nowrap">
              <MdOutlineStickyNote2 size={14} style={{ flexShrink: 0 }} />
              <Text size="xs" lineClamp={2}>
                {props.annotation.note}
              </Text>
            </Group>
          )}

          {/* Passage views: notes the passage's savers added (a capped,
              notes-first preview — libraryCount carries the true total) */}
          {'annotationCards' in props.annotation &&
            props.annotation.annotationCards
              .filter((entry) => entry.note)
              .slice(0, 2)
              .map((entry) => (
                <Group
                  key={entry.cardId}
                  gap={6}
                  c="dimmed"
                  wrap="nowrap"
                  align="flex-start"
                >
                  <MdOutlineStickyNote2
                    size={14}
                    style={{ flexShrink: 0, marginTop: 2 }}
                  />
                  <Text size="xs" fs="italic" lineClamp={2}>
                    {entry.note}
                  </Text>
                </Group>
              ))}

          {props.showAuthor && props.cardAuthor && (
            <CardAuthorRow author={props.cardAuthor} />
          )}

          {props.showActions && (
            <AnnotationCardActions
              annotation={props.annotation}
              viaCardId={props.viaCardId}
              analyticsContext={props.analyticsContext}
              modalZIndex={props.modalZIndex}
            />
          )}
        </Stack>
      </Stack>
    </Card>
  );
}
