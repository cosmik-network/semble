'use client';

import { useSearchParams } from 'next/navigation';
import useAnnotation from '@/features/cards/lib/queries/useAnnotation';
import ReaderButton from '../ReaderButton/ReaderButton';

interface Props {
  // On an annotation's page, which names it by cid rather than ?id=; the
  // reader opens the page the passage is on
  annotationCid?: string;
}

export default function ReaderHeaderButton(props: Props) {
  const searchParams = useSearchParams();
  const annotation = useAnnotation({
    cid: props.annotationCid ?? '',
    enabled: !!props.annotationCid,
  });
  const url = props.annotationCid
    ? annotation.data?.annotation?.url
    : searchParams.get('id');

  if (!url) return null;

  // Key is used to reset reader state across /url navigations
  return <ReaderButton key={url} url={url} />;
}
