'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export default function useTagFilterParams() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const setHandle = (handle: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (handle) params.set('handle', handle);
    else params.delete('handle');
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const handle = searchParams.get('handle');

  return {
    handle,
    hasFilters: !!handle,
    setHandle,
    clearFilters: () => setHandle(null),
  };
}
