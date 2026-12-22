import { extractTags, normalizeTag } from '@semble/types';
import { getAppOrigin, getCollectionHref } from '@/lib/utils/link';

export const PICKS_OF_2026_TAG = 'PicksOf2026';

export const PICKS_OF_2026_PATH = '/explore/picks-of-2026';

export const PICKS_OF_2026_DISMISSED_COOKIE = 'picks-of-2026-dismissed-home';

export const isPicksOf2026Tag = (tag: string) =>
  normalizeTag(tag) === normalizeTag(PICKS_OF_2026_TAG);

export const isPicksOf2026Collection = (description?: string) =>
  !!description &&
  extractTags(description).includes(normalizeTag(PICKS_OF_2026_TAG));

/** Left out when it is only the tag, which "Make yours" fills in for everyone */
export const getPicksOf2026Description = (description?: string) =>
  description && isPicksOf2026Tag(description.trim()) ? undefined : description;

/** The tag goes in the text so Bluesky makes it a hashtag of its own */
export function getPicksOf2026BlueskyHref(opts: {
  handle: string;
  rkey: string;
  /** "My" or "Ana’s" */
  possessive: string;
}) {
  const url = `${getAppOrigin()}${getCollectionHref(opts.handle, opts.rkey)}`;
  const text = `${opts.possessive} Picks of 2026 on Semble #${PICKS_OF_2026_TAG}\n\n${url}`;
  return `https://bsky.app/intent/compose?text=${encodeURIComponent(text)}`;
}
