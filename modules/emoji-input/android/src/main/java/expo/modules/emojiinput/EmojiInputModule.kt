package expo.modules.emojiinput

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class EmojiInputModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("EmojiInput")

    View(EmojiInputView::class) {
      Events("onChangeText", "onSubmit")

      Prop("placeholder") { view: EmojiInputView, value: String? -> view.editText.hint = value }
      Prop("placeholderColor") { view: EmojiInputView, color: Int -> view.editText.setHintTextColor(color) }
      Prop("textColor") { view: EmojiInputView, color: Int -> view.editText.setTextColor(color) }
      Prop("fontSize") { view: EmojiInputView, size: Float -> view.setFontSize(size) }

      AsyncFunction("insertEmoji") { view: EmojiInputView, id: String, url: String -> view.insertEmoji(id, url) }
      AsyncFunction("replaceText") { view: EmojiInputView, text: String, emojis: Map<String, String> ->
        view.replaceText(text, emojis)
      }
      AsyncFunction("focusInput") { view: EmojiInputView -> view.focusInput() }
    }
  }
}
