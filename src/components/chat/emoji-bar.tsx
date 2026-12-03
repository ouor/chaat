import { Image } from 'expo-image';
import { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import type { EmojiPack } from '@/client/chzzk/types';
import { Opacity, Radius, Size, Spacing, TOUCH } from '@/constants/tokens';

import { useTheme } from '@/hooks/use-theme';

// Rows are drawn shorter than a touch target to keep the panel low; each cell's hit area is not.
const SLOP = { top: (TOUCH - Size.buttonSm) / 2, bottom: (TOUCH - Size.buttonSm) / 2 };

/**
 * Emoji picker above the keyboard: one icon per pack; tapping an icon opens that pack's emojis in
 * a row above (tap again to close), and tapping an emoji puts it at the cursor.
 */
export function EmojiBar({ packs, onPick }: { packs: EmojiPack[]; onPick: (emoji: EmojiPack['emojis'][number]) => void }) {
  const theme = useTheme();
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const open = openIndex != null ? packs[openIndex] : undefined;

  return (
    <View>
      {open ? (
        <FlatList
          // A new pack starts scrolled to its first emoji.
          key={openIndex}
          horizontal
          data={open.emojis}
          keyExtractor={(e, i) => `${i}:${e.emojiId}`}
          // A tap must not close the keyboard the user is typing with.
          keyboardShouldPersistTaps="always"
          showsHorizontalScrollIndicator={false}
          style={styles.bar}
          contentContainerStyle={styles.content}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => onPick(item)}
              hitSlop={SLOP}
              accessibilityRole="button"
              accessibilityLabel="이모티콘 넣기"
              style={({ pressed }) => [styles.cell, { opacity: pressed ? Opacity.pressed : 1 }]}>
              <Image source={{ uri: item.imageUrl }} style={styles.image} contentFit="contain" cachePolicy="memory-disk" />
            </Pressable>
          )}
        />
      ) : null}
      <ScrollView
        horizontal
        keyboardShouldPersistTaps="always"
        showsHorizontalScrollIndicator={false}
        style={styles.bar}
        contentContainerStyle={styles.content}>
        {packs.map((p, i) => (
          <Pressable
            key={`${i}:${p.id}`}
            onPress={() => setOpenIndex((cur) => (cur === i ? null : i))}
            hitSlop={SLOP}
            accessibilityRole="button"
            accessibilityLabel={p.name || '이모티콘 팩'}
            accessibilityState={{ expanded: openIndex === i }}
            style={({ pressed }) => [
              styles.cell,
              styles.pack,
              { backgroundColor: openIndex === i ? theme.surfaceRaised : undefined, opacity: pressed ? Opacity.pressed : 1 },
            ]}>
            <Image source={{ uri: p.imageUrl }} style={styles.image} contentFit="contain" cachePolicy="memory-disk" />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // A ScrollView grows by default; in the screen's column it would split the space with the chat list.
  bar: { flexGrow: 0 },
  content: { paddingHorizontal: Spacing.sm },
  cell: { width: TOUCH, height: Size.buttonSm, alignItems: 'center', justifyContent: 'center' },
  pack: { borderRadius: Radius.md },
  image: { width: Size.emojiPick, height: Size.emojiPick },
});
