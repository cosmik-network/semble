# sdk-v0.1.0 - 2026-12-10

This release introduces annotations: a passage on a page, identified by a W3C text quote selector, saved as a card in its own right. Annotations can be saved, noted, collected, connected, searched, tagged and fed — everything URL cards can do.

The minor-version bump marks a breaking release. Card lists, search results and connection responses now return type-tagged unions (a `type: 'URL' | 'ANNOTATION'` discriminant on cards, `type: 'URL' | 'CARD'` on connection endpoints), one SDK method was renamed, and two search responses renamed their result field. Details under "Modified types" below.

A passage is identified by its URL plus the exact text of its selector, compared after whitespace normalization (runs of whitespace collapse to one space, ends trimmed). Every passage also has a stable content ID (`cid`), computable offline with `computeAnnotationCID(url, exact)`.

## New endpoints

### Cards (`cards` contract)

- `addAnnotationToLibrary` (`POST /network.cosmik.card.addAnnotation`): saves a passage annotation. Requires authentication. Body: `AddAnnotationToLibraryRequest` (`url`, `selectors: TextQuoteSelector[]` 1–4, optional `note`, `collectionIds`, `viaCardId`). Returns `AddAnnotationToLibraryResponse` (`annotationCardId`, `annotationCid`). The source URL is saved to your library if it isn't already.
- `annotationCardAssociations` (`POST /network.cosmik.card.updateAnnotationAssociations`): adds/removes an annotation card to/from collections and sets or clears its note. Body: `UpdateAnnotationCardAssociationsRequest` (`cardId`, optional `note` — omit to leave unchanged, empty string clears — `addToCollections`, `removeFromCollections`, `viaCardId`).
- `annotationLibraryStatus` (`GET /network.cosmik.card.getAnnotationLibraryStatus`): whether you already saved a passage. Requires authentication. Query: `GetAnnotationStatusForMyLibraryParams` (`url`, `exact`). Returns `GetAnnotationStatusForMyLibraryResponse`: your `card` and `collections` when saved, and `isConnected` — whether you have a connection with a passage-matching card as an endpoint.
- `annotationsForUrl` (`GET /network.cosmik.card.getAnnotationsForUrl`): paginated list of annotations on a URL, one entry per unique passage (not per card). Authentication is optional. Query: `GetAnnotationsForUrlParams` (`url`, optional `authorIds`, `page`, `limit`). Passages keep entity-level counts across all authors even when filtered. Returns `GetAnnotationsForUrlResponse` (`annotations: AnnotationView[]`).
- `getAnnotation` (`GET /network.cosmik.card.getAnnotation`): one passage's annotation view plus its stats. Authentication is optional. Query: `GetAnnotationParams` — either `cid`, or both `url` and `exact`. Returns `GetAnnotationResponse` (`annotation: AnnotationCard`, `cid`, `exact` echoed when resolved by cid, `collectionCount`, `noteCount`). The view and stats are omitted when no card matches.
- `notesForAnnotation` (`GET /network.cosmik.card.getNotesForAnnotation`): notes of all annotation cards matching a passage. Authentication is optional. Query: `GetNotesForAnnotationParams` (`url`, `exact`). Returns `GetNotesForAnnotationResponse` (`notes` with `id`, `note`, `author`, timestamps, optional published `uri`).
- `librariesForAnnotation` (`GET /network.cosmik.card.getLibrariesForAnnotation`): users who saved a passage, with their annotation card. Authentication is optional. Query: `GetLibrariesForAnnotationParams` (`url`, `exact`). Returns `GetLibrariesForAnnotationResponse` (`libraries: { user, card }[]`).

### Collections (`collections` contract)

- `collectionsForAnnotation` (`GET /network.cosmik.collection.getForAnnotation`): collections containing any passage-matching annotation card. Authentication is optional. Query: `GetCollectionsForAnnotationParams` (`url`, `exact`). Returns `GetCollectionsForAnnotationResponse` (`collections: Collection[]`).

### Connections (`connections` contract)

- `connectionsForAnnotation` (`GET /network.cosmik.connection.getForAnnotation`): connections where a passage-matching annotation card is an endpoint. Authentication is optional. Query: `GetConnectionsForAnnotationParams` (`url`, `exact`, optional `direction` — forward means the annotation card is the source — and `connectionTypes`). Returns `GetConnectionsForAnnotationResponse`; the matching annotation card is normalized to always be the source endpoint.

