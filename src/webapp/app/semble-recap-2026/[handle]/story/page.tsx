import RecapStory from '@/features/recap/containers/recapStory/RecapStory';
import { loadRecapPage } from '@/features/recap/lib/loadRecap.server';

export { generateMetadata } from '../page';

interface Props {
  params: Promise<{ handle: string }>;
}

export default async function Page(props: Props) {
  const { handle } = await props.params;
  const recap = await loadRecapPage(handle);

  return <RecapStory recap={recap} />;
}
