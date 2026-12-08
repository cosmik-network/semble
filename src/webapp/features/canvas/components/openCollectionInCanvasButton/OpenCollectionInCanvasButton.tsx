'use client';

import { Suspense } from 'react';
import useCollection from '@/features/collections/lib/queries/useCollection';
import OpenInCanvasMenu from '../openInCanvasMenu/OpenInCanvasMenu';

interface Props {
  handle: string;
  rkey: string;
}

// Starts a new board from the collection, or adds it to a recent one
export default function OpenCollectionInCanvasButton(props: Props) {
  return (
    <Suspense fallback={null}>
      <CollectionCanvasMenu handle={props.handle} rkey={props.rkey} />
    </Suspense>
  );
}

function CollectionCanvasMenu(props: Props) {
  // The query the collection's header has already loaded
  const { data } = useCollection({ rkey: props.rkey, handle: props.handle });
  return <OpenInCanvasMenu seed={{ collectionId: data.pages[0].id }} />;
}
