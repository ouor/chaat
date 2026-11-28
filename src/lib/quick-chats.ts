import { visibleLength } from '@/client/chzzk/emoji';

/** A chat the user sent from this app: how often, and when last. */
export interface QuickChatEntry {
  text: string;
  count: number;
  at: number;
}

/** Longer chats are one-offs, not quick replies, and would not fit a chip. */
export const QUICK_CHAT_MAX_LENGTH = 20;
/** How many distinct chats are remembered; the least recently sent are forgotten first. */
const KEEP = 100;

/** `list` with one more send of `text`. */
export function bumpQuickChat(list: QuickChatEntry[], text: string, now: number): QuickChatEntry[] {
  const t = text.trim();
  if (!t || visibleLength(t) > QUICK_CHAT_MAX_LENGTH) return list;
  const prev = list.find((e) => e.text === t);
  const rest = list.filter((e) => e.text !== t);
  // Newest first, so trimming the tail drops the least recently sent.
  return [{ text: t, count: (prev?.count ?? 0) + 1, at: now }, ...rest].slice(0, KEEP);
}

/** The chats to offer: sent at least twice, most often first, then most recent. */
export function topQuickChats(list: QuickChatEntry[], n = 8): string[] {
  return list
    .filter((e) => e.count >= 2)
    .sort((a, b) => b.count - a.count || b.at - a.at)
    .slice(0, n)
    .map((e) => e.text);
}
