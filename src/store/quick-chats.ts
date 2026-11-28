import { useSyncExternalStore } from 'react';

import { bumpQuickChat, topQuickChats, type QuickChatEntry } from '@/lib/quick-chats';
import { kv } from '@/storage/kv';

const KEY = 'sent-chats';
const listeners = new Set<() => void>();

function read(): QuickChatEntry[] {
  try {
    const raw = kv.getString(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (e): e is QuickChatEntry =>
        typeof e === 'object' && e !== null && typeof e.text === 'string' && typeof e.count === 'number' && typeof e.at === 'number',
    );
  } catch {
    return [];
  }
}

let top = topQuickChats(read());

/** Remembers a chat the user just sent (kept on this phone only). */
export function recordSentChat(text: string): void {
  const next = bumpQuickChat(read(), text, Date.now());
  kv.setString(KEY, JSON.stringify(next));
  const t = topQuickChats(next);
  if (t.join('\n') === top.join('\n')) return;
  top = t;
  for (const l of listeners) l();
}

/** Forgets every remembered chat (settings: clear saved chats). */
export function clearSentChats(): void {
  kv.delete(KEY);
  top = [];
  for (const l of listeners) l();
}

function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/** Chats the user sends often, for one-tap sending. */
export function useQuickChats(): string[] {
  return useSyncExternalStore(subscribe, () => top);
}
