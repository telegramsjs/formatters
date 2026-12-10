import type { LanguageCode } from "@telegram.ts/types";
import { formatEntity, formatList } from "./format";
import {
  combine,
  type CodeLanguage,
  type DateTimeFormat,
  toUnixTime,
} from "./utils";

/**
 * MarkdownV2 formatting functions for Telegram messages
 * @see https://core.telegram.org/bots/api#markdownv2-style
 */

/**
 * Bold text
 * @example
 * bold("Hello") // "*Hello*"
 */
function bold(text: string): string {
  return formatEntity("MarkdownV2", text, { type: "bold" });
}

/**
 * Italic text
 * @example
 * italic("Hello") // "_Hello_"
 */
function italic(text: string): string {
  return formatEntity("MarkdownV2", text, { type: "italic" });
}

/**
 * Underlined text
 * @example
 * underline("Hello") // "__Hello__"
 */
function underline(text: string): string {
  return formatEntity("MarkdownV2", text, { type: "underline" });
}

/**
 * Strikethrough text
 * @example
 * strikethrough("Hello") // "~Hello~"
 */
function strikethrough(text: string): string {
  return formatEntity("MarkdownV2", text, { type: "strikethrough" });
}

/**
 * Spoiler
 * @example
 * spoiler("Secret") // "||Secret||"
 */
function spoiler(text: string): string {
  return formatEntity("MarkdownV2", text, { type: "spoiler" });
}

/**
 * Block quotation
 * @example
 * blockquote("Quote") // ">Quote"
 */
function blockquote(text: string): string {
  return formatEntity("MarkdownV2", text, { type: "blockquote" });
}

/**
 * Block quotation collapsed by default
 * @example
 * expandableBlockquote("Quote") // "**>Quote||"
 */
function expandableBlockquote(text: string): string {
  return formatEntity("MarkdownV2", text, { type: "expandable_blockquote" });
}

/**
 * Link
 * @example
 * inlineURL("Google", "https://google.com") // "[Google](https://google.com)"
 */
function inlineURL(text: string, url: string): string {
  return formatEntity("MarkdownV2", text, { type: "text_link", url });
}

/**
 * Mention of a user by ID
 * @example
 * inlineMention("John", 123456789) // "[John](tg://user?id=123456789)"
 */
function inlineMention(text: string, userId: number): string {
  return formatEntity("MarkdownV2", text, {
    type: "text_link",
    url: `tg://user?id=${userId}`,
  });
}

/**
 * Inline code
 * @example
 * inlineCode("const x = 1") // "`const x = 1`"
 */
function inlineCode(text: string): string {
  return formatEntity("MarkdownV2", text, { type: "code" });
}

/**
 * Code block with optional syntax highlighting
 * @example
 * codeBlock("const x = 1", "js") // "```js\nconst x = 1\n```"
 */
function codeBlock(text: string, language?: CodeLanguage): string {
  return formatEntity(
    "MarkdownV2",
    text,
    language
      ? { type: "pre", language: language as LanguageCode }
      : { type: "pre" },
  );
}

/**
 * Custom emoji; `emoji` is shown where custom emoji are not supported
 * @example
 * inlineEmoji("👍", "5368324170671202286") // "![👍](tg://emoji?id=5368324170671202286)"
 */
function inlineEmoji(emoji: string, emojiId: string): string {
  return formatEntity("MarkdownV2", emoji, {
    type: "custom_emoji",
    custom_emoji_id: emojiId,
  });
}

/**
 * Date and time shown in the user's time zone; `text` is the fallback, `format` e.g. `"wDT"` or `"r"` (relative)
 * @see https://core.telegram.org/bots/api#date-time-entity-formatting
 * @example
 * dateTime("22:45 tomorrow", 1647531900, "wDT") // "![22:45 tomorrow](tg://time?unix=1647531900&format=wDT)"
 */
function dateTime(
  text: string,
  time: number | Date,
  format: DateTimeFormat = "",
): string {
  return formatEntity("MarkdownV2", text, {
    type: "date_time",
    unix_time: toUnixTime(time),
    date_time_format: format,
  });
}

/**
 * Bulleted or numbered list of already formatted items
 * @example
 * list(["Item 1", "Item 2"], true) // "1\\. Item 1\n2\\. Item 2"
 */
function list(items: string[], ordered: boolean = false): string {
  return formatList("MarkdownV2", items, ordered);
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
