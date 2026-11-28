import { useEffect, useSyncExternalStore } from 'react';

import { getEmojiPacks } from '@/client/chzzk/rest';
import type { EmojiPack } from '@/client/chzzk/types';

// Emoji packs barely change, but every chat / saved-chat screen used to refetch them. Keep one
// entry per channel for the app session; image bytes are cached separately by expo-image.
const TTL_MS = 30 * 60 * 1000;
const EMPTY_MAP: Record<string, string> = {};
const EMPTY_PACKS: EmojiPack[] = [];
const cache = new Map<string, { map: Record<string, string>; usable: EmojiPack[]; at: number }>();
const loading = new Set<string>();
const listeners = new Set<() => void>();

function fresh(key: string): boolean {
  const hit = cache.get(key);
  return !!hit && Date.now() - hit.at < TTL_MS;
}

function load(key: string, channelId: string, cookie?: string): void {
  if (fresh(key) || loading.has(key)) return;
  loading.add(key);
  getEmojiPacks(channelId, cookie)
    .then((packs) => {
      // Locked packs still render other viewers' chats; only unlocked ones can be sent.
      const map: Record<string, string> = {};
      for (const p of packs) for (const e of p.emojis) map[e.emojiId] = e.imageUrl;
      const usable = packs.filter((p) => !p.locked && p.emojis.length > 0);
      cache.set(key, { map, usable, at: Date.now() });
      for (const l of listeners) l();
    })
    .catch(() => undefined)
    .finally(() => loading.delete(key));
}

function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

function useEntry(channelId: string, cookie?: string): string {
  // Subscription packs depend on the viewer, so signed-in and signed-out entries are kept apart.
  const key = `${channelId}:${cookie ? 'auth' : 'anon'}`;
  useEffect(() => {
    load(key, channelId, cookie);
  }, [key, channelId, cookie]);
  return key;
}

/** Channel emoji id -> image URL (CHZZK base packs plus the channel's own), empty until loaded. */
export function useEmojiMap(channelId: string, cookie?: string): Record<string, string> {
  const key = useEntry(channelId, cookie);
  // A stale entry is still served while a refresh is in flight (snapshots must not flip on a timer).
  return useSyncExternalStore(subscribe, () => cache.get(key)?.map ?? EMPTY_MAP);
}

/** The packs this viewer can send from (unlocked, non-empty), channel packs first. */
export function useEmojiPacks(channelId: string, cookie?: string): EmojiPack[] {
  const key = useEntry(channelId, cookie);
  return useSyncExternalStore(subscribe, () => cache.get(key)?.usable ?? EMPTY_PACKS);
}
