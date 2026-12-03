import { requireNativeView } from 'expo';
import { useImperativeHandle, useRef, useState, type Ref } from 'react';
import { Platform, processColor, TextInput, type ColorValue, type StyleProp, type TextStyle } from 'react-native';

/** Commands for the input; emojis are passed with their image URL so the field can draw them. */
export interface EmojiInputHandle {
  insertEmoji(emojiId: string, imageUrl: string): void;
  /** Replaces the text; `{:id:}` tokens listed in `emojis` are shown as images. */
  setText(text: string, emojis?: Record<string, string>): void;
  focus(): void;
}

export interface EmojiInputProps {
  ref?: Ref<EmojiInputHandle>;
  placeholder?: string;
  placeholderColor: ColorValue;
  textColor: ColorValue;
  fontSize: number;
  /** The text with each emoji as its `{:id:}` token. */
  onChangeText: (text: string) => void;
  onSubmit: () => void;
  /** Placement only. */
  style?: StyleProp<TextStyle>;
}

interface NativeProps {
  placeholder?: string;
  placeholderColor: ReturnType<typeof processColor>;
  textColor: ReturnType<typeof processColor>;
  fontSize: number;
  onChangeText: (e: { nativeEvent: { text: string } }) => void;
  onSubmit: () => void;
  style?: StyleProp<TextStyle>;
  ref?: Ref<NativeRef>;
}

interface NativeRef {
  insertEmoji(emojiId: string, imageUrl: string): Promise<void>;
  replaceText(text: string, emojis: Record<string, string>): Promise<void>;
  focusInput(): Promise<void>;
}

// Android draws emojis inline (EditText + image spans). A TextInput can't, so elsewhere (the web
// preview) the fallback below shows the raw tokens.
const Native = Platform.OS === 'android' ? requireNativeView<NativeProps>('EmojiInput') : null;

function NativeEmojiInput({ ref, placeholderColor, textColor, onChangeText, ...rest }: EmojiInputProps) {
  const native = useRef<NativeRef>(null);
  useImperativeHandle(ref, () => ({
    insertEmoji: (id, url) => void native.current?.insertEmoji(id, url),
    setText: (text, emojis = {}) => void native.current?.replaceText(text, emojis),
    focus: () => void native.current?.focusInput(),
  }));
  if (!Native) return null;
  return (
    <Native
      ref={native}
      {...rest}
      placeholderColor={processColor(placeholderColor)}
      textColor={processColor(textColor)}
      onChangeText={(e) => onChangeText(e.nativeEvent.text)}
    />
  );
}

function FallbackEmojiInput({ ref, placeholder, placeholderColor, textColor, fontSize, onChangeText, onSubmit, style }: EmojiInputProps) {
  const [value, setValue] = useState('');
  const input = useRef<TextInput>(null);
  const change = (text: string) => {
    setValue(text);
    onChangeText(text);
  };
  useImperativeHandle(ref, () => ({
    insertEmoji: (id) => change(`${value}{:${id}:}`),
    setText: (text) => change(text),
    focus: () => input.current?.focus(),
  }));
  return (
    <TextInput
      ref={input}
      value={value}
      onChangeText={change}
      onSubmitEditing={onSubmit}
      placeholder={placeholder}
      placeholderTextColor={placeholderColor}
      returnKeyType="send"
      style={[{ color: textColor, fontSize, padding: 0 }, style]}
    />
  );
}

/** Chat text input that shows emojis inline, in the order they were typed. */
export function EmojiInput(props: EmojiInputProps) {
  return Native ? <NativeEmojiInput {...props} /> : <FallbackEmojiInput {...props} />;
}
