import type { LanguageCode } from "@telegram.ts/types";
import { formatEntity } from "./format";
import { combine, type CodeLanguage } from "./utils";

/**
 * Markdown (legacy) formatting functions for Telegram messages
 * @deprecated Use MarkdownV2 instead
 * @see https://core.telegram.org/bots/api#markdown-style
 */

/**
 * Bold text
 * @example
 * bold("Hello") // "*Hello*"
 */
function bold(text: string): string {
  return formatEntity("Markdown", text, { type: "bold" });
}

/**
 * Italic text
 * @example
 * italic("Hello") // "_Hello_"
 */
function italic(text: string): string {
  return formatEntity("Markdown", text, { type: "italic" });
}

/**
 * Link
 * @example
 * inlineURL("Google", "https://google.com") // "[Google](https://google.com)"
 */
function inlineURL(text: string, url: string): string {
  return formatEntity("Markdown", text, { type: "text_link", url });
}

/**
 * Mention of a user by ID
 * @example
 * inlineMention("John", 123456789) // "[John](tg://user?id=123456789)"
 */
function inlineMention(text: string, userId: number): string {
  return formatEntity("Markdown", text, {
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
  return formatEntity("Markdown", text, { type: "code" });
}

/**
 * Code block with optional syntax highlighting
 * @example
 * codeBlock("const x = 1", "js") // "```js\nconst x = 1\n```"
 */
function codeBlock(text: string, language?: CodeLanguage): string {
  return formatEntity(
    "Markdown",
    text,
    language
      ? { type: "pre", language: language as LanguageCode }
      : { type: "pre" },
  );
}

export {
  bold,
  italic,
  inlineURL,
  inlineMention,
  inlineCode,
  codeBlock,
  combine,
};
