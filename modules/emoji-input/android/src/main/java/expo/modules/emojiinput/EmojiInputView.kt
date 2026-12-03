package expo.modules.emojiinput

import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.drawable.Drawable
import android.text.Editable
import android.text.InputType
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.TextWatcher
import android.text.style.ReplacementSpan
import android.util.TypedValue
import android.view.Gravity
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.widget.EditText
import com.bumptech.glide.Glide
import com.bumptech.glide.request.target.CustomTarget
import com.bumptech.glide.request.transition.Transition
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView

/** How a chat writes an emoji; must match EMOJI_RE in src/client/chzzk/emoji.ts. */
private val TOKEN = Regex("""\{:([^{}:]+):\}""")

/** Stands in for one emoji in the editable text, so the cursor and backspace treat it as a character. */
private const val PLACEHOLDER = "￼"

/** Draws one emoji image inline, centred on the text, in place of its placeholder character. */
private class EmojiSpan(val id: String, val size: Int) : ReplacementSpan() {
  var drawable: Drawable? = null

  override fun getSize(paint: Paint, text: CharSequence?, start: Int, end: Int, fm: Paint.FontMetricsInt?): Int = size

  override fun draw(canvas: Canvas, text: CharSequence?, start: Int, end: Int, x: Float, top: Int, y: Int, bottom: Int, paint: Paint) {
    val d = drawable ?: return
    val fm = paint.fontMetricsInt
    val t = y + (fm.ascent + fm.descent) / 2 - size / 2
    d.setBounds(x.toInt(), t, x.toInt() + size, t + size)
    d.draw(canvas)
  }
}

/**
 * Single-line chat input that shows emojis as images between the letters, in the order typed.
 * JS gets the text with each emoji as its `{:id:}` token (onChangeText), ready to send.
 */
class EmojiInputView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  override val shouldUseAndroidLayout = true

  private val onChangeText by EventDispatcher()
  private val onSubmit by EventDispatcher()
  private var emojiPx = 0

  val editText = EditText(context).apply {
    background = null
    setPadding(0, 0, 0, 0)
    isSingleLine = true
    gravity = Gravity.CENTER_VERTICAL
    inputType = InputType.TYPE_CLASS_TEXT
    imeOptions = EditorInfo.IME_ACTION_SEND
    setOnEditorActionListener { _, action, _ ->
      if (action == EditorInfo.IME_ACTION_SEND) {
        onSubmit(mapOf())
        true
      } else {
        false
      }
    }
    addTextChangedListener(object : TextWatcher {
      override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) = Unit
      override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) = Unit
      override fun afterTextChanged(s: Editable?) {
        onChangeText(mapOf("text" to serialize()))
      }
    })
  }

  init {
    addView(editText, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
    setFontSize(15f)
  }

  fun setFontSize(size: Float) {
    // RN font sizes follow the system font scale, like SP.
    editText.setTextSize(TypedValue.COMPLEX_UNIT_SP, size)
    // Same ratio as chatType(): emoji box = font size + 2.
    emojiPx = (editText.textSize * (size + 2) / size).toInt()
  }

  /** The text with each emoji written as its token. */
  private fun serialize(): String {
    val t = editText.text ?: return ""
    val out = StringBuilder()
    var i = 0
    for (span in t.getSpans(0, t.length, EmojiSpan::class.java).sortedBy { t.getSpanStart(it) }) {
      val start = t.getSpanStart(span)
      if (start < i) continue
      out.append(t, i, start).append("{:").append(span.id).append(":}")
      i = t.getSpanEnd(span)
    }
    return out.append(t, i, t.length).toString()
  }

  private fun emoji(id: String, url: String): EmojiSpan {
    val span = EmojiSpan(id, emojiPx)
    Glide.with(this).load(url).into(object : CustomTarget<Drawable>(emojiPx, emojiPx) {
      override fun onResourceReady(resource: Drawable, transition: Transition<in Drawable>?) {
        span.drawable = resource
        editText.invalidate()
      }

      override fun onLoadCleared(placeholder: Drawable?) {
        span.drawable = null
      }
    })
    return span
  }

  /** Puts an emoji at the cursor (replacing any selection). */
  fun insertEmoji(id: String, url: String) {
    val t = editText.text ?: return
    val start = maxOf(0, minOf(editText.selectionStart, editText.selectionEnd))
    val end = maxOf(0, maxOf(editText.selectionStart, editText.selectionEnd))
    val piece = SpannableStringBuilder(PLACEHOLDER)
    piece.setSpan(emoji(id, url), 0, 1, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
    t.replace(start, end, piece)
    editText.setSelection(start + 1)
  }

  /** Replaces the whole text; tokens with a known image become emojis, the rest stays as typed. */
  fun replaceText(text: String, emojis: Map<String, String>) {
    val out = SpannableStringBuilder()
    var i = 0
    for (m in TOKEN.findAll(text)) {
      val url = emojis[m.groupValues[1]] ?: continue
      out.append(text, i, m.range.first)
      val at = out.length
      out.append(PLACEHOLDER)
      out.setSpan(emoji(m.groupValues[1], url), at, at + 1, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
      i = m.range.last + 1
    }
    out.append(text, i, text.length)
    editText.setText(out)
    editText.setSelection(out.length)
  }

  fun focusInput() {
    editText.requestFocus()
    val imm = context.getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager
    imm.showSoftInput(editText, InputMethodManager.SHOW_IMPLICIT)
  }
}
