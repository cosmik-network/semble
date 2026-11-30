import type { ConnectionWithEndpointsAndCurator } from '@semble/types';
import { Stack } from '@mantine/core';
import UrlCard from '@/features/cards/components/urlCard/UrlCard';
import AnnotationCard from '@/features/cards/components/annotationCard/AnnotationCard';
import ConnectionStatus from './ConnectionStatus';
import ConnectionCard from '../connectionCard/ConnectionCard';

interface Props {
  connection: ConnectionWithEndpointsAndCurator;
  direction: 'forward' | 'backward';
  // The connection hangs off an annotation of the page being viewed, not the
  // URL itself — show both endpoints (the passage and what it connects to),
  // like the profile connections view, instead of collapsing to the far end
  showBothEndpoints?: boolean;
  onEdit?: () => void;
}

export default function ConnectionItem(props: Props) {
  // For forward connections, show the target; for backward connections, show the source
  const other =
    props.direction === 'forward'
      ? props.connection.target
      : props.connection.source;

  return (
    <Stack gap={'xs'} align="stretch" h={'100%'}>
      <ConnectionStatus
        connection={props.connection.connection}
        source={props.connection.source}
        target={props.connection.target}
        onEdit={props.onEdit}
      />
      {props.showBothEndpoints ? (
        <ConnectionCard connection={props.connection} />
      ) : 'card' in other ? (
        <AnnotationCard
          annotation={other.card}
          showActions
          linkToAnnotation
          viaCardId={other.card.id}
        />
      ) : (
        <UrlCard
          id={other.url}
          url={other.url}
          cardContent={other.metadata}
          urlLibraryCount={other.urlLibraryCount}
          urlIsInLibrary={other.urlInLibrary ?? false}
          urlConnectionCount={other.urlConnectionCount ?? 0}
          urlIsConnected={other.urlIsConnected}
          sembleRef="semble_page"
        />
      )}
    </Stack>
  );
}
