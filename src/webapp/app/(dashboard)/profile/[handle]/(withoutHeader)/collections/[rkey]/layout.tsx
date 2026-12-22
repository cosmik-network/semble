import BackButton from '@/components/navigation/backButton/BackButton';
import Header from '@/components/navigation/header/Header';
import { getCollectionPageByAtUri } from '@/features/collections/lib/dal';
import { isNotFoundApiError } from '@/api-client/errors';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Fragment, Suspense } from 'react';
import CollectionHeader from '@/features/collections/components/collectionHeader/CollectionHeader';
import CollectionHeaderSkeleton from '@/features/collections/components/collectionHeader/Skeleton.CollectionHeader';
import { getPicksOf2026Description } from '@/features/collections/lib/picksOf2026';
import PicksOf2026ShareButton from '@/features/collections/components/picksOf2026ShareButton/PicksOf2026ShareButton';
import CollectionShareHeaderButton from '@/features/collections/components/CollectionShareHeaderButton/CollectionShareHeaderButton';
import OpenCollectionInCanvasButton from '@/features/canvas/components/openCollectionInCanvasButton/OpenCollectionInCanvasButton';
import CollectionTabs from '@/features/collections/components/collectionTabs/CollectionTabs';
import CollectionTabContentTracker from '@/features/collections/components/collectionTabs/CollectionTabContentTracker';
import { Container } from '@mantine/core';

interface Props {
  params: Promise<{ rkey: string; handle: string }>;
  children: React.ReactNode;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { rkey, handle } = await params;

  const collection = await getCollectionPageByAtUri({
    recordKey: rkey,
    handle: handle,
  }).catch((error: unknown) => {
    // Unresolvable handle / missing collection → render the not-found page.
    if (isNotFoundApiError(error, 'COLLECTION_NOT_FOUND')) notFound();
    throw error;
  });

  return {
    title: `${collection.name} (by ${collection.author.name})`,
    description:
      getPicksOf2026Description(collection.description) ??
      `View ${collection.author.name}'s collection on Semble`,
    authors: [
      {
        name: collection.author.name,
        url: `${process.env.APP_URL}/profile/${handle}`,
      },
    ],
    alternates: {
      types: {
        '': `${collection.uri}`,
      },
    },
    other: {
      'at:author': `at://${collection.author.id}`,
      ...(collection.uri && { 'at:canonical': collection.uri }),
    },
  };
}

export default async function Layout(props: Props) {
  const { handle, rkey } = await props.params;

  return (
    <Fragment>
      <Header>
        <BackButton />
        <OpenCollectionInCanvasButton handle={handle} rkey={rkey} />
        <CollectionShareHeaderButton handle={handle} rkey={rkey} />
        <PicksOf2026ShareButton handle={handle} rkey={rkey} />
      </Header>
      <Suspense fallback={<CollectionHeaderSkeleton />}>
        <CollectionHeader handle={handle} rkey={rkey} />
      </Suspense>

      <Container size={'xl'} px={'xs'} mt={'md'}>
        <CollectionTabs handle={handle} rkey={rkey} />
      </Container>
      <CollectionTabContentTracker rkey={rkey}>
        {props.children}
      </CollectionTabContentTracker>
    </Fragment>
  );
}
