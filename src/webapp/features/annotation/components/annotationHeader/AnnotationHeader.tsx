'use client';

import { LuHighlighter } from 'react-icons/lu';
import {
  Anchor,
  Badge,
  Grid,
  GridCol,
  Group,
  Image,
  Spoiler,
  Stack,
  Text,
  Title,
  Tooltip,
} from '@mantine/core';
import { BsExclamation } from 'react-icons/bs';
import { RiArrowRightUpLine } from 'react-icons/ri';
import Link from 'next/link';
import { getDomain, getSembleHref } from '@/lib/utils/link';
import { LinkCard } from '@/components/link/MantineLink';
import useAnnotation from '@/features/cards/lib/queries/useAnnotation';
import { useUrlMetadataQuery } from '@/features/cards/lib/queries/useUrlMetadata';
import EmptyState from '@/components/contentDisplay/emptyState/EmptyState';
import SembleActionsContainerSkeleton from '@/features/semble/containers/sembleActionsContainer/Skeleton.SembleActionsContainer';
import AnnotationActions from '../annotationActions/AnnotationActions';
import AnnotationStats from '../annotationStats/AnnotationStats';
import passageStyles from '@/features/cards/components/annotationPassage/AnnotationPassage.module.css';

// Past this many characters a passage reads as a paragraph, not a headline
const HEADLINE_MAX_LENGTH = 160;
// Six lines of lg text, so the clamp never cuts through a line
const PASSAGE_CLAMPED_HEIGHT = 6 * 18 * 1.55;

interface Props {
  url: string;
  /** Exact text of the annotation's TextQuoteSelector */
  exact: string;
  /** The passage's stable content ID */
  cid: string;
  /** The card the viewer arrived through — credited on save */
  viaCardId?: string;
}

/**
 * Laid out like the URL semble page header: the passage takes the title's
 * place, the source page takes the description's, and the source's preview
 * image sits above the actions.
 */
export default function AnnotationHeader(props: Props) {
  const { data, isError, isPending } = useAnnotation({ cid: props.cid });
  const { data: urlData } = useUrlMetadataQuery({ url: props.url });

  const annotation = data?.annotation;
  const metadata = urlData?.metadata;
  const domain = getDomain(props.url);
  const isHeadline = props.exact.length <= HEADLINE_MAX_LENGTH;

  if (isError) {
    return (
      <EmptyState message="Could not load annotation" icon={BsExclamation} />
    );
  }

  if (!isPending && !annotation) {
    return (
      <EmptyState
        message="No annotation found for this passage"
        icon={LuHighlighter}
      />
    );
  }

  return (
    <Stack gap={'lg'}>
      <Grid gap="lg" justify="space-between">
        <GridCol span={{ base: 'auto' }}>
          <Stack>
            <Stack gap={'xs'} align="start">
              <Group gap={'xs'}>
                <Badge size="xs" color="lime" leftSection={<LuHighlighter />}>
                  Annotation
                </Badge>
                <Tooltip label={props.url}>
                  <Anchor target="_blank" fw={700} c="blue" href={props.url}>
                    <Group gap={0} align="center" wrap="nowrap">
                      {domain}
                      <RiArrowRightUpLine />
                    </Group>
                  </Anchor>
                </Tooltip>
              </Group>
              <Spoiler
                maxHeight={PASSAGE_CLAMPED_HEIGHT}
                showLabel={'Read more'}
                hideLabel={'See less'}
                classNames={{
                  root: passageStyles.root,
                  content: passageStyles.content,
                  control: passageStyles.control,
                }}
              >
                <Title
                  order={1}
                  fz={isHeadline ? 'h3' : 'lg'}
                  fw={isHeadline ? 600 : 500}
                  lh={isHeadline ? undefined : 1.55}
                  maw={750}
                >
                  <span className={passageStyles.mark}>{props.exact}</span>
                </Title>
              </Spoiler>
            </Stack>

            <Text c="gray" fw={500} maw={650}>
              From{' '}
              <Anchor
                component={Link}
                href={getSembleHref(props.url)}
                c="bright"
                fw={600}
                inherit
              >
                {metadata?.title || domain}
              </Anchor>
            </Text>
          </Stack>
        </GridCol>

        <GridCol span={{ base: 12, sm: 'content' }}>
          <Stack gap={'sm'} align="center">
            {metadata?.imageUrl && (
              <LinkCard
                p={0}
                radius={'md'}
                href={getSembleHref(props.url)}
                withBorder
              >
                <Image
                  src={metadata.imageUrl}
                  alt={`${metadata.title || domain} preview image`}
                  mah={150}
                  w={'auto'}
                  maw={280}
                  fit="contain"
                />
              </LinkCard>
            )}
            {annotation ? (
              <AnnotationActions
                annotation={annotation}
                viaCardId={props.viaCardId}
              />
            ) : (
              <SembleActionsContainerSkeleton />
            )}
          </Stack>
        </GridCol>
      </Grid>

      <AnnotationStats url={props.url} exact={props.exact} />
    </Stack>
  );
}
