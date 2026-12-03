import { Image } from 'expo-image';
import { useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { emojiToken, splitEmoji } from '@/client/chzzk/emoji';
import type { EmojiPack } from '@/client/chzzk/types';
import { EmojiBar } from '@/components/chat/emoji-bar';
import { QuickChatBar } from '@/components/chat/quick-chat-bar';
import { Button } from '@/components/ui/button';
import { ChatFont, chatType, Radius, Size, Spacing, TOUCH, Type } from '@/constants/tokens';
import { useKeyboardVisible } from '@/hooks/use-keyboard-visible';
import { useTheme } from '@/hooks/use-theme';
import { useQuickChats } from '@/store/quick-chats';

/**
 * What the user is writing: text plus the emojis picked, which are drawn as images in the field and
 * sent after the text. (A TextInput can only show emoji tokens as raw `{:id:}` text.)
 */
export interface Draft {
  text: string;
  emojis: string[];
}

export const EMPTY_DRAFT: Draft = { text: '', emojis: [] };

const EMOJI = chatType(ChatFont.md).emoji;

/** Splits a chat back into a draft (a quick chat that could not be sent goes back in the field). */
function draftFrom(message: string, emojiMap: Record<string, string>): Draft {
  const parts = splitEmoji(message, emojiMap);
  return {
    text: parts.flatMap((p) => (p.emojiId ? [] : [p.text ?? ''])).join(''),
    emojis: parts.flatMap((p) => (p.emojiId ? [p.emojiId] : [])),
  };
}

/**
 * The signed-in input panel: the field and send button, with the emoji picker above them while the
 * keyboard is up and frequent chats while it is down.
 */
export function ChatComposer({
  draft,
  onDraftChange,
  sendChat,
  emojiMap,
  emojiPacks,
  bottomInset,
}: {
  draft: Draft;
  onDraftChange: (d: Draft) => void;
  sendChat: (text: string) => boolean;
  emojiMap: Record<string, string>;
  emojiPacks: EmojiPack[];
  /** Safe-area bottom inset, kept clear while the keyboard is down. */
  bottomInset: number;
}) {
  const theme = useTheme();
  const keyboardUp = useKeyboardVisible();
  const quickChats = useQuickChats();
  const inputRef = useRef<TextInput>(null);
  const message = `${draft.text.trim()}${draft.emojis.map(emojiToken).join('')}`;

  function send() {
    // Keep the draft when the socket is between connections instead of silently dropping it.
    if (message && sendChat(message)) onDraftChange(EMPTY_DRAFT);
  }

  function sendQuick(text: string) {
    if (!sendChat(text)) onDraftChange(draftFrom(text, emojiMap));
  }

  return (
    <View style={[styles.panel, { backgroundColor: theme.surface, borderTopColor: theme.hairline }]}>
      {keyboardUp ? (
        emojiPacks.length > 0 ? (
          <EmojiBar packs={emojiPacks} onPick={(id) => onDraftChange({ ...draft, emojis: [...draft.emojis, id] })} />
        ) : null
      ) : quickChats.length > 0 ? (
        <QuickChatBar chats={quickChats} emojiMap={emojiMap} onSend={sendQuick} />
      ) : null}
      <View style={[styles.row, { paddingBottom: keyboardUp ? Spacing.xs : Math.max(bottomInset, Spacing.sm) }]}>
        {/* The input hugs its text so picked emojis sit right after it; the rest of the pill still
            focuses the input. */}
        <Pressable
          onPress={() => inputRef.current?.focus()}
          accessible={false}
          style={[styles.field, { backgroundColor: theme.surfaceRaised }]}>
          <TextInput
            ref={inputRef}
            value={draft.text}
            onChangeText={(text) => onDraftChange({ ...draft, text })}
            onKeyPress={(e) => {
              // Backspace in an empty field takes back the last emoji.
              if (e.nativeEvent.key === 'Backspace' && !draft.text && draft.emojis.length > 0) {
                onDraftChange({ ...draft, emojis: draft.emojis.slice(0, -1) });
              }
            }}
            onSubmitEditing={send}
            placeholder={draft.emojis.length > 0 ? undefined : '채팅 보내기'}
            placeholderTextColor={theme.mute}
            returnKeyType="send"
            style={[Type.body, styles.input, { color: theme.ink }]}
          />
          {draft.emojis.length > 0 ? (
            <ScrollView
              horizontal
              keyboardShouldPersistTaps="always"
              showsHorizontalScrollIndicator={false}
              style={styles.picked}
              contentContainerStyle={styles.pickedContent}>
              {draft.emojis.map((id, i) => (
                <Pressable
                  key={`${i}:${id}`}
                  onPress={() => onDraftChange({ ...draft, emojis: draft.emojis.filter((_, j) => j !== i) })}
                  hitSlop={(TOUCH - EMOJI) / 2}
                  accessibilityRole="button"
                  accessibilityLabel="이모티콘 빼기">
                  <Image source={{ uri: emojiMap[id] }} style={{ width: EMOJI, height: EMOJI }} contentFit="contain" cachePolicy="memory-disk" />
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
        </Pressable>
        <Button label="전송" accessibilityLabel="보내기" size="sm" pill disabled={!message} onPress={send} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderTopWidth: StyleSheet.hairlineWidth },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xs,
  },
  field: {
    flex: 1,
    minWidth: 0,
    height: Size.buttonSm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.pill,
  },
  input: { flexShrink: 1, minWidth: Spacing.xxs, alignSelf: 'stretch', paddingHorizontal: 0, paddingVertical: 0 },
  // Picked emojis take at most part of the field so there is always room to type.
  picked: { flexGrow: 0, maxWidth: '60%' },
  pickedContent: { alignItems: 'center', gap: Spacing.xxs },
});