## New shared types

- `TextQuoteSelector` (`type: 'TextQuoteSelector'`, `exact`, optional `prefix`, `suffix`).
- `AnnotationCard`: an annotation card — `id`, `type: 'ANNOTATION'`, `url`, `cid`, `selectors`, optional `note` and `uri`, entity-level `libraryCount` and `connectionCount`, `author`, timestamps.
- `AnnotationView`: a passage-level view — one entry per unique annotation. `annotationCards` holds a capped, notes-first preview of who saved it; `libraryCount` stays the true total.
- `CardItem`: discriminated union of `UrlCard` and `AnnotationCard` on `type`, with type guards `isUrlCard` / `isAnnotationCard`. Returned by every card list.
- `ConnectionEndpointView`: discriminated union on `type` — `UrlConnectionEndpoint` (`'URL'`) or `CardConnectionEndpoint` (`'CARD'`, carrying the annotation card in full), with guards `isUrlEndpoint` / `isCardEndpoint`. `ConnectionWithEndpoints` and `ConnectionWithEndpointsAndCurator` use it for `source` and `target`.
- Search result views: `CardSearchResultView` — `UrlSearchResultView` (`cardType: 'URL'`) or `AnnotationSearchResultView` (`cardType: 'ANNOTATION'` plus `similarity`) — and `CardTypeFilter`.
- Annotation identity helpers: `computeAnnotationCID(url, exact)`, `normalizeQuotedText`, `annotationPassageKey`, `canonicalizeAnnotationUrl`. `computeAnnotationCID` is synchronous and dependency-free, so clients can build `/annotation/{cid}` links without a server round-trip.
- Request/response types for every new endpoint above.

## Modified types

These are the breaking changes. Wire formats that only gained optional fields keep working; code compiled against the old types will not.

- `UrlCard` — added optional `connectionCount`, same value as `urlConnectionCount` which it supersedes.
- Cards in list responses are now `CardItem` (`UrlCard | AnnotationCard`) instead of `UrlCard`. Narrow with `card.type === 'URL'` (or `isUrlCard`) to reach URL-only fields like `cardContent` and `urlLibraryCount`.
- `connectionsForUrl` response, `connectionsByUser` response and feed connection items — `source` and `target` are now `ConnectionEndpointView` unions tagged with `type: 'URL' | 'CARD'` instead of plain URL metadata, and carry the curator. Check `endpoint.type` before reading URL fields.
- `searchCards` and `semantic` responses — `urls: UrlView[]` renamed to `results: CardSearchResultView[]`.
- `similarUrls` response — same rename to `results: CardSearchResultView[]`.
- `NotificationItem` — connection items use the new endpoint unions; `card` fields are `UrlCard | AnnotationCard`; `MentionNotificationItem.card` likewise.
- New `NotificationType` values: `USER_CONNECTED_YOUR_ANNOTATION`, `USER_ANNOTATED_YOUR_URL`, `SUBSCRIBED_USER_ANNOTATED_URL`. `AnnotationBatchNotificationItem` covers the latter two — annotations by one actor on one URL batch into a single notification. `MentionSource` gained `ANNOTATION`: @mentions in annotation notes now notify.
- `UrlAggregateStats` — added `annotationCount` (unique passages on the URL; many users saving the same passage count once). Returned by `urlMetadata` with `includeStats` and by `batchUrlStats`.
- `User` — added optional `annotationCardCount`.
- `ActivityType` / `FeedItem` — added `USER_ANNOTATED_URL`; a batched feed item whose `annotations` array holds the actor's annotations on one URL. `CardCollectedFeedItem.card` is now `UrlCard | AnnotationCard`.

## Modified endpoints

