import type { LanguageCode } from "@telegram.ts/types";
import { formatEntity, formatList } from "./format";
import {
  combine,
  type CodeLanguage,
  type DateTimeFormat,
  toUnixTime,
} from "./utils";

/**
 * HTML formatting functions for Telegram messages
 * @see https://core.telegram.org/bots/api#html-style
 */

/**
 * Bold text
 * @example
 * bold("Hello") // "<b>Hello</b>"
 */
function bold(text: string): string {
  return formatEntity("HTML", text, { type: "bold" });
}

/**
 * Italic text
 * @example
 * italic("Hello") // "<i>Hello</i>"
 */
function italic(text: string): string {
  return formatEntity("HTML", text, { type: "italic" });
}

/**
 * Underlined text
 * @example
 * underline("Hello") // "<u>Hello</u>"
 */
function underline(text: string): string {
  return formatEntity("HTML", text, { type: "underline" });
}

/**
 * Strikethrough text
 * @example
 * strikethrough("Hello") // "<s>Hello</s>"
 */
function strikethrough(text: string): string {
  return formatEntity("HTML", text, { type: "strikethrough" });
}

/**
 * Spoiler
 * @example
 * spoiler("Secret") // "<tg-spoiler>Secret</tg-spoiler>"
 */
function spoiler(text: string): string {
  return formatEntity("HTML", text, { type: "spoiler" });
}

/**
 * Block quotation
 * @example
 * blockquote("Quote") // "<blockquote>Quote</blockquote>"
 */
function blockquote(text: string): string {
  return formatEntity("HTML", text, { type: "blockquote" });
}

/**
 * Block quotation collapsed by default
 * @example
 * expandableBlockquote("Quote") // "<blockquote expandable>Quote</blockquote>"
 */
function expandableBlockquote(text: string): string {
  return formatEntity("HTML", text, { type: "expandable_blockquote" });
}

/**
 * Link
 * @example
 * inlineURL("Google", "https://google.com") // "<a href=\"https://google.com\">Google</a>"
 */
function inlineURL(text: string, url: string): string {
  return formatEntity("HTML", text, { type: "text_link", url });
}

/**
 * Mention of a user by ID
 * @example
 * inlineMention("John", 123456789) // "<a href=\"tg://user?id=123456789\">John</a>"
 */
function inlineMention(text: string, userId: number): string {
  return formatEntity("HTML", text, {
    type: "text_link",
    url: `tg://user?id=${userId}`,
  });
}

/**
 * Inline code
 * @example
 * inlineCode("const x = 1") // "<code>const x = 1</code>"
 */
function inlineCode(text: string): string {
  return formatEntity("HTML", text, { type: "code" });
}

/**
 * Code block with optional syntax highlighting
 * @example
 * codeBlock("const x = 1", "js") // "<pre><code class=\"language-js\">const x = 1</code></pre>"
 */
function codeBlock(text: string, language?: CodeLanguage): string {
  return formatEntity(
    "HTML",
    text,
    language
      ? { type: "pre", language: language as LanguageCode }
      : { type: "pre" },
  );
}

/**
 * Custom emoji; `emoji` is shown where custom emoji are not supported
 * @example
 * inlineEmoji("👍", "5368324170671202286") // "<tg-emoji emoji-id=\"5368324170671202286\">👍</tg-emoji>"
 */
function inlineEmoji(emoji: string, emojiId: string): string {
  return formatEntity("HTML", emoji, {
    type: "custom_emoji",
    custom_emoji_id: emojiId,
  });
}

/**
 * Date and time shown in the user's time zone; `text` is the fallback, `format` e.g. `"wDT"` or `"r"` (relative)
 * @see https://core.telegram.org/bots/api#date-time-entity-formatting
 * @example
 * dateTime("22:45 tomorrow", 1647531900, "wDT") // "<tg-time unix=\"1647531900\" format=\"wDT\">22:45 tomorrow</tg-time>"
 */
function dateTime(
  text: string,
  time: number | Date,
  format: DateTimeFormat = "",
): string {
  return formatEntity("HTML", text, {
    type: "date_time",
    unix_time: toUnixTime(time),
    date_time_format: format,
  });
}

/**
 * Bulleted or numbered list of already formatted items
 * @example
 * list(["Item 1", "Item 2"], true) // "1. Item 1\n2. Item 2"
 */
function list(items: string[], ordered: boolean = false): string {
  return formatList("HTML", items, ordered);
}

export {
  bold,
  italic,
  underline,
  strikethrough,
  spoiler,
  blockquote,
  expandableBlockquote,
  inlineURL,
  inlineMention,
  inlineCode,
  codeBlock,
  inlineEmoji,
  dateTime,
  combine,
  list,
};
