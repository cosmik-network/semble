'use client';

import { useMyCardsInfinite } from '../../lib/queries/useMyCards';
import { isUrlCard } from '@semble/types';
import { NAV_CARDS_LIMIT } from '../../lib/constants';
import LibraryNavSectionSkeleton from '@/features/library/components/libraryNav/Skeleton.LibraryNavSection';
import CardNavItem from './CardNavItem';

export default function MyCardsNavItems() {
  const { data, error, isPending } = useMyCardsInfinite({
    limit: NAV_CARDS_LIMIT,
  });

  if (error) throw error;
  if (isPending) return <LibraryNavSectionSkeleton />;

  // Annotation cards have no URL metadata to show in the nav
  const cards = data.pages
    .flatMap((page) => page.cards ?? [])
    .filter(isUrlCard);

  return (
    <>
      {cards.map((card) => (
        <CardNavItem
          key={card.id}
          url={card.url}
          title={card.cardContent.title}
          imageUrl={card.cardContent.imageUrl}
        />
      ))}
    </>
  );
}
