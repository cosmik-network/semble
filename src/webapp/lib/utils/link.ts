export const getDomain = (url: string) => {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
};

// The input as an http(s) link, with https:// added to a bare domain like
// example.com/post. Null for anything else, e.g. search words.
export function toLink(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;
  const hasScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed);
  // Another scheme (mailto:, javascript:) or an email address isn't a page
  if (
    !hasScheme &&
    (/^[a-z][a-z\d+.-]*:\D/i.test(trimmed) || /^[^/]*@/.test(trimmed))
  )
    return null;
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(candidate);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    if (!hasScheme && !/\.[a-z]{2,}$/i.test(url.hostname)) return null;
    return candidate;
  } catch {
    return null;
  }
}

// Like toLink, but keeps valid URLs with other schemes, e.g. at://
export function parseUrlInput(input: string): string | null {
  const link = toLink(input);
  if (link) return link;
  const trimmed = input.trim();
  return URL.canParse(trimmed) ? trimmed : null;
}

// Formats a URL for display: drops the scheme and any "www.", always keeps the whole
// domain, and cuts off a long path with a "…". Defaults to showing the full URL.
export const getDisplayUrl = (url: string, maxPathLength = Infinity) => {
  try {
    const urlp = new URL(url);
    if (urlp.protocol !== 'http:' && urlp.protocol !== 'https:') return url;

    const host = urlp.host.replace(/^www\./, '');
    const path =
      (urlp.pathname === '/' ? '' : urlp.pathname) + urlp.search + urlp.hash;

    if (path.length > maxPathLength) {
      return host + path.slice(0, maxPathLength) + '…';
    }
    return host + path;
  } catch {
    return url;
  }
};