- `myUrlCards` is renamed `myCards` (path unchanged, `GET /network.cosmik.card.listMine`). New optional `cardTypes` (`'URL'`, `'ANNOTATION'`, or both, as a comma-separated string or array) — omitted it defaults to URL only, so existing requests return what they did before. `searchText` now also matches annotation notes and highlighted passages.
- `cardsByUser` (`GET /network.cosmik.card.listByUser`) — same new `cardTypes` filter and widened `searchText`.
- `searchCards` (`GET /network.cosmik.card.search`) — new optional `cardType` (`'URL'`, `'ANNOTATION'`, or `'ALL'`, the default, which blends both). Full-text search now covers annotation notes, highlighted passages and their URLs.
- `semantic` and `similarUrls` — new optional `cardType` restricts results to one card type.
- `connectionsForUrl` (`GET /network.cosmik.connection.getForUrl`) — now also returns connections where an annotation card on the URL is an endpoint. New optional `anchorType` (`'URL'` = direct URL endpoints only, `'ANNOTATION'` = annotation-card endpoints only, omitted = both).
- `collectionById` and `getByAtUri` — new optional `cardTypes`; the `urlCards` field (name kept for wire compatibility) now returns both card types as `CardItem`s.
- `taggedItems` — tagged cards can now be annotation cards (via a tagged annotation note); `cards` and blended `items` hold `CardItem`s.
- Feed endpoints (`globalFeed`, `followingFeed`, `bskyFollowingFeed`) — `activityTypes` and `actorIds` now accept a single value as well as an array, and the feed can return `USER_ANNOTATED_URL` items.
- `myNotifications` — can return the three new notification types.

## Not in the SDK

A new `canvases` contract (create, list, open, save, share and delete tldraw boards) exists in the API but is internal-only and excluded from the SDK client. Its shared types (`CanvasRecord`, `CanvasDocument`, and friends) ship in `@semble/types`.

# sdk-v0.0.12 - 2026-11-02

This release adds an endpoint that returns Semble stats for many URLs in one request. It also changes how some URL counts are calculated, so a few existing endpoints may now return different numbers.

## New endpoints

### Cards (`cards` contract)

- `batchUrlStats` (`POST /network.cosmik.card.getUrlStats`): Semble stats for up to 100 URLs, without fetching URL metadata. Authentication is optional. Body: `GetBatchUrlStatsRequest` (`urls: string[]`, 1 to 100 URLs, each at most 2048 characters). Returns `GetBatchUrlStatsResponse` (`urls: UrlStatsItem[]`).
  - Each `UrlStatsItem` has:
    - `url`: exactly as you sent it.
    - `stats`: a `UrlAggregateStats`, the same shape as `stats` from `urlMetadata`. It contains `libraryCount`, `noteCount`, `collectionCount`, and `connections` split into `all`, `incoming` and `outgoing`, each with a `total` and per-type counts.
    - `urlInLibrary` and `urlIsConnected`: set only for authenticated requests.
  - Results are in request order with duplicates removed. Invalid URLs are left out of the results instead of failing the request. URLs with no Semble activity are returned with zero counts.
  - Returns 400 if `urls` is empty, has more than 100 entries, or contains a URL longer than 2048 characters.

New shared types: `GetBatchUrlStatsRequest`, `GetBatchUrlStatsResponse`, `UrlStatsItem`. New constant: `MAX_BATCH_URL_STATS` (100).

## Modified endpoints

No request or response types have changed. These endpoints may return different values than before:

- `urlMetadata` (`GET /network.cosmik.card.getUrlMetadata`) with `includeStats`: `stats.noteCount` now counts notes whose URL matches the requested URL. This is the same count as `noteCardsForUrl` returns, so the two now agree.
- `recommended` (`GET /network.cosmik.search.getRecommended`): ranking now counts only connections between two URLs. Connections between a URL and a card no longer count. The `urlCardWeight` weight now applies to the number of distinct users who saved the URL. Result order may change.
- Endpoints that return `urlInLibrary` or `urlIsConnected` for an authenticated caller now return `false` where they sometimes left the field out before. This affects some feed and recommendation responses. Unauthenticated responses still leave both fields out.

# sdk-v0.0.11 - 2026-10-30

This release adds #tag endpoints, adds three recommendation endpoints to the SDK, and adds a new notification type for @mentions.

Tags are written inline as `#tag` in note cards, connection notes and collection descriptions. They are matched case-insensitively.

## New endpoints

### Tags (`tags` contract)

- `getTags` (`GET /network.cosmik.tag.list`): recently used tags, intended for autocomplete. Authentication is optional. Query: `GetTagsParams` (optional `q`, `limit`, default 20, max 50). Returns `GetTagsResponse` (`tags: TagSummary[]`, most recently used first).
  - With `q`, returns tags from recent activity across Semble that start with `q`. A leading `#` is ignored.
  - Without `q`, returns the authenticated user's own recent tags. Unauthenticated requests without `q` return an empty list.
