'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Box,
  Container,
  Paper,
  Scroller,
  Tabs,
  TabsList,
  TabsPanel,
} from '@mantine/core';
import AnnotationSimilarContainer from '../../containers/annotationSimilarContainer/AnnotationSimilarContainer';
import AnnotationCollectionsContainer from '../../containers/annotationCollectionsContainer/AnnotationCollectionsContainer';
import AnnotationConnectionsContainer from '../../containers/annotationConnectionsContainer/AnnotationConnectionsContainer';
import ConnectionsContainerSkeleton from '@/features/connections/containers/connectionsContainer/Skeleton.ConnectionsContainer';
import AnnotationNotesContainer from '../../containers/annotationNotesContainer/AnnotationNotesContainer';
import useAnnotation from '@/features/cards/lib/queries/useAnnotation';
import TabCount from '@/components/tabCount/TabCount';
import SimilarCardsContainerSkeleton from '@/features/cards/containers/similarCardsContainer/Skeleton.SimilarCardsContainer';

export type AnnotationTab = 'similar' | 'collections' | 'connections' | 'notes';

const VALID_TABS: AnnotationTab[] = [
  'similar',
  'collections',
  'connections',
  'notes',
];

interface Props {
  url: string;
  /** Exact text of the annotation's TextQuoteSelector */
  exact: string;
  /** The passage's stable content ID */
  cid: string;
}

function TabSkeleton() {
  return <Paper radius={0} h={120} />;
}

export default function AnnotationTabs(props: Props) {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('annotationTab') as AnnotationTab;
  const [activeTab, setActiveTab] = useState<AnnotationTab>(
    VALID_TABS.includes(tabParam) ? tabParam : 'similar',
  );

  // Same query the header runs — cached, so the counts come free
  const { data, isError } = useAnnotation({ cid: props.cid });
  // undefined while loading, null when the request failed
  const counts = isError ? null : data;

  return (
    <Tabs
      keepMounted={false}
      value={activeTab}
      onChange={(val) => {
        const newTab = val as AnnotationTab;
        setActiveTab(newTab);
        const qs = `${newTab !== 'similar' ? `?annotationTab=${newTab}` : ''}`;
        window.history.replaceState(null, '', `/annotation/${props.cid}${qs}`);
      }}
    >
      <Box
        mt="md"
        style={{
          position: 'sticky',
          top: 55,
          zIndex: 1,
        }}
      >
        <Paper radius={0}>
          <Container px={'xs'} size={'xl'}>
            <TabsList style={{ flexWrap: 'nowrap' }}>
              <Scroller>
                <Tabs.Tab value="similar">Similar cards</Tabs.Tab>
                <Tabs.Tab
                  value="collections"
                  rightSection={
                    <TabCount count={counts && counts.collectionCount} />
                  }
                >
                  Collections
                </Tabs.Tab>
                <Tabs.Tab
                  value="connections"
                  rightSection={
                    <TabCount
                      count={counts && counts.annotation?.connectionCount}
                    />
                  }
                >
                  Connections
                </Tabs.Tab>
                <Tabs.Tab
                  value="notes"
                  rightSection={<TabCount count={counts && counts.noteCount} />}
                >
                  Notes
                </Tabs.Tab>
              </Scroller>
            </TabsList>
          </Container>
        </Paper>
      </Box>

      <Container px={'xs'} size={'xl'} mt="md">
        <TabsPanel value="similar">
          <Suspense
            fallback={<SimilarCardsContainerSkeleton />}
            key={props.exact}
          >
            <AnnotationSimilarContainer exact={props.exact} cid={props.cid} />
          </Suspense>
        </TabsPanel>

        <TabsPanel value="collections">
          <Suspense fallback={<TabSkeleton />} key={props.exact}>
            <AnnotationCollectionsContainer
              url={props.url}
              exact={props.exact}
            />
          </Suspense>
        </TabsPanel>

        <TabsPanel value="connections">
          <Suspense
            fallback={<ConnectionsContainerSkeleton />}
            key={props.exact}
          >
            <AnnotationConnectionsContainer
              url={props.url}
              exact={props.exact}
            />
          </Suspense>
        </TabsPanel>

        <TabsPanel value="notes">
          <Suspense fallback={<TabSkeleton />} key={props.exact}>
            <AnnotationNotesContainer url={props.url} exact={props.exact} />
          </Suspense>
        </TabsPanel>
      </Container>
    </Tabs>
  );
}
