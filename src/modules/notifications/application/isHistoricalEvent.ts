// Backfill-synced entities are replayed through the same use cases as live
// saves, so they raise identical domain events. Their memberships are
// backdated to the AT Protocol record's timestamp, which lands on the event's
// addedAt — making addedAt staleness a reliable backfill signal. Notification
// handlers use this to avoid notifying anyone about historical activity.
const MAX_EVENT_AGE_MS = 60 * 60 * 1000; // 1 hour

export function isHistoricalEvent(addedAt: Date): boolean {
  return Date.now() - addedAt.getTime() > MAX_EVENT_AGE_MS;
}