- `taggedItems` (`GET /network.cosmik.tag.getItems`): paginated list, newest first, of items whose note or description contains the given tag. Authentication is optional. Query: `GetTaggedItemsParams` (`tag`, optional `itemType: 'card' | 'connection' | 'collection'`, `user` as a DID or handle, `page`, `limit`, default 20, max 100). Returns `GetTaggedItemsResponse`.
  - Without `itemType`, `items` holds one list mixing all three types, newest first, as a `TaggedItem` union keyed on `type`.
  - With `itemType`, the response echoes `itemType` and fills exactly one of `cards`, `connections` or `collections`. `items` is omitted.
  - `user` limits results to that account's items.
  - Returns 400 if `tag` is missing or empty, or if `user` is malformed or cannot be resolved.

New shared types: `GetTagsParams`, `GetTagsResponse`, `TagSummary` (`tag`, `lastUsed`), `GetTaggedItemsParams`, `GetTaggedItemsResponse`, `TaggedItem`, `TaggedItemType`.

### Recommendations (`search` contract)

These endpoints already existed but were not part of the SDK until now.

- `recommended` (`GET /network.cosmik.search.getRecommended`): URLs recommended for a set of query strings. Authentication is optional. Query: `RecommendedUrlsParams` (optional `queries`, `page`, `limit`, default 10, max 100, `urlType`, and ranking weight overrides `urlCardWeight`, `noteWeight`, `collectionWeight`, `connectionWeight`, `randomness`). Returns `RecommendedUrlsResponse` (`urls: UrlView[]`, `queries`, `pagination`).
  - Each query's matches are ranked separately by network activity, then interleaved so that no single query dominates. URLs the authenticated user has already saved are excluded.
  - Without `queries`, the server picks queries from the authenticated user's recent cards (falling back to their profile bio), or from the global feed when unauthenticated. The response returns the `queries` it used. Pass them back when requesting later pages to keep the same result set.
- `recommendedUsers` (`GET /network.cosmik.search.getRecommendedUsers`): users recommended for a set of URLs. These are users who saved or connected those URLs, plus Semble users you follow on Bluesky. Users you already follow are excluded. Requires authentication. Query: `RecommendedUsersParams` (`urls`, required, one or more). Returns `RecommendedUsersResponse` (`users: RecommendedUser[]`, up to 40, and `bskyFollowedSembleUserCount`). `RecommendedUser` is `User` plus `followsOnBsky: boolean`. Returns 400 if `urls` is missing.
- `recommendedCollections` (`GET /network.cosmik.search.getRecommendedCollections`): collections containing any of the given URLs, ranked by card count, followers, how recently they were updated, and whether you follow the author on Bluesky. Authentication is optional. Query: `RecommendedCollectionsParams` (optional `urls`). Returns `RecommendedCollectionsResponse` (`collections: RecommendedCollection[]`, up to 20). `RecommendedCollection` is `Collection` plus `authorFollowedOnBsky: boolean`.
  - Authenticated callers must pass at least one URL, or the request returns 400.
  - Unauthenticated callers may omit `urls`. The server then picks URLs from the global feed, and `authorFollowedOnBsky` is always `false`.

For `urls` and `queries`, repeat the query parameter to pass several values.

New shared types: `RecommendedUrlsParams`, `RecommendedUrlsResponse`, `RecommendedUsersParams`, `RecommendedUsersResponse`, `RecommendedUser`, `RecommendedCollectionsParams`, `RecommendedCollectionsResponse`, `RecommendedCollection`.

## Modified types

- `NotificationType` has a new value, `USER_MENTIONED_YOU`. It is sent when someone @mentions your handle in a note card, connection note or collection description.
- `NotificationItem` has a new union member, `MentionNotificationItem`. Its `mentionSource` field (`'NOTE' | 'CONNECTION' | 'COLLECTION'`) says which kind of item contains the mention. Exactly one matching field is set: `card` for `NOTE`, `connection` for `CONNECTION`, or `mentionCollection` for `COLLECTION`.

  This only adds a type, so existing code keeps compiling. Any exhaustive `switch` over `NotificationType` or `NotificationItem` will need a case for the new value.

New shared types: `MentionNotificationItem`, `MentionSource`.

