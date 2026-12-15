import type { Metadata } from 'next';
import { getProfile } from '@/features/profile/lib/dal';
import RecapOverview from '@/features/recap/containers/recapOverview/RecapOverview';
import { loadRecapPage } from '@/features/recap/lib/loadRecap.server';
import { getRecapName } from '@/features/recap/lib/recapText';

interface Props {
  params: Promise<{ handle: string }>;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { handle } = await props.params;
  // Each uncached recap is 18 heavy queries, so keep crawlers out
  const robots = { index: false };
  const profile = await getProfile(decodeURIComponent(handle)).catch(
    () => null,
  );
  if (!profile) return { title: '2026 recap', robots };

  const name = getRecapName(profile);
  return {
    title: `${name}’s 2026 recap`,
    description: `See what ${name} saved, connected and found first on Semble in 2026.`,
    robots,
  };
}

export default async function Page(props: Props) {
  const { handle } = await props.params;
  const recap = await loadRecapPage(handle);

  return <RecapOverview recap={recap} />;
}
