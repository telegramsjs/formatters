import type { MessageEntity, ParseMode } from "@telegram.ts/types";
import type { TypeSupportedLanguages } from "./constants";

/** Format of a `date_time` entity, e.g. `"wDT"` or `"r"` (relative); an empty string shows the text as is */
type DateTimeFormat = MessageEntity.DateTimeMessageEntity["date_time_format"];

/** Language of a code block; known languages are suggested */
type CodeLanguage = TypeSupportedLanguages | (string & {});

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};
const HTML_UNESCAPES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
};

/**
 * Escape HTML special characters (`&`, `<`, `>`, `"`)
 * @example
 * escapeHTML("a < b") // "a &lt; b"
 */
function escapeHTML(text: string): string {
  return text.replace(/[&<>"]/g, (char) => HTML_ESCAPES[char]!);
}

/**
 * Decode the HTML entities Telegram supports (`&lt;`, `&gt;`, `&amp;`, `&quot;` and numeric ones)
 * @example
 * unescapeHTML("a &lt; b") // "a < b"
 */
function unescapeHTML(text: string): string {
  return text.replace(
    /&(#x[0-9a-f]+|#\d+|lt|gt|amp|quot);/gi,
    (match, code: string) => {
      const name = code.toLowerCase();
      if (!name.startsWith("#")) return HTML_UNESCAPES[name]!;
      const point =
        name[1] === "x"
          ? parseInt(name.slice(2), 16)
          : parseInt(name.slice(1), 10);
      return point <= 0x10ffff ? String.fromCodePoint(point) : match;
    },
  );
}

/**
 * Escape MarkdownV2 special characters
 * @example
 * escapeMarkdownV2("1.5") // "1\\.5"
 */
function escapeMarkdownV2(text: string): string {
  return text.replace(/[_*[\]()~`>#+\-=|{}.!\\]/g, "\\$&");
}

/** Escape text inside MarkdownV2 `code` and `pre` (only `` ` `` and `\`) */
function escapeMarkdownV2Code(text: string): string {
  return text.replace(/[`\\]/g, "\\$&");
}

/** Escape a URL inside MarkdownV2 `(...)` (only `)` and `\`) */
function escapeMarkdownV2Url(url: string): string {
  return url.replace(/[)\\]/g, "\\$&");
}

/** Escape Markdown (legacy) special characters */
function escapeMarkdown(text: string): string {
  return text.replace(/[_*[`]/g, "\\$&");
}

/**
 * Escape text for the given parse mode
 * @example
 * escape("1 < 2", "HTML") // "1 &lt; 2"
 */
function escape(text: string, parseMode: ParseMode): string {
  if (parseMode === "HTML") return escapeHTML(text);
  if (parseMode === "MarkdownV2") return escapeMarkdownV2(text);
  return escapeMarkdown(text);
}

/**
 * Strip HTML tags and decode HTML entities
 * @example
 * stripHTML("<b>a &amp; b</b>") // "a & b"
 */
function stripHTML(text: string): string {
  return unescapeHTML(text.replace(/<[^>]*>/g, ""));
}

/** Unix time in seconds from seconds or a `Date` */
function toUnixTime(time: number | Date): number {
  return Math.floor(time instanceof Date ? time.getTime() / 1000 : time);
}

/**
 * Join formatted strings
 * @example
 * combine([html.bold("Hello"), html.italic("World")], " ") // "<b>Hello</b> <i>World</i>"
 */
function combine(parts: string[], separator: string = ""): string {
  return parts.join(separator);
}

export {
  type CodeLanguage,
  type DateTimeFormat,
  escape,
  escapeHTML,
  unescapeHTML,
  escapeMarkdown,
  escapeMarkdownV2,
  escapeMarkdownV2Code,
  escapeMarkdownV2Url,
  stripHTML,
  toUnixTime,
  combine,
};
