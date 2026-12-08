import BackButton from '@/components/navigation/backButton/BackButton';
import Header from '@/components/navigation/header/Header';
import ReaderHeaderButton from '@/features/reader/components/ReaderHeaderButton/ReaderHeaderButton';
import OpenInCanvasHeaderButton from '@/features/canvas/components/openInCanvasHeaderButton/OpenInCanvasHeaderButton';
import ShareHeaderButton from '@/features/semble/components/ShareHeaderButton/ShareHeaderButton';
import { Suspense } from 'react';

export default async function Layout(props: LayoutProps<'/annotation/[cid]'>) {
  const { cid } = await props.params;

  return (
    <>
      <Header>
        <BackButton />
        <Suspense fallback={null}>
          <ReaderHeaderButton annotationCid={cid} />
        </Suspense>
        <Suspense fallback={null}>
          <OpenInCanvasHeaderButton annotationCid={cid} />
        </Suspense>
        <Suspense fallback={null}>
          <ShareHeaderButton annotationCid={cid} />
        </Suspense>
      </Header>
      {props.children}
    </>
  );
}
