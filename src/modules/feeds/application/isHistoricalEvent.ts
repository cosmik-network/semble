// Backfill-synced entities are replayed through the same use cases as live
// saves, so they raise identical domain events. Their timestamps are
// backdated to the AT Protocol record's creation time, making staleness a
// reliable backfill signal. Feed handlers use this to avoid flooding feeds
// with historical activity. Feeds get a longer cutoff than notifications
// (24h vs 1h) — a stale feed item is inert, a stale notification is push.
const MAX_EVENT_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours

export function isHistoricalEvent(eventTime: Date): boolean {
  return Date.now() - eventTime.getTime() > MAX_EVENT_AGE_MS;
}
