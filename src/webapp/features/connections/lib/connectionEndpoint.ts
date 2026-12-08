import type { ConnectionEndpointView, UrlView } from '@semble/types';

/**
 * One end of a connection: a URL, or a card id (annotation cards connect by
 * their card id). Mirrors the wire contract's sourceType/sourceValue pair.
 */
export type ConnectionEndpoint =
  | { type: 'URL'; value: string }
  | { type: 'CARD'; value: string };

/**
 * A connection endpoint as read back from the API: a URL view (payloads that
 * predate typed endpoints) or the URL/CARD union the connection endpoints
 * return.
 */
export type ConnectionEndpointDisplay = UrlView | ConnectionEndpointView;

export const urlEndpoint = (value: string): ConnectionEndpoint => ({
  type: 'URL',
  value,
});

export const cardEndpoint = (value: string): ConnectionEndpoint => ({
  type: 'CARD',
  value,
});

/** The endpoint's URL when it is one; CARD endpoints have no URL here */
export const endpointUrl = (
  endpoint: ConnectionEndpoint,
): string | undefined => (endpoint.type === 'URL' ? endpoint.value : undefined);

/**
 * The URL an endpoint anchors to: the URL itself, or — for a CARD endpoint —
 * the annotation card's URL. Annotations anchor to their page, so a
 * connection's edge attaches at that URL.
 */
export const endpointAnchorUrl = (endpoint: ConnectionEndpointView): string =>
  endpoint.type === 'URL' ? endpoint.url : endpoint.card.url;
