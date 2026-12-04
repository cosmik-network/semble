import { usePathname } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  CardSaveSource,
  ConnectionCreateSource,
} from '@/features/analytics/types';
import AddCardToModal from '@/features/cards/components/addCardToModal/AddCardToModal';
import SaveAnnotationModal from '@/features/cards/components/saveAnnotationModal/SaveAnnotationModal';
import { useUrlMetadataWithStats } from '@/features/cards/lib/queries/useUrlMetadata';
import AddConnectionModal from '@/features/connections/components/addConnectionModal/AddConnectionModal';
import { isAnnotationPage, isCollectionPage } from '@/lib/utils/link';
import { useEffect, useState } from 'react';
import useCanvasLink from '../../lib/queries/useCanvasLink';
import { invalidateChangedLinks } from '../../lib/linkChanges';

export type CardModalKind = 'save' | 'connect';

export interface CardModal {
  // Null once closed; the link stays so the modal can animate out
  kind: CardModalKind | null;
  url: string;
}

interface Props {
  modal: CardModal | null;
  onClose(): void;
}

// The webapp's save and connect modals, once per canvas. Mounted closed with
// the board, since a modal that mounts open doesn't animate in.
export default function CardModals(props: Props) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const url = props.modal?.url ?? '';
  const isOpen = !!props.modal?.kind;
  const { data: link } = useCanvasLink(url, isOpen);
  // Known by its address, so a link that hasn't loaded is never saved as a URL
  const isAnnotation = isAnnotationPage(url);
  const annotation = link?.annotation;
  // Only for the save count, which the board doesn't keep
  const { data: metadata } = useUrlMetadataWithStats({
    url,
    enabled: isOpen && !isAnnotation,
  });
  // The annotation's modal mounts with its annotation, so it opens a frame
  // later to animate in
  const savingCid =
    props.modal?.kind === 'save' && annotation ? annotation.cid : null;
  const [openCid, setOpenCid] = useState<string | null>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setOpenCid(savingCid));
    return () => cancelAnimationFrame(frame);
  }, [savingCid]);
  const analyticsContext = {
    saveSource: CardSaveSource.CANVAS,
    pagePath: pathname,
  };

  return (
    <>
      {annotation && (
        <SaveAnnotationModal
          key={annotation.cid}
          isOpen={openCid === annotation.cid}
          onClose={props.onClose}
          annotation={annotation}
        />
      )}
      <AddCardToModal
        isOpen={props.modal?.kind === 'save' && !isAnnotation}
        onClose={props.onClose}
        url={url}
        cardContent={link?.metadata}
        isInYourLibrary={link?.saved}
        urlLibraryCount={metadata?.stats?.libraryCount ?? 0}
        analyticsContext={analyticsContext}
      />
      <AddConnectionModal
        isOpen={
          props.modal?.kind === 'connect' && (!isAnnotation || !!annotation)
        }
        onClose={props.onClose}
        sourceUrl={url}
        sourceAnnotation={annotation}
        sourceInLibrary={annotation ? link?.saved : undefined}
        // Its card endpoint names no URL, so the board isn't told otherwise
        onCreated={
          annotation
            ? () => invalidateChangedLinks(queryClient, { urls: [url] })
            : undefined
        }
        createSource={
          isCollectionPage(url)
            ? ConnectionCreateSource.COLLECTION_PAGE
            : ConnectionCreateSource.CARD
        }
        analyticsContext={analyticsContext}
      />
    </>
  );
}
