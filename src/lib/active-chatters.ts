/** Remembers when each user last chatted (by user id); later chats only move the time forward. */
export function noteChatter(seen: Map<string, number>, userIdHash: string, at: number): void {
  if (!userIdHash) return;
  if ((seen.get(userIdHash) ?? 0) < at) seen.set(userIdHash, at);
}

/**
 * How many distinct users chatted within `windowMs` before `now`. Anyone quiet for longer than
 * `keepMs` (the longest window offered) is forgotten, so the map stays the size of the room.
 */
export function countActive(seen: Map<string, number>, now: number, windowMs: number, keepMs: number): number {
  let n = 0;
  for (const [id, at] of seen) {
    if (now - at > keepMs) seen.delete(id);
    else if (now - at <= windowMs) n += 1;
  }
  return n;
}
