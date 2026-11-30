'use client';

import type { AnnotationCard } from '@semble/types';
import type { AnnotationDisplay } from '../../lib/annotation';
import { Button, Group, Tooltip } from '@mantine/core';
import { FiPlus } from 'react-icons/fi';
import { IoMdCheckmark } from 'react-icons/io';
import { TbPlugConnected } from 'react-icons/tb';
import { useState } from 'react';
import SaveAnnotationModal from '../saveAnnotationModal/SaveAnnotationModal';
import AddConnectionModal from '@/features/connections/components/addConnectionModal/AddConnectionModal';
import { useAuth } from '@/hooks/useAuth';
import { getLoginPathWithRedirect } from '@/lib/auth/redirect';
import { useRouter } from 'next/navigation';
import {
  CardSaveAnalyticsContext,
  ConnectionCreateSource,
} from '@/features/analytics/types';
import { useAnnotationStatus } from '@/features/cards/lib/queries/useUrlStatus';
import { annotationQuote } from '@/features/cards/lib/annotation';

interface Props {
  /** A full annotation card, or a passage-level view (no note/author) */
  annotation: AnnotationCard | AnnotationDisplay;
  viaCardId?: string;
  analyticsContext?: CardSaveAnalyticsContext;
  /** Stacks the save and connect modals above a Drawer the card sits in */
  modalZIndex?: number;
}

/**
 * The collect and connect affordances for an annotation card, mirroring
 * UrlCardActions. Library state comes from the annotation status query
 * (url + exact text), so it reflects the viewer's own card for this passage
 * even when the card being displayed is someone else's.
 */
export default function AnnotationCardActions(props: Props) {
  const { isAuthenticated } = useAuth();
  const router = useRouter();

  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showAddConnectionModal, setShowAddConnectionModal] = useState(false);

  const cardStatus = useAnnotationStatus({
    url: props.annotation.url,
    exact: annotationQuote(props.annotation),
    enabled: isAuthenticated,
  });

  const inLibrary = !!cardStatus.data?.card;
  // The viewer curated a connection with this passage — green, like the URL
  // card's connect state
  const isConnected = cardStatus.data?.isConnected ?? false;
  const connectionCount = props.annotation.connectionCount ?? 0;

  return (
    <Group justify="space-between">
      <Group gap={'xs'}>
        <Tooltip label="Save or update" withArrow>
          <Button
            variant="light"
            color={'gray'}
            size="xs"
            radius={'xl'}
            data-analytics-target="save"
            leftSection={
              props.annotation.libraryCount > 0 ? (
                inLibrary ? (
                  <IoMdCheckmark size={18} />
                ) : (
                  <FiPlus size={18} />
                )
              ) : undefined
            }
            onClick={(e) => {
              e.stopPropagation();
              if (!isAuthenticated) {
                router.push(getLoginPathWithRedirect());
                return;
              }
              setShowSaveModal(true);
            }}
          >
            {props.annotation.libraryCount ? (
              props.annotation.libraryCount
            ) : inLibrary ? (
              <IoMdCheckmark size={18} />
            ) : (
              <FiPlus size={18} />
            )}
          </Button>
        </Tooltip>
        <Tooltip label="Connect to another link" withArrow>
          <Button
            variant="light"
            color={isConnected ? 'green' : 'gray'}
            size="xs"
            radius={'xl'}
            data-analytics-target="connect"
            leftSection={
              connectionCount > 0 ? <TbPlugConnected size={15} /> : undefined
            }
            onClick={(e) => {
              e.stopPropagation();
              if (!isAuthenticated) {
                router.push(getLoginPathWithRedirect());
                return;
              }
              setShowAddConnectionModal(true);
            }}
          >
            {connectionCount ? connectionCount : <TbPlugConnected size={15} />}
          </Button>
        </Tooltip>
      </Group>

      {isAuthenticated && (
        <>
          <SaveAnnotationModal
            isOpen={showSaveModal}
            onClose={() => setShowSaveModal(false)}
            annotation={props.annotation}
            zIndex={props.modalZIndex}
          />

          <AddConnectionModal
            isOpen={showAddConnectionModal}
            onClose={() => setShowAddConnectionModal(false)}
            createSource={ConnectionCreateSource.CARD}
            sourceAnnotation={props.annotation}
            sourceInLibrary={inLibrary}
            analyticsContext={props.analyticsContext}
            zIndex={props.modalZIndex}
          />
        </>
      )}
    </Group>
  );
}
