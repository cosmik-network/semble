import { ReactNode } from 'react';
import { Text } from '@mantine/core';
import { BiCollection } from 'react-icons/bi';
import { FaRegNoteSticky } from 'react-icons/fa6';
import { HiOutlineUsers } from 'react-icons/hi';
import { LuSparkles } from 'react-icons/lu';
import { PICKS_OF_2026_PATH } from '@/features/collections/lib/picksOf2026';
import { EXPLORE_ROUTES } from './exploreRoutes';

export type ExploreSection = keyof typeof EXPLORE_SECTIONS;

interface Section {
  icon: ReactNode;
  title: ReactNode;
  subtitle: string;
  viewAllHref: string;
}

export const EXPLORE_SECTIONS = {
  cards: {
    icon: <FaRegNoteSticky size={22} />,
    title: 'Cards',
    subtitle: 'Recommended for you',
    viewAllHref: EXPLORE_ROUTES.cards,
  },
  collections: {
    icon: <BiCollection size={22} />,
    title: 'Collections',
    subtitle: 'Recommended for you',
    viewAllHref: EXPLORE_ROUTES.collections,
  },
  picksOf2026: {
    icon: <LuSparkles size={22} />,
    title: (
      <>
        Picks of{' '}
        <Text span inherit c="violet" fw={800}>
          2026
        </Text>
      </>
    ),
    subtitle: 'The links that stuck with people this year',
    viewAllHref: PICKS_OF_2026_PATH,
  },
  profiles: {
    icon: <HiOutlineUsers size={22} />,
    title: 'Profiles',
    subtitle: 'People you might want to follow',
    viewAllHref: EXPLORE_ROUTES.profiles,
  },
} satisfies Record<string, Section>;
