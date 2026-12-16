import { redirect } from 'next/navigation';
import RecapEntry from '@/features/recap/components/recapEntry/RecapEntry';
import { getRecapStoryHref } from '@/features/recap/lib/recapLinks';
import { getSession } from '@/lib/auth/dal.server';

export default async function Page() {
  const user = await getSession();
  if (user) redirect(getRecapStoryHref(user.handle));
  return <RecapEntry />;
}
