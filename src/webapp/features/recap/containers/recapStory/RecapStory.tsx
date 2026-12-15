'use client';

import { useRef, useState, type ComponentType, type MouseEvent } from 'react';
import { Box } from '@mantine/core';
import { useHotkeys, useMergedRef } from '@mantine/hooks';
import { useSearchParams } from 'next/navigation';
import { useScrollFade } from '@/hooks/useScrollFade';
import { getRecapHref } from '../../lib/recapLinks';
import type { RecapPartProps, RecapView } from '../../lib/recapView';
import { getSlideIndex, getSlides, type SlideId } from '../../lib/slides';
import useLinkPreviews from '../../lib/useLinkPreviews';
import useIsRecapOwner from '../../lib/useIsRecapOwner';
import RecapShell from '../../components/recapShell/RecapShell';
import ArchetypeSlide from '../../components/slides/archetypeSlide/ArchetypeSlide';
import ArchetypeTint from '../../components/slides/archetypeSlide/ArchetypeTint';
import CollectionsSlide from '../../components/slides/collectionsSlide/CollectionsSlide';
import CommunitySlide from '../../components/slides/communitySlide/CommunitySlide';
import FollowersSlide from '../../components/slides/followersSlide/FollowersSlide';
import FirstsSlide from '../../components/slides/firstsSlide/FirstsSlide';
import IntroSlide from '../../components/slides/introSlide/IntroSlide';
import NetworkSlide from '../../components/slides/networkSlide/NetworkSlide';
import OrganizingSlide from '../../components/slides/organizingSlide/OrganizingSlide';
import OutroSlide from '../../components/slides/outroSlide/OutroSlide';
import PersonSlide from '../../components/slides/personSlide/PersonSlide';
import SavesSlide from '../../components/slides/savesSlide/SavesSlide';
import TopLinkSlide from '../../components/slides/topLinkSlide/TopLinkSlide';
import StoryControls from '../../components/storyControls/StoryControls';
import StoryProgress from '../../components/storyProgress/StoryProgress';
import classes from './RecapStory.module.css';

const SLIDE_COMPONENTS: Record<SlideId, ComponentType<RecapPartProps>> = {
  intro: IntroSlide,
  saves: SavesSlide,
  organizing: OrganizingSlide,
  firsts: FirstsSlide,
  topLink: TopLinkSlide,
  collections: CollectionsSlide,
  referredTo: (props) => <PersonSlide id="referredTo" {...props} />,
  referredBy: (props) => <PersonSlide id="referredBy" {...props} />,
  overlap: (props) => <PersonSlide id="overlap" {...props} />,
  community: CommunitySlide,
  followers: FollowersSlide,
  network: NetworkSlide,
  archetype: ArchetypeSlide,
  outro: OutroSlide,
};

// The left part of the screen goes back, the rest goes forward
const BACK_ZONE = 1 / 3;

interface Props {
  recap: RecapView;
}

export default function RecapStory(props: Props) {
  const isOwner = useIsRecapOwner(props.recap.profile.id);
  const searchParams = useSearchParams();
  // Loads them early, so titles and the image are there when the slide opens
  useLinkPreviews(props.recap.firstLinks);
  const slides = getSlides(props.recap);
  const [index, setIndex] = useState(() =>
    getSlideIndex(slides, searchParams.get('slide')),
  );

  const [direction, setDirection] = useState<'forward' | 'back'>();

  const stageRef = useRef<HTMLDivElement>(null);
  const { setViewport, maskImage, updateFade } = useScrollFade();
  const mergedStageRef = useMergedRef(stageRef, setViewport);

  const overviewHref = getRecapHref(props.recap.profile.handle);
  const slide = slides[index];
  const Slide = SLIDE_COMPONENTS[slide];
  const { archetype } = props.recap;

  // Replaces the entry, so a refresh keeps the slide and Back leaves the story
  const goTo = (next: number) => {
    if (next < 0 || next >= slides.length) return;
    setIndex(next);
    setDirection(next > index ? 'forward' : 'back');
    window.history.replaceState(null, '', `?slide=${slides[next]}`);
    // A tall slide scrolls here, or with the page on a very short screen
    stageRef.current?.scrollTo(0, 0);
    stageRef.current?.scrollIntoView({ block: 'start' });
  };

  useHotkeys([
    ['ArrowRight', () => goTo(index + 1)],
    ['ArrowLeft', () => goTo(index - 1)],
  ]);

  const handleTap = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as Element;
    // Menus render in a portal, but their clicks still bubble through React
    if (!event.currentTarget.contains(target)) return;
    if (target.closest('a, button')) return;
    // Selecting text isn't a tap, but a quick second tap also selects a word
    const selection = window.getSelection();
    if (event.detail > 1) selection?.removeAllRanges();
    else if (selection?.toString()) return;

    const { left, width } = event.currentTarget.getBoundingClientRect();
    const isBack = event.clientX - left < width * BACK_ZONE;
    goTo(isBack ? index - 1 : index + 1);
  };

  return (
    <Box className={classes.root}>
      <RecapShell
        fixed
        closeHref={overviewHref}
        closeLabel="Skip to the full recap"
      >
        {slide === 'archetype' && archetype && (
          <ArchetypeTint archetype={archetype} />
        )}
        {/* The opening page isn't a step */}
        <StoryProgress current={index} total={slides.length - 1} />

        <div
          ref={mergedStageRef}
          className={classes.stage}
          style={{ maskImage, WebkitMaskImage: maskImage }}
          onScroll={updateFade}
          onClick={handleTap}
          aria-live="polite"
        >
          {/* Stays while slides change, so the fade can follow its height */}
          <div className={classes.page}>
            <div
              key={slide}
              className={classes.slide}
              data-slide={slide}
              data-direction={direction}
            >
              <Slide recap={props.recap} isOwner={isOwner} />
            </div>
          </div>
        </div>

        <StoryControls
          isFirst={index === 0}
          isLast={index === slides.length - 1}
          onBack={() => goTo(index - 1)}
          onNext={() => goTo(index + 1)}
          overviewHref={overviewHref}
        />
      </RecapShell>
    </Box>
  );
}
