import { redirect } from 'next/navigation';
import RecapStory from '@/features/recap/containers/recapStory/RecapStory';
import { loadRecapPage } from '@/features/recap/lib/loadRecap.server';
import { getRecapHref } from '@/features/recap/lib/recapLinks';
import { hasStory } from '@/features/recap/lib/slides';

export { generateMetadata } from '../page';

interface Props {
  params: Promise<{ handle: string }>;
}

export default async function Page(props: Props) {
  const { handle } = await props.params;
  const recap = await loadRecapPage(handle);
  if (!hasStory(recap)) redirect(getRecapHref(handle));

  return <RecapStory recap={recap} />;
}
