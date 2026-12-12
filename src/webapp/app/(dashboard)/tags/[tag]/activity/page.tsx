import TagActivityContainer from '@/features/feeds/containers/tagActivityContainer/TagActivityContainer';

interface Props {
  params: Promise<{ tag: string }>;
}

export default async function Page(props: Props) {
  const { tag } = await props.params;
  const decoded = decodeURIComponent(tag).toLowerCase();

  return <TagActivityContainer tag={decoded} />;
}
