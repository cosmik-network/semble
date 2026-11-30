import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Container, Stack } from '@mantine/core';
import AnnotationContainer from '@/features/annotation/containers/annotationContainer/AnnotationContainer';
import { getAnnotation } from '@/features/cards/lib/dal';
import { getDomain } from '@/lib/utils/link';

interface Props {
  params: Promise<{ cid: string }>;
  searchParams: Promise<{
    viaCardId?: string;
    annotationTab?: string;
    ref?: string;
  }>;
}

/** The resolved passage — the displayable exact text and its source url */
async function loadPassage(
  cid: string,
): Promise<{ url: string; exact: string } | null> {
  // Cached (React cache + query dedupe) — shared with generateMetadata
  const response = await getAnnotation(cid);
  if (!response.annotation || !response.exact) {
    return null;
  }
  return { url: response.annotation.url, exact: response.exact };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ cid: string }>;
}): Promise<Metadata> {
  const { cid } = await params;
  const passage = await loadPassage(cid);
  if (!passage) return {};

  const domain = getDomain(passage.url);
  const excerpt =
    passage.exact.length > 80
      ? `${passage.exact.slice(0, 80).trimEnd()}…`
      : passage.exact;

  return {
    title: `"${excerpt}" (${domain})`,
    description: `Annotation on ${domain}: ${excerpt}`,
  };
}

export default async function Page(props: Props) {
  const { cid } = await props.params;

  const passage = await loadPassage(cid);
  if (!passage) {
    redirect('/');
  }

  return (
    <Container p={0} fluid>
      <Stack gap={0}>
        <AnnotationContainer
          url={passage.url}
          exact={passage.exact}
          cid={cid}
        />
      </Stack>
    </Container>
  );
}
