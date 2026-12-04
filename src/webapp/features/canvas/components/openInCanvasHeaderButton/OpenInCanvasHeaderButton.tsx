'use client';

import { ActionIcon, Tooltip } from '@mantine/core';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { TfiBlackboard } from 'react-icons/tfi';
import { getAnnotationPageUrl } from '@/lib/utils/link';
import { seededCanvasHref } from '../../lib/constants';

interface Props {
  // On an annotation's page, which names it by cid rather than ?id=
  annotationCid?: string;
}

export default function OpenInCanvasHeaderButton(props: Props) {
  const searchParams = useSearchParams();
  const url = props.annotationCid
    ? getAnnotationPageUrl(props.annotationCid)
    : searchParams.get('id');

  if (!url) return null;

  return (
    <Tooltip label="Open in canvas" withArrow position="top">
      <ActionIcon
        component={Link}
        href={seededCanvasHref({ url })}
        prefetch={false}
        variant="light"
        color="gray"
        size={36}
        radius="xl"
        aria-label="Open in canvas"
      >
        <TfiBlackboard />
      </ActionIcon>
    </Tooltip>
  );
}
