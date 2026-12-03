import { useImperativeHandle, useRef, useState, type Ref } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { EmojiInput, type EmojiInputHandle } from '../../../modules/emoji-input';

import { emojisIn } from '@/client/chzzk/emoji';
import type { EmojiPack } from '@/client/chzzk/types';
import { EmojiBar } from '@/components/chat/emoji-bar';
import { QuickChatBar } from '@/components/chat/quick-chat-bar';
import { Button } from '@/components/ui/button';
import { Radius, Size, Spacing, Type } from '@/constants/tokens';
import { useKeyboardVisible } from '@/hooks/use-keyboard-visible';
import { useTheme } from '@/hooks/use-theme';
import { useQuickChats } from '@/store/quick-chats';

export interface ChatComposerHandle {
  /** Starts a reply to `nickname` (profile sheet). */
  mention(nickname: string): void;
}

/**
 * The signed-in input panel: the field and send button, with the emoji picker above them while the
 * keyboard is up and frequent chats while it is down.
 */
export function ChatComposer({
  ref,
  sendChat,
  emojiMap,
  emojiPacks,
  bottomInset,
}: {
  ref?: Ref<ChatComposerHandle>;
  sendChat: (text: string) => boolean;
  emojiMap: Record<string, string>;
  emojiPacks: EmojiPack[];
  /** Safe-area bottom inset, kept clear while the keyboard is down. */
  bottomInset: number;
}) {
  const theme = useTheme();
  const keyboardUp = useKeyboardVisible();
  const quickChats = useQuickChats();
  const input = useRef<EmojiInputHandle>(null);
  // The field's text with emojis as `{:id:}` tokens, exactly what is sent.
  const [message, setMessage] = useState('');

  useImperativeHandle(ref, () => ({ mention: (nickname) => input.current?.setText(`@${nickname} `) }));

  function send() {
    const text = message.trim();
    // Keep the draft when the socket is between connections instead of silently dropping it.
    if (text && sendChat(text)) input.current?.setText('');
  }

  function sendQuick(text: string) {
    // Not connected: leave it in the field to send later rather than lose the tap.
    if (!sendChat(text)) input.current?.setText(text, emojisIn(text, emojiMap));
  }

  return (
    <View style={[styles.panel, { backgroundColor: theme.surface, borderTopColor: theme.hairline }]}>
      {keyboardUp ? (
        emojiPacks.length > 0 ? (
          <EmojiBar packs={emojiPacks} onPick={(e) => input.current?.insertEmoji(e.emojiId, e.imageUrl)} />
        ) : null
      ) : quickChats.length > 0 ? (
        <QuickChatBar chats={quickChats} emojiMap={emojiMap} onSend={sendQuick} />
      ) : null}
      <View style={[styles.row, { paddingBottom: keyboardUp ? Spacing.xs : Math.max(bottomInset, Spacing.sm) }]}>
        <Pressable
          onPress={() => input.current?.focus()}
          accessible={false}
          style={[styles.field, { backgroundColor: theme.surfaceRaised }]}>
          <EmojiInput
            ref={input}
            placeholder="채팅 보내기"
            placeholderColor={theme.mute}
            textColor={theme.ink}
            fontSize={Type.body.fontSize}
            onChangeText={setMessage}
            onSubmit={send}
            style={styles.input}
          />
        </Pressable>
        <Button label="전송" accessibilityLabel="보내기" size="sm" pill disabled={!message.trim()} onPress={send} />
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
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.pill,
  },
  input: { alignSelf: 'stretch', flex: 1 },
});
