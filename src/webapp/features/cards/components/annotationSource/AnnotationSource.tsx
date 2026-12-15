'use client';

import useUrlMetadata from '../../lib/queries/useUrlMetadata';
import AnnotationSourceRow from './AnnotationSourceRow';

interface Props {
  url: string;
  href: string;
}

export default function AnnotationSource(props: Props) {
  const { data } = useUrlMetadata({ url: props.url });

  return (
    <AnnotationSourceRow
      url={props.url}
      href={props.href}
      title={data.metadata.title}
      imageUrl={data.metadata.imageUrl}
    />
  );
}