## Modified endpoints

- `myNotifications` (`GET /network.cosmik.notification.list`) can now return `USER_MENTIONED_YOU` items.

# sdk-v0.0.10 - 2026-08-26

No new or removed endpoints. This release makes one endpoint usable without authentication and lets it target any account.

## Modified endpoints

- `bskyFollowingFeed` (`GET /network.cosmik.feed.getBskyFollowing`) — authentication is now optional, and the feed can be fetched for any account rather than only your own.

  Pass the new optional `identifier` (a DID or handle) to get the feed of Semble users that account follows on Bluesky. Omit it and the feed defaults to the authenticated user, exactly as before — existing authenticated calls are unaffected.

  A request with neither authentication nor `identifier` returns 400, as does an `identifier` that is malformed or cannot be resolved. Previously an unauthenticated request returned 401.

  When you are authenticated and also pass `identifier`, the feed is that account's follows seen through your eyes: viewer-specific fields (`urlInLibrary`, `urlIsConnected`, collection `isFollowing`) still reflect you, not the account named by `identifier`. Unauthenticated requests omit those fields.

## Modified types

- `GetBskyFollowingFeedParams` — added optional `identifier: string`. This is a widening, so existing code keeps compiling.

# sdk-v0.0.9 - 2026-08-26

## New endpoints

- `recommendedCollectionsForUrl` (`GET /network.cosmik.collection.getRecommendedForUrl`) — recommends which collections to save a URL to, based on semantic similarity. Returns two sets in one response: `myCollections`, the authenticated user's own collections that contain URLs similar to the given URL, and `openCollections`, open collections from across the network that do the same, excluding the user's own. Each set is ranked by how many similar URLs the collection contains, and `limit` applies to each set independently. Requires authentication. Query: `GetRecommendedCollectionsForUrlParams` (`url`, optional `limit`). Returns `GetRecommendedCollectionsForUrlResponse` (`myCollections: Collection[]`, `openCollections: Collection[]`).

New shared types: `GetRecommendedCollectionsForUrlParams`, `GetRecommendedCollectionsForUrlResponse`.

# sdk-v0.0.8 - 2026-08-25

No new or removed endpoints. This release widens one shared type.

## Modified types

- `ConnectionType` — added two values: `SAME_AS` (source and target are the same thing in a different place, e.g. a mirror, reupload or DOI) and `REFERENCES` (source cites or points to the target). The existing eight values are unchanged.

  Because this is a widening, existing code keeps compiling. Note that any exhaustive `switch` or mapping over `ConnectionType` will now need to handle the two new values, and endpoints that return a `connectionType` may return them.

## Modified endpoints

The new values are accepted and returned wherever `ConnectionType` already appeared:

- `createConnection` (`POST /network.cosmik.connection.create`) — `connectionType` accepts the new values.
- `updateConnection` (`POST /network.cosmik.connection.update`) — `connectionType` accepts the new values.
- `connectionsForUrl` (`GET /network.cosmik.connection.getForUrl`) — the `connectionTypes` filter accepts the new values.
- `connectionsByUser` (`GET /network.cosmik.connection.listByUser`) — the `connectionTypes` filter accepts the new values.

# sdk-v0.0.7 - 2026-08-25

## New endpoints

- `bskyFollowingFeed` (`GET /network.cosmik.feed.getBskyFollowing`) — activity feed of the Semble users you follow on Bluesky. Requires authentication. Query: `GetBskyFollowingFeedParams` (`page`, `limit`, optional `beforeActivityId`, `urlType`, `source`, `activityTypes`, `includeKnownBots`). Returns `GetGlobalFeedResponse`, the same shape as the global and following feeds.

New shared type: `GetBskyFollowingFeedParams`.

# sdk-v0.0.6 - 2026-08-20

No new or removed endpoints. This release fixes response payloads and changes the behaviour of one endpoint.

## Modified types

