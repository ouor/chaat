import { ScrollView, StyleSheet } from 'react-native';

import { stripEmoji } from '@/client/chzzk/emoji';
import { EmojiText } from '@/components/chat/emoji-text';
import { Button } from '@/components/ui/button';
import { ChatFont, Spacing } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';

/** Chats the user sends often, one tap each to send (on the composer's surface panel). */
export function QuickChatBar({
  chats,
  emojiMap,
  onSend,
}: {
  chats: string[];
  emojiMap: Record<string, string>;
  onSend: (text: string) => void;
}) {
  const theme = useTheme();
  return (
    <ScrollView
      horizontal
      keyboardShouldPersistTaps="always"
      showsHorizontalScrollIndicator={false}
      style={styles.bar}
      contentContainerStyle={styles.content}>
      {chats.map((text) => (
        <Button
          key={text}
          label={`${stripEmoji(text).text || '이모티콘'} 보내기`}
          size="chip"
          variant="secondary"
          onPress={() => onSend(text)}>
          <EmojiText text={text} emojiMap={emojiMap} fontSize={ChatFont.sm} color={theme.ink} />
        </Button>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // A ScrollView grows by default; in the screen's column it would split the space with the chat list.
  bar: { flexGrow: 0 },
  content: { gap: Spacing.sm, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.xs },
});
