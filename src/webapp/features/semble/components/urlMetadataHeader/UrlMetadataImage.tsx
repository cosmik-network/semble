import { getUrlMetadata } from '@/features/cards/lib/dal';
import { Image } from '@mantine/core';
import { LinkCard } from '@/components/link/MantineLink';

interface Props {
  url: string;
}

export default async function UrlMetadataImage(props: Props) {
  const result = await getUrlMetadata({ url: props.url }).catch(() => null);
  const imageUrl = result?.metadata.imageUrl;

  if (!imageUrl) return null;

  return (
    <LinkCard p={0} radius={'md'} href={props.url} target="_blank" withBorder>
      <Image
        src={imageUrl}
        alt={`${props.url} social preview image`}
        mah={150}
        w={'auto'}
        maw={280}
        fit="contain"
      />
    </LinkCard>
  );
}
