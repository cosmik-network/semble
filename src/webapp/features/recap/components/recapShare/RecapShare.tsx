import {
  Button,
  type ButtonProps,
  CopyButton,
  Group,
  useMatches,
} from '@mantine/core';
import { BiCheck } from 'react-icons/bi';
import { FaBluesky } from 'react-icons/fa6';
import { TbLink } from 'react-icons/tb';
import { ARCHETYPES } from '../../lib/archetypes';
import { getRecapBlueskyHref, getRecapShareUrl } from '../../lib/recapLinks';
import { getSubject } from '../../lib/recapText';
import type { RecapPartProps } from '../../lib/recapView';
import RecapDownload from '../recapDownload/RecapDownload';
import shellClasses from '../recapShell/RecapShell.module.css';

const BLUESKY_BLUE = '#0085ff';

interface Props extends RecapPartProps {
  /** Defaults to md, or lg on wider screens. */
  size?: ButtonProps['size'];
  /** Adds a button that saves the share image. */
  download?: boolean;
}

/** Every way to share, out in the open. */
export default function RecapShare(props: Props) {
  const { profile, archetype } = props.recap;
  const url = getRecapShareUrl(profile.handle);
  const responsiveSize = useMatches({ base: 'md', md: 'lg' });
  const size = props.size ?? responsiveSize;

  return (
    <Group gap="xs" justify="center">
      <Button
        component="a"
        href={getRecapBlueskyHref({
          url,
          possessive: props.isOwner
            ? 'My'
            : getSubject(profile, false).possessive,
          archetype: archetype ? ARCHETYPES[archetype].label : undefined,
        })}
        target="_blank"
        rel="noopener noreferrer"
        size={size}
        color={BLUESKY_BLUE}
        leftSection={<FaBluesky />}
        className={shellClasses.press}
      >
        Share on Bluesky
      </Button>
      <CopyButton value={url}>
        {({ copied, copy }) => (
          <Button
            onClick={copy}
            size={size}
            variant="default"
            leftSection={copied ? <BiCheck /> : <TbLink />}
            className={shellClasses.press}
          >
            {copied ? 'Link copied' : 'Copy link'}
          </Button>
        )}
      </CopyButton>
      {props.download && <RecapDownload handle={profile.handle} size={size} />}
    </Group>
  );
}
