'use client';

import { useSearchParams } from 'next/navigation';
import { getAnnotationPageUrl } from '@/lib/utils/link';
import OpenInCanvasMenu from '../openInCanvasMenu/OpenInCanvasMenu';

interface Props {
  // On an annotation's page, which names it by cid rather than ?id=
  annotationCid?: string;
}

// Starts a new board from the page, or adds it to a recent one
export default function OpenInCanvasHeaderButton(props: Props) {
  const searchParams = useSearchParams();
  const url = props.annotationCid
    ? getAnnotationPageUrl(props.annotationCid)
    : searchParams.get('id');

  if (!url) return null;

  return <OpenInCanvasMenu seed={{ url }} />;
}
