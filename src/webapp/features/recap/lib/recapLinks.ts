import { getAppOrigin } from '@/lib/utils/link';

export const RECAP_PATH = '/semble-recap-2026';
export const NETWORK_RECAP_PATH = `${RECAP_PATH}/network`;

export const getRecapHref = (handle: string) => `${RECAP_PATH}/${handle}`;

export const getRecapStoryHref = (handle: string) =>
  `${getRecapHref(handle)}/story`;

export const getRecapImageHref = (handle: string) =>
  `${getRecapHref(handle)}/opengraph-image`;

export const getRecapShareUrl = (handle: string, origin = getAppOrigin()) =>
  `${origin}${getRecapHref(handle)}`;

/** A Bluesky compose intent linking the recap, which embeds its OG image */
export function getRecapBlueskyHref(opts: {
  url: string;
  /** "My" or "Ana’s" */
  possessive: string;
  archetype?: string;
}) {
  const title = `${opts.possessive} 2026 on Semble`;
  const text = `${opts.archetype ? `${title}: ${opts.archetype}` : title}\n\n${opts.url}`;
  return `https://bsky.app/intent/compose?text=${encodeURIComponent(text)}`;
}