// Escapes only the characters that break a query-string value so `?id=<url>`
// stays readable in the address bar. `%` must go first.
export const encodeUrlParam = (url: string) =>
  url.replace(/[%#&+]/g, (c) => encodeURIComponent(c));

// ref records where the visit came from for analytics (entry_source)
export const getCollectionHref = (
  handle: string,
  rkey: string,
  opts?: { ref?: string },
) =>
  `/profile/${handle}/collections/${rkey}${opts?.ref ? `?ref=${opts.ref}` : ''}`;

// `id` goes last since it is the only value that can contain a query string
export const getSembleHref = (
  url: string,
  // ref records where the visit came from for analytics (entry_source)
  opts?: { viaCardId?: string; sembleTab?: string; ref?: string },
) => {
  const parts: string[] = [];
  if (opts?.viaCardId) parts.push(`viaCardId=${opts.viaCardId}`);
  if (opts?.sembleTab) parts.push(`sembleTab=${opts.sembleTab}`);
  if (opts?.ref) parts.push(`ref=${opts.ref}`);
  parts.push(`id=${encodeUrlParam(url)}`);
  return `/url?${parts.join('&')}`;
};

// The dedicated annotation page — the passage's own semble-style page,
// addressed by its stable content ID (see computeAnnotationCID)
export const getAnnotationHref = (
  cid: string,
  opts?: { viaCardId?: string; annotationTab?: string; ref?: string },
) => {
  const parts: string[] = [];
  if (opts?.viaCardId) parts.push(`viaCardId=${opts.viaCardId}`);
  if (opts?.annotationTab) parts.push(`annotationTab=${opts.annotationTab}`);
  if (opts?.ref) parts.push(`ref=${opts.ref}`);
  return `/annotation/${cid}${parts.length > 0 ? `?${parts.join('&')}` : ''}`;
};

// Rebuilds a semble page query string from already-decoded params without
// re-encoding anything but the `id` url
export const buildSembleQuery = (
  params: URLSearchParams,
  opts?: { omit?: string | string[]; set?: Record<string, string> },
) => {
  const parts: string[] = [];
  const pending = { ...(opts?.set ?? {}) };
  const omit = [opts?.omit ?? []].flat();
  params.forEach((value, key) => {
    if (omit.includes(key)) return;
    if (key in pending) {
      parts.push(`${key}=${pending[key]}`);
      delete pending[key];
      return;
    }
    parts.push(`${key}=${key === 'id' ? encodeUrlParam(value) : value}`);
  });
  for (const [key, value] of Object.entries(pending)) {
    parts.push(`${key}=${value}`);
  }
  return `?${parts.join('&')}`;
};

export const getUrlFromSlug = (slug: string[]) => {
  const decoded = slug.map(decodeURIComponent);
  const url = decoded.join('/');

  // only normalize if the scheme has a single slash after it (i.e. malformed)
  const normalizedUrl = /^([a-zA-Z]+:)\/[^/]/.test(url)
    ? url.replace(/^([a-zA-Z]+:)\//, '$1//')
    : url;

  return normalizedUrl;
};

export const getAppOrigin = () => {
  // Use the configured app URL if available, otherwise fall back to current origin
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (appUrl) {
    try {
      return new URL(appUrl).origin;
    } catch {
      // invalid app URL, fall back to current origin
    }
  }
  return window.location.origin;
};

export const isSembleUrl = (url: string): boolean => {
  // Relative paths are always local to the app
  if (url.startsWith('/')) return true;
  try {
    const parsedUrl = new URL(url);
    return parsedUrl.origin === getAppOrigin();
  } catch {
    return false;
  }
};

// Extra leading slashes are from app URLs configured with a trailing slash
const COLLECTION_PAGE_PATH = /^\/+profile\/([^/]+)\/collections\/([^/]+)\/?$/;

// What connections to a collection name it by
export const getCollectionPageUrl = (
  collection: { handle: string; rkey: string },
  origin = getAppOrigin(),
) => `${origin}/profile/${collection.handle}/collections/${collection.rkey}`;

// On any host, as the same collection's page may be named on another
export const parseCollectionPage = (url: string) => {
  let pathname: string;
  try {
    pathname = url.startsWith('/') ? url : new URL(url).pathname;
  } catch {
    return null;
  }
  const match = COLLECTION_PAGE_PATH.exec(pathname);
  return match ? { handle: match[1], rkey: match[2] } : null;
};

export const isCollectionPage = (url: string) =>
  isSembleUrl(url) && !!parseCollectionPage(url);

const ANNOTATION_PAGE_PATH = /^\/+annotation\/([^/?#]+)\/?$/;

// What the canvas names an annotation by
export const getAnnotationPageUrl = (cid: string, origin = getAppOrigin()) =>
  `${origin}/annotation/${cid}`;

// On any host, like parseCollectionPage
export const parseAnnotationPage = (url: string) => {
  let pathname: string;
  try {
    pathname = url.startsWith('/') ? url : new URL(url).pathname;
  } catch {
    return null;
  }
  const match = ANNOTATION_PAGE_PATH.exec(pathname);
  return match ? { cid: match[1] } : null;
};

export const isAnnotationPage = (url: string) =>
  isSembleUrl(url) && !!parseAnnotationPage(url);

export const isProfilePage = (url: string) => {
  try {
    if (!isSembleUrl(url)) return false;
    const pathname = url.startsWith('/') ? url : new URL(url).pathname;
    // matches /profile/:handle and any subroutes (e.g. /profile/:handle/likes)
    const pattern = /^\/profile\/[^/]+/;
    return pattern.test(pathname);
  } catch {
    // invalid URL
    return false;
  }
};

export enum SupportedPlatform {
  BLUESKY_POST = 'bluesky post',
  BLACKSKY_POST = 'blacksky post',
  WITCHSKY_POST = 'witchsky post',
  MU_POST = 'mu post',
  SEMBLE_COLLECTION = 'semble collection',
  SEMBLE_PROFILE = 'semble profile',
  SPOTIFY = 'spotify',
  PLYRFM_TRACK = 'plyr.fm',
  YOUTUBE_VIDEO = 'youtube video',
  BANDCAMP_ALBUM = 'bandcamp album',
  BANDCAMP_TRACK = 'bandcamp track',
  SOUNDCLOUD_TRACK = 'soundcloud track',
  SOUNDCLOUD_SET = 'soundcloud set',
  DEFAULT = 'default',
}

/** Bluesky and the clients that share its post URLs: https://<host>/profile/<handle>/post/<id> */
const BLUESKY_CLIENTS = [
  { host: 'bsky.app', type: SupportedPlatform.BLUESKY_POST, name: 'Bluesky' },
  {
    host: 'blacksky.community',
    type: SupportedPlatform.BLACKSKY_POST,
    name: 'Blacksky',
  },
  {
    host: 'witchsky.app',
    type: SupportedPlatform.WITCHSKY_POST,
    name: 'Witchsky',
  },
  { host: 'mu.social', type: SupportedPlatform.MU_POST, name: 'mu' },
] as const;

export const getBlueskyClient = (url: string) => {
  try {
    const { hostname } = new URL(url);
    return BLUESKY_CLIENTS.find((client) => client.host === hostname);
  } catch {
    return undefined;
  }
};

export const isBlueskyClientPost = (platform: SupportedPlatform) =>
  BLUESKY_CLIENTS.some((client) => client.type === platform);

type PlatformData =
  | {
      type: SupportedPlatform.SEMBLE_COLLECTION;
      url: string;
      handle: string;
      rkey: string;
    }
  | {
      type: SupportedPlatform.SEMBLE_PROFILE;
      url: string;
      handle: string;
    }
  | {
      type: Exclude<
        SupportedPlatform,
        SupportedPlatform.SEMBLE_COLLECTION | SupportedPlatform.SEMBLE_PROFILE
      >;
      url: string;
    };

export const detectUrlPlatform = (url: string): PlatformData => {
  const collectionPage = isSembleUrl(url) && parseCollectionPage(url);
  if (collectionPage) {
    return {
      type: SupportedPlatform.SEMBLE_COLLECTION,
      url,
      ...collectionPage,
    };
  }

  if (isProfilePage(url)) {
    try {
      const pathname = url.startsWith('/') ? url : new URL(url).pathname;
      const pathParts = pathname.split('/').filter(Boolean);
      // expected format: profile/:handle or profile/:handle/:subroute
      const handle = pathParts[1];
      return { type: SupportedPlatform.SEMBLE_PROFILE, url, handle };
    } catch {
      return { type: SupportedPlatform.DEFAULT, url };
    }
  }

  try {
    const parsedUrl = new URL(url);

    // posts on bluesky and its clients
    const blueskyClient = getBlueskyClient(url);
    if (blueskyClient && parsedUrl.pathname.includes('/post/')) {
      return { type: blueskyClient.type, url };
    }

    // youtube
    if (parsedUrl.hostname === 'youtu.be') {
      const videoId = parsedUrl.pathname.split('/')[1];
      const t = parsedUrl.searchParams.get('t') ?? '0';
      const seek = encodeURIComponent(t.replace(/s$/, ''));

      if (videoId) {
        return {
          type: SupportedPlatform.YOUTUBE_VIDEO,
          url: `https://www.youtube.com/embed/${videoId}?start=${seek}`,
        };
      }
    }

    // youtube
    if (
      parsedUrl.hostname === 'www.youtube.com' ||
      parsedUrl.hostname === 'youtube.com' ||
      parsedUrl.hostname === 'm.youtube.com' ||
      parsedUrl.hostname === 'music.youtube.com'
    ) {
      const [__, page, shortOrLiveVideoId] = parsedUrl.pathname.split('/');

      const isShorts = page === 'shorts';
      const isLive = page === 'live';
      const videoId =
        isShorts || isLive
          ? shortOrLiveVideoId
          : (parsedUrl.searchParams.get('v') as string);
      const t = parsedUrl.searchParams.get('t') ?? '0';
      const seek = encodeURIComponent(t.replace(/s$/, ''));

      return {
        type: SupportedPlatform.YOUTUBE_VIDEO,
        url: `https://www.youtube.com/embed/${videoId}?start=${seek}`,
      };
    }

    // spotify
    if (parsedUrl.hostname === 'open.spotify.com') {
      const [__, typeOrLocale, idOrType, id] = parsedUrl.pathname.split('/');

      if (typeOrLocale === 'album' || idOrType === 'album') {
        return {
          type: SupportedPlatform.SPOTIFY,
          url: `https://open.spotify.com/embed/album/${id ?? idOrType}`,
        };
      }
      if (typeOrLocale === 'track' || idOrType === 'track') {
        return {
          type: SupportedPlatform.SPOTIFY,
          url: `https://open.spotify.com/embed/track/${id ?? idOrType}`,
        };
      }
      if (typeOrLocale === 'episode' || idOrType === 'episode') {
        return {
          type: SupportedPlatform.SPOTIFY,
          url: `https://open.spotify.com/embed/episode/${id ?? idOrType}`,
        };
      }
      if (typeOrLocale === 'show' || idOrType === 'show') {
        return {
          type: SupportedPlatform.SPOTIFY,
          url: `https://open.spotify.com/embed/show/${id ?? idOrType}`,
        };
      }
    }

    // plyr.fm
    if (
      parsedUrl.hostname === 'plyr.fm' ||
      parsedUrl.hostname === 'www.plyr.fm'
    ) {
      const [__, type, id] = parsedUrl.pathname.split('/');

      if (type === 'track' && id) {
        return {
          type: SupportedPlatform.PLYRFM_TRACK,
          url: `https://plyr.fm/embed/track/${id}`,
        };
      }
    }

    // bandcamp
    const bandcampRegex = /^[a-z\d][a-z\d-]{2,}[a-z\d]\.bandcamp\.com$/i;
    if (bandcampRegex.test(parsedUrl.hostname)) {
      const pathComponents = parsedUrl.pathname.split('/');
      switch (pathComponents[1]) {
        case 'album':
          return {
            type: SupportedPlatform.BANDCAMP_ALBUM,
            url: `https://bandcamp.com/EmbeddedPlayer/url=${encodeURIComponent(
              parsedUrl.href,
            )}/size=medium/minimal=true/transparent=true/`,
          };
        case 'track':
          return {
            type: SupportedPlatform.BANDCAMP_TRACK,
            url: `https://bandcamp.com/EmbeddedPlayer/url=${encodeURIComponent(
              parsedUrl.href,
            )}/size=medium/minimal=true/transparent=true/`,
          };
      }
    }

    // soundcloud
    if (
      parsedUrl.hostname === 'soundcloud.com' ||
      parsedUrl.hostname === 'www.soundcloud.com'
    ) {
      const [, user, trackOrSets, set] = parsedUrl.pathname.split('/');

      if (user && trackOrSets) {
        if (trackOrSets === 'sets' && set) {
          return {
            type: SupportedPlatform.SOUNDCLOUD_SET,
            url: `https://w.soundcloud.com/player/?url=${url}&auto_play=false&visual=false&hide_related=true`,
          };
        }

        return {
          type: SupportedPlatform.SOUNDCLOUD_TRACK,
          url: `https://w.soundcloud.com/player/?url=${url}&auto_play=false&visual=false&hide_related=true`,
        };
      }
    }

    return { type: SupportedPlatform.DEFAULT, url }; // no supported service detected
  } catch (e) {
    // invalid url
    return { type: SupportedPlatform.DEFAULT, url };
  }
};
