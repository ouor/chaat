import { Image } from 'expo-image';
import { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet } from 'react-native';

import type { EmojiPack } from '@/client/chzzk/types';
import { Opacity, Size, Spacing, TOUCH } from '@/constants/tokens';

/** One row of sendable emojis above the keyboard; a tap adds the emoji to the draft. */
export function EmojiBar({ packs, onPick }: { packs: EmojiPack[]; onPick: (emojiId: string) => void }) {
  const emojis = useMemo(() => packs.flatMap((p) => p.emojis), [packs]);
  return (
    <FlatList
      horizontal
      data={emojis}
      keyExtractor={(e, i) => `${i}:${e.emojiId}`}
      // A tap must not close the keyboard the user is typing with.
      keyboardShouldPersistTaps="always"
      showsHorizontalScrollIndicator={false}
      style={styles.bar}
      contentContainerStyle={styles.content}
      renderItem={({ item }) => (
        <Pressable
          onPress={() => onPick(item.emojiId)}
          accessibilityRole="button"
          accessibilityLabel="이모티콘 넣기"
          style={({ pressed }) => [styles.cell, { opacity: pressed ? Opacity.pressed : 1 }]}>
          <Image source={{ uri: item.imageUrl }} style={styles.image} contentFit="contain" cachePolicy="memory-disk" />
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  // A ScrollView grows by default; in the screen's column it would split the space with the chat list.
  bar: { flexGrow: 0 },
  content: { paddingHorizontal: Spacing.sm },
  cell: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  image: { width: Size.emojiPick, height: Size.emojiPick },
});