- `UrlMetadata` — endpoints that returned URL metadata were silently dropping fields depending on which one you called. Every endpoint that returns `UrlMetadata` now returns the full field set: `url`, `title`, `description`, `author`, `publishedDate`, `siteName`, `imageUrl`, `type`, `retrievedAt`, `doi`, `isbn`. Fields still absent for a given URL remain `undefined`; nothing that was previously populated has changed shape.
  - `getUrlMetadata` (`GET /network.cosmik.cards.getUrlMetadata`) — `metadata` previously omitted `publishedDate`, `retrievedAt`, `doi` and `isbn`.
  - `getUrlConnections`, `getConnections` — stored source/target metadata previously omitted `publishedDate` and `retrievedAt`.
  - Connection responses in the global and following feeds — source/target `metadata` is now emitted in the same shape as everywhere else, with dates as ISO strings.
  - Connections created after this release persist `publishedDate` and `retrievedAt`, so those fields now survive round-trips instead of being lost on write.
- `publishedDate` and `retrievedAt` are always RFC-3339 strings when present. Unparseable or partial dates (e.g. a bare year from an upstream metadata source) are returned as `undefined` rather than an invalid date string.

## Modified endpoints

- `createConnection` (`POST /network.cosmik.cards.createConnection`) — two behaviour changes:
  - `connectionType` now defaults to `RELATED` when omitted. Previously the connection was stored with no type.
  - Creating a connection that is _exactly_ identical to one you already made — same source, target, `connectionType` and `note` — is now a no-op and returns the existing `connectionId` instead of creating a duplicate. Any difference in those fields still creates a new connection.

## Client identifier

The `client` option (sent as the `X-Semble-Client` header) is now validated. It is lowercased server-side and must then match `^[a-z0-9][a-z0-9_-]{0,31}$` (letters, digits, `-` and `_`; max 32 characters). Values that don't match are ignored — the request still succeeds, but the client isn't attributed.

# sdk-v0.0.5 - 2026-06-11

## New endpoints

### Subscriptions (`graph` contract)

- `subscribeToTarget` (`POST /network.cosmik.graph.subscribe`) — marks an existing follow as subscribed. Body: `SubscribeToTargetRequest` (`targetId`, `targetType: 'USER' | 'COLLECTION'`, optional `scopes: SubscriptionScope[]`). Returns `SubscribeToTargetResponse` (`followId`, `subscribedAt`, `scopes`).
- `unsubscribeFromTarget` (`POST /network.cosmik.graph.unsubscribe`) — clears the subscription flag on an existing follow (idempotent). Body: `UnsubscribeFromTargetRequest` (`targetId`, `targetType`). Returns `{ success: boolean }`.
- `updateSubscription` (`POST /network.cosmik.graph.updateSubscription`) — replaces the scope set on an existing subscription. Body: `UpdateSubscriptionRequest` (`targetId`, `targetType`, `scopes: SubscriptionScope[]` — min 1). Returns `UpdateSubscriptionResponse` (`followId`, `subscribedAt`, `scopes`).
- `getMySubscriptions` (`GET /network.cosmik.graph.getSubscriptions`) — lists the authenticated user's subscribed users and collections, ordered by `subscribedAt DESC`. Query: `GetMySubscriptionsParams` (optional `targetType`, `page`, `limit`). Returns `GetMySubscriptionsResponse` (`items: SubscriptionItem[]`, `pagination`).

New shared types: `SubscriptionScope` (`'CARD' | 'CONNECTION' | 'COLLECTION_SAVED'`), `SubscriptionItem` (discriminated union on `type: 'USER' | 'COLLECTION'`).

## Moved endpoints

The follow endpoints have moved from the `users` contract to the `graph` contract. Paths are unchanged; only the SDK namespace differs:

- `followTarget`, `unfollowTarget`
- `followingUsers`, `userFollowers`, `followingCollections`
- `followingCount`, `userFollowersCount`, `followingCollectionsCount`

## Modified types

- `User` — added optional `isSubscribed: boolean` and `subscriptionScopes: SubscriptionScope[]`. `UserProfileDTO` continues to omit these along with `isFollowing`.
- `Collection` — added optional `isSubscribed: boolean` and `subscriptionScopes: SubscriptionScope[]`.
- `NotificationType` — added `SUBSCRIBED_USER_ADDED_CARD`, `USER_ADDED_CARD_TO_SUBSCRIBED_COLLECTION`, `SUBSCRIBED_USER_MADE_CONNECTION`, `USER_ADDED_SUBSCRIBED_COLLECTION`, `USER_CONNECTED_SUBSCRIBED_COLLECTION`. The first three card/collection-add types extend `CardCollectionNotificationItem`; the connection types extend `ConnectionCreatedNotificationItem`.
