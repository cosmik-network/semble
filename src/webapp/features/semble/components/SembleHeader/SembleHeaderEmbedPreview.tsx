import { getUrlMetadata } from '@/features/cards/lib/dal';
import EmbedPreviewImage from '@/features/platforms/common/components/embedPreviewImage/EmbedPreviewImage';

interface Props {
  url: string;
}

export default async function SembleHeaderEmbedPreview(props: Props) {
  const result = await getUrlMetadata({ url: props.url }).catch(() => null);
  return <EmbedPreviewImage src={result?.metadata.imageUrl} />;
}
