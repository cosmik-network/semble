'use client';

import { Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { LinkText } from '@/components/link/MantineLink';
import useUrlMetadata from '@/features/cards/lib/queries/useUrlMetadata';
import { getDomain } from '@/lib/utils/link';

interface Props {
  url: string;
  href: string;
}

function SourceLink(props: Props & { title?: string }) {
  return (
    // Ends the activity's one line, and the only part of it that shortens
    <LinkText href={props.href} fw={600} c="gray" truncate miw={0}>
      {props.title || getDomain(props.url)}
    </LinkText>
  );
}

function SourceTitle(props: Props) {
  const { data } = useUrlMetadata({ url: props.url });
  return <SourceLink {...props} title={data.metadata.title} />;
}

/** A page's title, linking to it, inline in an activity line */
export default function ActivitySource(props: Props) {
  const fallback = <SourceLink {...props} />;
  return (
    <ErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <SourceTitle {...props} />
      </Suspense>
    </ErrorBoundary>
  );
}
