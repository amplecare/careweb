'use client';

/**
 * Unique channel topics for Supabase Realtime.
 *
 * ## Why this exists
 *
 * `supabase.channel(topic)` does NOT always create a new channel — if the
 * client already holds one with that exact topic, it hands back the existing
 * instance. Calling `.on()` on a channel that has already been `.subscribe()`d
 * throws:
 *
 *   Error: cannot add `postgres_changes` callbacks for
 *   realtime:notifications:<uuid> after `subscribe()`.
 *
 * That bit us in two ways at once:
 *
 *   1. Two components legitimately want the same stream. `Header` and
 *      `NotificationPanel` both call `useNotifications(userId)` — same user,
 *      same topic, guaranteed collision on the second mount.
 *   2. React 18 StrictMode mounts effects twice in development. Cleanup calls
 *      `removeChannel()`, which is asynchronous, so the second mount can begin
 *      before the first channel is actually gone.
 *
 * ## The fix
 *
 * Every subscription gets its own topic by appending a per-call suffix. Two
 * subscribers to the same data now open two independent channels, which is
 * how Realtime is designed to be used — channels are cheap, and multiplexed
 * over a single websocket.
 *
 * The human-readable prefix is kept so channels stay identifiable in the
 * Supabase dashboard and in `supabase.getChannels()` while debugging.
 */

let counter = 0;

/**
 * `channelTopic('notifications:abc')` → `'notifications:abc#3'`
 *
 * A module-level counter is enough: it only has to be unique within one
 * browser tab's client instance, which is the scope of the channel registry.
 * `crypto.randomUUID()` would work too but makes topics harder to read while
 * debugging, and adds nothing here.
 */
export function channelTopic(base: string): string {
  counter += 1;
  return `${base}#${counter}`;
}

/** Test hook — lets a suite assert on predictable topic numbering. */
export function __resetChannelTopicCounter(): void {
  counter = 0;
}
