'use client';

import { ActionIcon, Button, Group, Menu, Tooltip } from '@mantine/core';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BsThreeDots, BsTrash2Fill } from 'react-icons/bs';
import { FaBluesky } from 'react-icons/fa6';
import { FiPlus } from 'react-icons/fi';
import { IoMdCheckmark } from 'react-icons/io';
import { MdOutlineStickyNote2 } from 'react-icons/md';
import { TbPlugConnected } from 'react-icons/tb';
import { useAuth } from '@/hooks/useAuth';
import { getLoginPathWithRedirect } from '@/lib/auth/redirect';
import {
  CardSaveAnalyticsContext,
  ConnectionCreateSource,
} from '@/features/analytics/types';
import AddConnectionModal from '@/features/connections/components/addConnectionModal/AddConnectionModal';
import { blueskyShareHref } from '@/features/reader/lib/blueskyShareHref';
import { useAnnotationStatus } from '../../lib/queries/useUrlStatus';
import { type AnnotationDisplay, annotationQuote } from '../../lib/annotation';
import SaveAnnotationModal from '../saveAnnotationModal/SaveAnnotationModal';
import RemoveCardFromLibraryModal from '../removeCardFromLibraryModal/RemoveCardFromLibraryModal';

interface Props {
  annotation: AnnotationDisplay;
  /** The card the viewer arrived through (page-level via param) */
  viaCardId?: string;
  analyticsContext?: CardSaveAnalyticsContext;
  modalZIndex?: number;
  menuWithinPortal?: boolean;
  // Only for a card with notes to show or hide
  notesShown?: boolean;
  onToggleNotes?: () => void;
}

const withCount = (label: string, count: number) =>
  count > 0 ? `${label} (${count})` : label;

export default function AnnotationCardActions(props: Props) {
  const { isAuthenticated } = useAuth();
  const router = useRouter();

  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [showRemoveModal, setShowRemoveModal] = useState(false);

  const quote = annotationQuote(props.annotation);
  // The viewer's own card for this passage, whoever's card is shown
  const status = useAnnotationStatus({
    url: props.annotation.url,
    exact: quote,
    enabled: isAuthenticated,
  });
  const myCard = status.data?.card;
  const inLibrary = !!myCard;
  const isMyCard = myCard?.id === props.annotation.id;

  const libraryCount = props.annotation.libraryCount;
  const connectionCount = props.annotation.connectionCount ?? 0;
  const saveIcon = inLibrary ? (
    <IoMdCheckmark size={18} />
  ) : (
    <FiPlus size={18} />
  );

  const toggleLabel = props.notesShown ? 'Hide notes' : 'View notes';

  const requireLogin = (open: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      router.push(getLoginPathWithRedirect());
      return;
    }
    open();
  };

  return (
    <Group justify="space-between">
      <Group gap="xs">
        <Tooltip label="Save or update" withArrow>
          <Button
            variant="light"
            color="gray"
            size="xs"
            radius="xl"
            data-analytics-target="save"
            aria-label={withCount('Save or update', libraryCount)}
            leftSection={libraryCount > 0 ? saveIcon : undefined}
            onClick={requireLogin(() => setShowSaveModal(true))}
          >
            {libraryCount || saveIcon}
          </Button>
        </Tooltip>

        <Tooltip label="Connect to another card" withArrow>
          <Button
            variant="light"
            color={status.data?.isConnected ? 'green' : 'gray'}
            size="xs"
            radius="xl"
            data-analytics-target="connect"
            aria-label={withCount('Connect to another card', connectionCount)}
            leftSection={
              connectionCount > 0 ? <TbPlugConnected size={15} /> : undefined
            }
            onClick={requireLogin(() => setShowConnectModal(true))}
          >
            {connectionCount || <TbPlugConnected size={15} />}
          </Button>
        </Tooltip>

        {props.onToggleNotes && (
          <Tooltip label={toggleLabel} withArrow>
            <ActionIcon
              variant="light"
              color="gray"
              radius="xl"
              aria-label={toggleLabel}
              aria-expanded={props.notesShown}
              onClick={(e) => {
                e.stopPropagation();
                props.onToggleNotes?.();
              }}
            >
              <MdOutlineStickyNote2 />
            </ActionIcon>
          </Tooltip>
        )}
      </Group>

      <Menu shadow="sm" withinPortal={props.menuWithinPortal}>
        <Menu.Target>
          <ActionIcon
            variant="light"
            color="gray"
            radius="xl"
            aria-label="More"
            onClick={(e) => e.stopPropagation()}
          >
            <BsThreeDots size={18} />
          </ActionIcon>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item
            component="a"
            href={blueskyShareHref(quote, props.annotation.cid)}
            target="_blank"
            rel="noopener noreferrer"
            leftSection={<FaBluesky />}
          >
            Share via Bluesky
          </Menu.Item>
          {isMyCard && (
            <>
              <Menu.Divider />
              <Menu.Item
                leftSection={<MdOutlineStickyNote2 />}
                onClick={() => setShowSaveModal(true)}
              >
                Edit note
              </Menu.Item>
              <Menu.Item
                leftSection={<FiPlus />}
                onClick={() => setShowSaveModal(true)}
              >
                Add to collections
              </Menu.Item>
              <Menu.Divider />
              <Menu.Item
                color="red"
                leftSection={<BsTrash2Fill />}
                onClick={() => setShowRemoveModal(true)}
              >
                Remove annotation
              </Menu.Item>
            </>
          )}
        </Menu.Dropdown>
      </Menu>

      {isAuthenticated && (
        <>
          <SaveAnnotationModal
            isOpen={showSaveModal}
            onClose={() => setShowSaveModal(false)}
            annotation={props.annotation}
            viaCardId={props.viaCardId}
            zIndex={props.modalZIndex}
          />

          <AddConnectionModal
            isOpen={showConnectModal}
            onClose={() => setShowConnectModal(false)}
            createSource={ConnectionCreateSource.CARD}
            sourceAnnotation={props.annotation}
            sourceInLibrary={inLibrary}
            analyticsContext={props.analyticsContext}
            zIndex={props.modalZIndex}
          />

          {myCard && (
            <RemoveCardFromLibraryModal
              isOpen={showRemoveModal}
              onClose={() => setShowRemoveModal(false)}
              cardId={myCard.id}
            />
          )}
        </>
      )}
    </Group>
  );
}
