'use client';

import { useState, Suspense, MouseEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import { encodeUrlParam } from '@/lib/utils/link';
import {
  Box,
  Container,
  Paper,
  Scroller,
  Tabs,
  TabsList,
  TabsPanel,
} from '@mantine/core';
import TabItem from './TabItem';
import TabCount from '@/components/tabCount/TabCount';
import { useFeatureFlags } from '@/lib/clientFeatureFlags';
import { useUrlMetadataWithStats } from '@/features/cards/lib/queries/useUrlMetadata';

import SembleNotesContainer from '../../containers/sembleNotesContainer/SembleNotesContainer';
import SembleNotesContainerSkeleton from '../../containers/sembleNotesContainer/Skeleton.SembleNotesContainer';

import SembleCollectionsContainer from '../../containers/sembleCollectionsContainer/SembleCollectionsContainer';
import SembleCollectionsContainerSkeleton from '../../containers/sembleCollectionsContainer/Skeleton.SembleCollectionsContainer';

import SembleAnnotationsContainer from '../../containers/sembleAnnotationsContainer/SembleAnnotationsContainer';
import SembleAnnotationsContainerSkeleton from '../../containers/sembleAnnotationsContainer/Skeleton.SembleAnnotationsContainer';

import SimilarCardsContainer from '@/features/cards/containers/similarCardsContainer/SimilarCardsContainer';
import SimilarCardsContainerSkeleton from '@/features/cards/containers/similarCardsContainer/Skeleton.SimilarCardsContainer';
import SembleMentionsContainer from '../../containers/sembleMentionsContainer/SembleMentionsContainer';
import SembleMentionsContainerSkeleton from '../../containers/sembleMentionsContainer/Skeleton.SembleMentionsContainer';

import ConnectionsContainer from '@/features/connections/containers/connectionsContainer/ConnectionsContainer';
import ConnectionsContainerSkeleton from '@/features/connections/containers/connectionsContainer/Skeleton.ConnectionsContainer';

import UrlGraphView from '@/features/graph/components/graphView/UrlGraphView';
import {
  SembleTab,
  trackSembleItemClicked,
  trackSembleTabViewed,
} from '../../lib/analytics';
import {
  describeItemClick,
  findClickedItem,
} from '@/features/analytics/pageVisit';

interface Props {
  url: string;
}

type TabValue = SembleTab;

const VALID_TABS: TabValue[] = [
  'notes',
  'collections',
  'annotations',
  'similar',
  'mentions',
  'connections',
  'graph',
];

export default function SembleTabs(props: Props) {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('sembleTab') as TabValue;
  const [activeTab, setActiveTab] = useState<TabValue>(
    VALID_TABS.includes(tabParam) ? tabParam : 'similar',
  );
  const { data: featureFlags } = useFeatureFlags();
  const { data: urlMetadata, isError } = useUrlMetadataWithStats({
    url: props.url,
  });

  // undefined while loading, null when the stats request failed
  const stats = isError ? null : urlMetadata?.stats;

  const handleItemClick = (e: MouseEvent<HTMLElement>) => {
    const item = findClickedItem(e.currentTarget, e.target as Element);
    if (!item) return;

    const click = describeItemClick(item);
    if (click) trackSembleItemClicked(props.url, activeTab, click);
  };

  return (
    <Tabs
      keepMounted={false}
      value={activeTab}
      onChange={(val) => {
        const newTab = val as TabValue;
        setActiveTab(newTab);
        if (newTab !== activeTab) trackSembleTabViewed(props.url, newTab);
        const viaCardId = searchParams.get('viaCardId');
        const qs = `id=${encodeUrlParam(props.url)}&sembleTab=${newTab}${viaCardId ? `&viaCardId=${viaCardId}` : ''}`;
        window.history.replaceState(null, '', `?${qs}`);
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
                <TabItem value="similar">Similar cards</TabItem>
                <TabItem
                  value="collections"
                  rightSection={
                    <TabCount count={stats && stats.collectionCount} />
                  }
                >
                  Collections
                </TabItem>
                <TabItem
                  value="annotations"
                  rightSection={
                    <TabCount count={stats && stats.annotationCount} />
                  }
                >
                  Annotations
                </TabItem>
                <TabItem value="mentions">Mentions</TabItem>
                <TabItem
                  value="connections"
                  rightSection={
                    <TabCount count={stats && stats.connections.all.total} />
                  }
                >
                  Connections
                </TabItem>
                <TabItem
                  value="notes"
                  rightSection={<TabCount count={stats && stats.noteCount} />}
                >
                  Notes
                </TabItem>
                {featureFlags?.graphView && (
                  <TabItem value="graph">Graph</TabItem>
                )}
              </Scroller>
            </TabsList>
          </Container>
        </Paper>
      </Box>

      <Container px={'xs'} size={'xl'} mt="md" onClickCapture={handleItemClick}>
        <TabsPanel value="notes">
          <Suspense fallback={<SembleNotesContainerSkeleton />} key={props.url}>
            <SembleNotesContainer url={props.url} />
          </Suspense>
        </TabsPanel>

        <TabsPanel value="collections">
          <Suspense
            fallback={<SembleCollectionsContainerSkeleton />}
            key={props.url}
          >
            <SembleCollectionsContainer url={props.url} />
          </Suspense>
        </TabsPanel>

        <TabsPanel value="annotations">
          <Suspense
            fallback={<SembleAnnotationsContainerSkeleton />}
            key={props.url}
          >
            <SembleAnnotationsContainer url={props.url} />
          </Suspense>
        </TabsPanel>

        <TabsPanel value="similar">
          <Suspense
            fallback={<SimilarCardsContainerSkeleton />}
            key={props.url}
          >
            <SimilarCardsContainer
              url={props.url}
              semblePageUrl={props.url}
              depthVisit={{ page: 'semble_page', url: props.url }}
            />
          </Suspense>
        </TabsPanel>

        <TabsPanel value="connections">
          <Suspense fallback={<ConnectionsContainerSkeleton />} key={props.url}>
            <ConnectionsContainer url={props.url} />
          </Suspense>
        </TabsPanel>

        {featureFlags?.graphView && (
          <TabsPanel value="graph">
            <UrlGraphView url={props.url} />
          </TabsPanel>
        )}

        <TabsPanel value="mentions">
          <Suspense
            fallback={<SembleMentionsContainerSkeleton />}
            key={props.url}
          >
            <SembleMentionsContainer url={props.url} />
          </Suspense>
        </TabsPanel>
      </Container>
    </Tabs>
  );
}
