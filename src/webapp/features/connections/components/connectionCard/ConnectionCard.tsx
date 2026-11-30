import type {
  ConnectionWithEndpoints,
  ConnectionWithSourceAndTarget,
} from '@semble/types';
import { Card, Group, Stack, Grid, Badge, ThemeIcon } from '@mantine/core';
import UrlCard from '@/features/cards/components/urlCard/UrlCard';
import AnnotationCard from '@/features/cards/components/annotationCard/AnnotationCard';
import { IoArrowDown, IoArrowForward } from 'react-icons/io5';
import { CONNECTION_TYPES } from '../../const/connectionTypes';
import type { ConnectionEndpointDisplay } from '../../lib/connectionEndpoint';
import styles from './ConnectionCard.module.css';

interface EndpointProps {
  endpoint: ConnectionEndpointDisplay;
}

function EndpointCard(props: EndpointProps) {
  if ('card' in props.endpoint) {
    return (
      <AnnotationCard
        annotation={props.endpoint.card}
        showActions
        linkToAnnotation
        viaCardId={props.endpoint.card.id}
      />
    );
  }
  return (
    <UrlCard
      id={props.endpoint.url}
      url={props.endpoint.url}
      cardContent={props.endpoint.metadata}
      urlLibraryCount={props.endpoint.urlLibraryCount}
      urlIsInLibrary={props.endpoint.urlInLibrary ?? false}
      urlConnectionCount={props.endpoint.urlConnectionCount ?? 0}
      urlIsConnected={props.endpoint.urlIsConnected}
    />
  );
}

interface Props {
  connection: ConnectionWithSourceAndTarget | ConnectionWithEndpoints;
  withoutBorder?: boolean;
}

export default function ConnectionCard(props: Props) {
  const content = (
    <Grid gap={'xs'} align="stretch">
      {/* Source endpoint */}
      <Grid.Col span={{ base: 12, sm: 4.75 }}>
        <EndpointCard endpoint={props.connection.source} />
      </Grid.Col>

      {/* Connection Metadata */}
      <Grid.Col span={{ base: 12, sm: 2.5 }}>
        <Card p={0} radius={'md'} bg={'transparent'} h={'100%'}>
          <Group justify="center" wrap="nowrap" align="center" h={'100%'}>
            <Stack gap={0} align="center" justify="center">
              {props.connection.connection.type &&
                (() => {
                  const config = CONNECTION_TYPES.find(
                    (t) => t.value === props.connection.connection.type,
                  );
                  if (!config) return null;
                  const Icon = config.icon;
                  return (
                    <Stack align="center" gap={'xs'}>
                      <ThemeIcon
                        color="gray"
                        size={'sm'}
                        variant="light"
                        radius={'xl'}
                        hiddenFrom="sm"
                      >
                        <IoArrowDown />
                      </ThemeIcon>

                      <ThemeIcon
                        color="gray"
                        size={'sm'}
                        variant="light"
                        radius={'xl'}
                        visibleFrom="sm"
                      >
                        <IoArrowForward />
                      </ThemeIcon>

                      <Badge
                        size="md"
                        color="green"
                        variant="light"
                        leftSection={<Icon />}
                      >
                        {config.label}
                      </Badge>
                    </Stack>
                  );
                })()}
            </Stack>
          </Group>
        </Card>
      </Grid.Col>

      {/* Target endpoint */}
      <Grid.Col span={{ base: 12, sm: 4.75 }}>
        <EndpointCard endpoint={props.connection.target} />
      </Grid.Col>
    </Grid>
  );

  if (props.withoutBorder) {
    return content;
  }

  return (
    <Card p={'xs'} radius={'lg'} className={styles.root} withBorder>
      {content}
    </Card>
  );
}
