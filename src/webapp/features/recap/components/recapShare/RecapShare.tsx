import {
  Button,
  type ButtonProps,
  CopyButton,
  Group,
  useMatches,
} from '@mantine/core';
import { BiCheck } from 'react-icons/bi';
import { FaBluesky } from 'react-icons/fa6';
import { MdIosShare } from 'react-icons/md';
import { ARCHETYPES } from '../../lib/archetypes';
import { getRecapBlueskyHref, getRecapShareUrl } from '../../lib/recapLinks';
import { getSubject } from '../../lib/recapText';
import type { RecapPartProps } from '../../lib/recapView';
import shellClasses from '../recapShell/RecapShell.module.css';

const BLUESKY_BLUE = '#0085ff';

interface Props extends RecapPartProps {
  /** Defaults to md, or lg on wider screens. */
  size?: ButtonProps['size'];
}

/** Both ways to share, out in the open. */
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
            // The phone's own share sheet where there is one, or else the link
            onClick={() => {
              if (navigator.share) navigator.share({ url }).catch(() => {});
              else copy();
            }}
            size={size}
            variant="default"
            leftSection={copied ? <BiCheck /> : <MdIosShare />}
            className={shellClasses.press}
          >
            {copied ? 'Link copied' : 'Share'}
          </Button>
        )}
      </CopyButton>
    </Group>
  );
}
