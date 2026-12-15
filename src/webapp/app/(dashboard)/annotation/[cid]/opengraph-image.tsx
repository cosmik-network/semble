import AnnotationOpenGraph from '@/features/openGraph/components/openGraphCard/AnnotationOpenGraph';
import OpenGraphCard from '@/features/openGraph/components/openGraphCard/OpenGraphCard';
import {
  fetchImageAsDataUri,
  getFaviconUrl,
  shortenDomain,
} from '@/features/openGraph/lib/utils/collage';
import { getAnnotation, getUrlMetadata } from '@/features/cards/lib/dal';

interface Props {
  params: Promise<{ cid: string }>;
}

// fetchImageAsDataUri needs Buffer
export const runtime = 'nodejs';

export const contentType = 'image/png';
export const size = {
  width: 1200,
  height: 630,
};

export default async function Image(props: Props) {
  const { cid } = await props.params;

  const response = await getAnnotation(cid).catch(() => null);
  const annotation = response?.annotation;
  if (!annotation || !response.exact) {
    return await OpenGraphCard({ children: <div /> });
  }

  const domain = shortenDomain(annotation.url);
  const [metadata, favicon] = await Promise.all([
    getUrlMetadata({ url: annotation.url })
      .then((r) => r.metadata)
      .catch(() => undefined),
    fetchImageAsDataUri(getFaviconUrl(domain)),
  ]);

  return await AnnotationOpenGraph({
    exact: response.exact,
    domain,
    sourceTitle: metadata?.title,
    favicon,
    libraryCount: annotation.libraryCount,
    noteCount: response.noteCount ?? 0,
  });
}
