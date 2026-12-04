'use client';

import { Button, Group } from '@mantine/core';
import { Fragment, useState } from 'react';
import { FiPlus } from 'react-icons/fi';
import { IoMdCheckmark } from 'react-icons/io';
import { TbPlugConnected } from 'react-icons/tb';
import { LinkButton } from '@/components/link/MantineLink';
import { useAuth } from '@/hooks/useAuth';
import { useLoginHref } from '@/hooks/useLoginHref';
import {
  CardSaveSource,
  ConnectionCreateSource,
} from '@/features/analytics/types';
import AddConnectionModal from '@/features/connections/components/addConnectionModal/AddConnectionModal';
import SaveAnnotationModal from '@/features/cards/components/saveAnnotationModal/SaveAnnotationModal';
import { useAnnotationStatus } from '@/features/cards/lib/queries/useUrlStatus';
import {
  type AnnotationDisplay,
  annotationQuote,
} from '@/features/cards/lib/annotation';

interface Props {
  annotation: AnnotationDisplay;
  viaCardId?: string;
}

/** The annotation page's Connect and Add/Update buttons, styled as the semble page's */
export default function AnnotationActions(props: Props) {
  const { isAuthenticated } = useAuth();
  const loginHref = useLoginHref();

  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showConnectModal, setShowConnectModal] = useState(false);

  const status = useAnnotationStatus({
    url: props.annotation.url,
    exact: annotationQuote(props.annotation),
    enabled: isAuthenticated,
  });
  const inLibrary = !!status.data?.card;

  if (!isAuthenticated) {
    return (
      <Group gap={'xs'}>
        <LinkButton
          href={loginHref}
          variant="light"
          color="green"
          radius={'xl'}
          leftSection={<TbPlugConnected size={18} />}
        >
          Log in to connect
        </LinkButton>
        <LinkButton href={loginHref}>Log in to add</LinkButton>
      </Group>
    );
  }

  return (
    <Fragment>
      <Group gap={'xs'} wrap="nowrap">
        <Button
          variant="light"
          color="green"
          radius={'xl'}
          leftSection={<TbPlugConnected size={18} />}
          onClick={() => setShowConnectModal(true)}
        >
          Connect
        </Button>
        <Button
          variant={inLibrary ? 'light' : 'filled'}
          leftSection={
            inLibrary ? <IoMdCheckmark size={18} /> : <FiPlus size={18} />
          }
          onClick={() => setShowSaveModal(true)}
        >
          {inLibrary ? 'Update' : 'Add'}
        </Button>
      </Group>

      <SaveAnnotationModal
        isOpen={showSaveModal}
        onClose={() => setShowSaveModal(false)}
        annotation={props.annotation}
        viaCardId={props.viaCardId}
      />

      <AddConnectionModal
        isOpen={showConnectModal}
        onClose={() => setShowConnectModal(false)}
        createSource={ConnectionCreateSource.SEMBLE_PAGE}
        sourceAnnotation={props.annotation}
        sourceInLibrary={inLibrary}
        analyticsContext={{
          saveSource: CardSaveSource.SEMBLE_PAGE,
          pagePath: '/annotation',
        }}
      />

    </Fragment>
  );
}
