'use client';

import { Box, Stack } from '@mantine/core';
import type { UrlMetadata } from '@semble/types';
import AnnotationPassage from '@/features/cards/components/annotationPassage/AnnotationPassage';
import AnnotationSourceRow from '@/features/cards/components/annotationSource/AnnotationSourceRow';
import { getSembleHref } from '@/lib/utils/link';
import { PREVIEW_MARGIN, SOURCE_THUMB } from '../../model/linkCards';

interface Props {
  // The source page's
  metadata: UrlMetadata;
  quote: string;
}

export default function AnnotationCardContent(props: Props) {
  return (
    <Stack gap={PREVIEW_MARGIN}>
      {props.quote && <AnnotationPassage quote={props.quote} full />}
      {/* Its height is counted with the thumbnail, which a broken image hides */}
      <Box mih={props.metadata.imageUrl ? SOURCE_THUMB : undefined}>
        <AnnotationSourceRow
          url={props.metadata.url}
          href={getSembleHref(props.metadata.url)}
          title={props.metadata.title}
          imageUrl={props.metadata.imageUrl}
        />
      </Box>
    </Stack>
  );
}
