'use client';

import { Fragment, type ReactNode } from 'react';
import { Container, Group, Stack, Text, Title } from '@mantine/core';
import { TbArrowLeft } from 'react-icons/tb';
import { LinkButton } from '@/components/link/MantineLink';
import Archetype from '../../components/overview/Archetype';
import Collections from '../../components/overview/Collections';
import FirstLinks from '../../components/overview/FirstLinks';
import Hero from '../../components/overview/Hero';
import Honors from '../../components/overview/Honors';
import Ledger from '../../components/overview/Ledger';
import overview from '../../components/overview/Overview.module.css';
import People, { getPeopleLists } from '../../components/overview/People';
import Section from '../../components/overview/Section';
import Thread from '../../components/overview/Thread';
import RecapDownload from '../../components/recapDownload/RecapDownload';
import RecapShell from '../../components/recapShell/RecapShell';
import shellClasses from '../../components/recapShell/RecapShell.module.css';
import { getLedger } from '../../lib/ledger';
import { getRecapStoryHref, NETWORK_RECAP_PATH } from '../../lib/recapLinks';
import { formatCount, getSubject } from '../../lib/recapText';
import type { RecapView } from '../../lib/recapView';
import { hasStory, isEmptyRecap } from '../../lib/slides';
import useHomeHref from '../../lib/useHomeHref';
import useIsRecapOwner from '../../lib/useIsRecapOwner';

interface Props {
  recap: RecapView;
}

interface SectionSpec {
  badge: string;
  title: string;
  description?: string;
  show: boolean;
  content: ReactNode;
}

export default function RecapOverview(props: Props) {
  const isOwner = useIsRecapOwner(props.recap.profile.id);
  const homeHref = useHomeHref();
  const part = { recap: props.recap, isOwner };
  const subject = getSubject(props.recap.profile, isOwner);
  const possessive = isOwner ? 'your' : subject.possessive;
  const ledger = getLedger(part);
  const story = hasStory(props.recap);

  if (isEmptyRecap(props.recap)) {
    return (
      <RecapShell glowBelow>
        <Container size="lg" w="100%" px="md" pb="14rem">
          <Hero {...part} story={false} empty />
        </Container>
      </RecapShell>
    );
  }

  const sections: SectionSpec[] = [
    {
      badge: 'Totals',
      title: `${subject.possessive} year by the numbers`,
      show: Boolean(ledger.lead) || ledger.stats.length > 0,
      content: <Ledger {...part} />,
    },
    {
      badge: 'Top 20',
      title: 'Among the most active on Semble',
      description: `Where ${subject.object} ranked against everyone on Semble.`,
      show: props.recap.ranks.length > 0,
      content: <Honors {...part} />,
    },
    {
      badge: 'Found first',
      title: `Links ${subject.object} saved before anyone else`,
      description: props.recap.totals.linksFoundFirst
        ? `${formatCount(props.recap.totals.linksFoundFirst)} in all. These drew the biggest crowds after ${subject.object}.`
        : undefined,
      show: props.recap.firstLinks.length > 0,
      content: <FirstLinks {...part} />,
    },
    {
      badge: 'People',
      title: `The people in ${possessive} corner of Semble`,
      show: getPeopleLists(part).length > 0,
      content: <People {...part} />,
    },
    {
      badge: 'Collections',
      title: `Collections ${subject.object} built and added to`,
      show:
        props.recap.topCollections.length > 0 ||
        props.recap.contributedCollections.length > 0,
      content: <Collections {...part} />,
    },
  ];

  const shown = sections
    .filter((section) => section.show)
    .map((section) => (
      <Section
        key={section.badge}
        badge={section.badge}
        title={section.title}
        description={section.description}
      >
        {section.content}
      </Section>
    ));
  if (props.recap.archetype) {
    shown.push(<Archetype key="archetype" {...part} />);
  }
  const [firstSection, ...restSections] = shown;

  return (
    <RecapShell glowBelow>
      <Container size="lg" w="100%" px="md" pb="14rem">
        <Stack gap="9rem" align="center">
          <Stack gap={0} align="center" w="100%">
            <Hero
              {...part}
              thread={Boolean(firstSection)}
              story={story}
              empty={false}
            />
            {firstSection}
            {restSections.map((section, index) => (
              <Fragment key={section.key}>
                {/* The hero's thread swings right, so the next swings left */}
                <Thread between mirrored={index % 2 === 0} />
                {section}
              </Fragment>
            ))}
          </Stack>

          <Stack component="footer" gap="xs" align="center" ta="center">
            <Title order={2} className={overview.sectionTitle}>
              That was 2026
            </Title>
            <Text fw={500} c="dimmed" className={overview.lede}>
              {story
                ? 'Watch it play out slide by slide, or see what everyone on Semble did together.'
                : 'See what everyone on Semble did together.'}
            </Text>
            <Group gap="xs" justify="center" mt="sm">
              {story && (
                <LinkButton
                  href={getRecapStoryHref(props.recap.profile.handle)}
                  size="md"
                  className={shellClasses.press}
                >
                  {isOwner ? 'Replay the story' : 'Play the story'}
                </LinkButton>
              )}
              <LinkButton
                href={NETWORK_RECAP_PATH}
                size="md"
                variant="light"
                color="gray"
                c="bright"
                className={shellClasses.press}
              >
                See the network recap
              </LinkButton>
              <RecapDownload handle={props.recap.profile.handle} size="md" />
            </Group>
            <LinkButton
              href={homeHref}
              size="md"
              variant="subtle"
              color="gray"
              c="dimmed"
              leftSection={<TbArrowLeft size={16} />}
              mt="xs"
            >
              Back to Semble
            </LinkButton>
          </Stack>
        </Stack>
      </Container>
    </RecapShell>
  );
}
