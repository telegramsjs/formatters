import {
  escape,
  escapeHTML,
  escapeMarkdownV2Code,
  escapeMarkdownV2Url,
  unescapeHTML,
  type DateTimeFormat,
} from "./utils";
import type {
  LanguageCode,
  MessageEntity,
  ParseMode,
} from "@telegram.ts/types";

/** Plain text and the entities Telegram would create from formatted text */
interface ParsedText {
  /** Text without markup; entity offsets point into it */
  text: string;
  /** Entities sorted like Telegram sends them: by offset, outer entities first */
  entities: MessageEntity[];
}

/** An entity without its position */
type EntityInput = MessageEntity extends infer E
  ? E extends MessageEntity
    ? Omit<E, "offset" | "length">
    : never
  : never;

type ToggleType = "bold" | "italic" | "underline" | "strikethrough" | "spoiler";

type Markup = readonly [open: string, close: string];

interface Collected {
  entity: MessageEntity;
  order: number;
}

const EMOJI_URL = "tg://emoji?id=";
const TIME_URL = "tg://time?";
const userUrl = (id: number) => `tg://user?id=${id}`;

const byPosition = <T extends { entity: MessageEntity }>(
  a: T,
  b: T,
  order: (item: T) => number,
) =>
  a.entity.offset - b.entity.offset ||
  b.entity.length - a.entity.length ||
  order(a) - order(b);

/** Collects entities in the order they were opened and returns them sorted */
function createCollector() {
  const collected: Collected[] = [];
  let order = 0;
  return {
    next: () => order++,
    add(input: EntityInput, offset: number, end: number, entityOrder: number) {
      if (end > offset)
        collected.push({
          entity: { ...input, offset, length: end - offset } as MessageEntity,
          order: entityOrder,
        });
    },
    sorted: () =>
      collected
        .sort((a, b) => byPosition(a, b, (item) => item.order))
        .map((item) => item.entity),
  };
}

function preEntity(language?: string): EntityInput {
  return language
    ? { type: "pre", language: language as LanguageCode }
    : { type: "pre" };
}

function dateTimeEntity(
  unix: string | null | undefined,
  format: string | null | undefined,
): EntityInput {
  return {
    type: "date_time",
    unix_time: Number(unix ?? 0),
    date_time_format: (format ?? "") as DateTimeFormat,
  };
}

/** `tg://emoji` and `tg://time` links of `![…](…)` become custom emoji and date time, others are links */
function linkEntity(url: string, image: boolean): EntityInput {
  if (image && url.startsWith(EMOJI_URL))
    return {
      type: "custom_emoji",
      custom_emoji_id: url.slice(EMOJI_URL.length),
    };
  if (image && url.startsWith(TIME_URL)) {
    const query = new URLSearchParams(url.slice(TIME_URL.length));
    return dateTimeEntity(query.get("unix"), query.get("format"));
  }
  return { type: "text_link", url };
}

const HTML_TAGS: Record<string, ToggleType | "code"> = {
  "b": "bold",
  "strong": "bold",
  "i": "italic",
  "em": "italic",
  "u": "underline",
  "ins": "underline",
  "s": "strikethrough",
  "strike": "strikethrough",
  "del": "strikethrough",
  "tg-spoiler": "spoiler",
  "code": "code",
};

function parseAttributes(source: string): Record<string, string> {
  const attributes: Record<string, string> = {};
  for (const [, name, ...values] of source.matchAll(
    /([a-z_-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/gi,
  )) {
    attributes[name!.toLowerCase()] = unescapeHTML(
      values.find((v) => v !== undefined) ?? "",
    );
  }
  return attributes;
}

function htmlEntity(
  tag: string,
  attrs: Record<string, string>,
): EntityInput | null {
  switch (tag) {
    case "pre":
      return preEntity();
    case "blockquote":
      return {
        type: "expandable" in attrs ? "expandable_blockquote" : "blockquote",
      };
    case "span":
      return attrs["class"]?.split(/\s+/).includes("tg-spoiler")
        ? { type: "spoiler" }
        : null;
    case "a":
      return linkEntity(attrs["href"] ?? "", false);
    case "tg-emoji":
      return { type: "custom_emoji", custom_emoji_id: attrs["emoji-id"] ?? "" };
    case "tg-time":
      return dateTimeEntity(attrs["unix"], attrs["format"]);
    default: {
      const type = HTML_TAGS[tag];
      return type ? { type } : null;
    }
  }
}

function parseHTML(input: string): ParsedText {
  const tagRe = /<(\/?)([a-z][a-z0-9-]*)([^>]*)>/iy;
  const entityRe = /&(#x[0-9a-f]+|#\d+|lt|gt|amp|quot);/iy;
  const entities = createCollector();
  const stack: {
    tag: string;
    start: number;
    order: number;
    entity: EntityInput | null;
  }[] = [];
  let text = "";

  const close = (open: (typeof stack)[number]) => {
    if (open.entity)
      entities.add(open.entity, open.start, text.length, open.order);
  };

  for (let i = 0; i < input.length;) {
    tagRe.lastIndex = entityRe.lastIndex = i;
    const tag = input[i] === "<" ? tagRe.exec(input) : null;
    const entity = input[i] === "&" ? entityRe.exec(input) : null;

    if (tag) {
      i = tagRe.lastIndex;
      const [, slash, rawName, rawAttrs] = tag;
      const name = rawName!.toLowerCase();
      const parent = stack[stack.length - 1];
      if (slash) {
        const index = stack.map((open) => open.tag).lastIndexOf(name);
        if (index !== -1) stack.splice(index).reverse().forEach(close);
      } else if (name === "br") {
        text += "\n";
      } else if (
        name === "code" &&
        parent?.tag === "pre" &&
        parent.start === text.length
      ) {
        // <pre><code class="language-js"> is one pre entity with a language
        const language = /(?:^|\s)language-(\S+)/.exec(
          parseAttributes(rawAttrs!)["class"] ?? "",
        )?.[1];
        parent.entity = preEntity(language);
        stack.push({
          tag: name,
          start: text.length,
          order: entities.next(),
          entity: null,
        });
      } else {
        stack.push({
          tag: name,
          start: text.length,
          order: entities.next(),
          entity: htmlEntity(name, parseAttributes(rawAttrs!)),
        });
      }
    } else if (entity) {
      text += unescapeHTML(entity[0]);
      i = entityRe.lastIndex;
    } else {
      text += input[i++];
    }
  }

  stack.reverse().forEach(close);
  return { text, entities: entities.sorted() };
}

function parseMarkdown(input: string, legacy: boolean): ParsedText {
  const entities = createCollector();
  const toggles = new Map<ToggleType, { start: number; order: number }>();
  const links: { start: number; order: number; image: boolean }[] = [];
  let quote: {
    start: number;
    end: number;
    order: number;
    expandable: boolean;
  } | null = null;
  let text = "";
  let lineStart = true;

  const toggle = (type: ToggleType) => {
    const open = toggles.get(type);
    if (!open)
      return void toggles.set(type, {
        start: text.length,
        order: entities.next(),
      });
    toggles.delete(type);
    entities.add({ type }, open.start, text.length, open.order);
  };
  const closeQuote = (end: number) => {
    if (!quote) return;
    entities.add(
      { type: quote.expandable ? "expandable_blockquote" : "blockquote" },
      quote.start,
      end,
      quote.order,
    );
    quote = null;
  };
  const readUntil = (
    from: number,
    end: string,
  ): [value: string, next: number] | null => {
    let value = "";
    for (let j = from; j < input.length; j++) {
      if (input.startsWith(end, j)) return [value, j + end.length];
      value +=
        !legacy && input[j] === "\\" && j + 1 < input.length
          ? input[++j]
          : input[j];
    }
    return null;
  };
  const addText = (value: string, entity: EntityInput, next: number) => {
    entities.add(
      entity,
      text.length,
      text.length + value.length,
      entities.next(),
    );
    text += value;
    return next;
  };

  for (let i = 0; i < input.length;) {
    const char = input[i]!;
    const pair = input.slice(i, i + 2);

    if (lineStart && !legacy) {
      lineStart = false;
      const expandable = input.startsWith("**>", i);
      if (expandable || char === ">") {
        if (!quote || expandable) {
          closeQuote(quote?.end ?? text.length);
          quote = {
            start: text.length,
            end: text.length,
            order: entities.next(),
            expandable,
          };
        }
        i += expandable ? 3 : 1;
        continue;
      }
      closeQuote(quote?.end ?? 0);
    }

    if (
      char === "\\" &&
      i + 1 < input.length &&
      (!legacy || /[_*`[\\]/.test(input[i + 1]!))
    ) {
      text += input[i + 1];
      i += 2;
    } else if (char === "\n") {
      if (quote) quote.end = text.length;
      text += char;
      lineStart = true;
      i++;
    } else if (input.startsWith("```", i) && readUntil(i + 3, "```")) {
      const [raw, next] = readUntil(i + 3, "```")!;
      const firstLine = /^([^\s`]*)\n/.exec(raw);
      const body = (firstLine ? raw.slice(firstLine[0].length) : raw).replace(
        /\n$/,
        "",
      );
      i = addText(body, preEntity(firstLine?.[1]), next);
    } else if (char === "`" && readUntil(i + 1, "`")) {
      const [body, next] = readUntil(i + 1, "`")!;
      i = addText(body, { type: "code" }, next);
    } else if (char === "*") {
      toggle("bold");
      i++;
    } else if (char === "_") {
      const underline = !legacy && pair === "__";
      toggle(underline ? "underline" : "italic");
      i += underline ? 2 : 1;
    } else if (!legacy && char === "~") {
      toggle("strikethrough");
      i++;
    } else if (!legacy && pair === "||") {
      const atLineEnd = i + 2 === input.length || input[i + 2] === "\n";
      if (quote && atLineEnd && !toggles.has("spoiler")) {
        quote.expandable = true;
        closeQuote(text.length);
      } else toggle("spoiler");
      i += 2;
    } else if (!legacy && char === "\r") {
      i++; // separates ambiguous markers: ___italic underline_\r__
    } else if (char === "[" || (!legacy && pair === "![")) {
      links.push({
        start: text.length,
        order: entities.next(),
        image: char === "!",
      });
      i += char === "!" ? 2 : 1;
    } else if (pair === "](" && links.length && readUntil(i + 2, ")")) {
      const [url, next] = readUntil(i + 2, ")")!;
      const link = links.pop()!;
      entities.add(
        linkEntity(url, link.image),
        link.start,
        text.length,
        link.order,
      );
      i = next;
    } else {
      text += char;
      i++;
    }
  }

  closeQuote(text.length);
  return { text, entities: entities.sorted() };
}

/**
 * Parse formatted text into plain text and entities, the same way Telegram does (UTF-16 offsets)
 * @example
 * parse("<b>Hello <i>world</i></b>", "HTML")
 * // { text: "Hello world", entities: [{ type: "bold", offset: 0, length: 11 }, { type: "italic", offset: 6, length: 5 }] }
 */
function parse(text: string, parseMode: ParseMode): ParsedText {
  return parseMode === "HTML"
    ? parseHTML(text)
    : parseMarkdown(text, parseMode === "Markdown");
}

/**
 * Entities of formatted text
 * @example
 * parseEntities("*bold*", "MarkdownV2") // [{ type: "bold", offset: 0, length: 4 }]
 */
function parseEntities(text: string, parseMode: ParseMode): MessageEntity[] {
  return parse(text, parseMode).entities;
}

/**
 * Length of formatted text as Telegram counts it: UTF-16 code units without markup
 * @example
 * getTextLength("<b>Hi</b> &amp; bye") // 8
 */
function getTextLength(text: string, parseMode: ParseMode = "HTML"): number {
  return parse(text, parseMode).text.length;
}

const htmlTag = (name: string, attrs = ""): Markup => [
  `<${name}${attrs}>`,
  `</${name}>`,
];
const attr = (name: string, value: string | number) =>
  ` ${name}="${escapeHTML(String(value))}"`;

const HTML_MARKUP: Partial<Record<MessageEntity["type"], Markup>> = {
  bold: htmlTag("b"),
  italic: htmlTag("i"),
  underline: htmlTag("u"),
  strikethrough: htmlTag("s"),
  spoiler: htmlTag("tg-spoiler"),
  code: htmlTag("code"),
  blockquote: htmlTag("blockquote"),
  expandable_blockquote: htmlTag("blockquote", " expandable"),
};

const MARKDOWN_V2_MARKUP: Partial<Record<MessageEntity["type"], Markup>> = {
  bold: ["*", "*"],
  italic: ["_", "_"],
  underline: ["__", "__"],
  strikethrough: ["~", "~"],
  spoiler: ["||", "||"],
  code: ["`", "`"],
  blockquote: [">", ""],
  expandable_blockquote: ["**>", "||"],
};

const MARKDOWN_MARKUP: Partial<Record<MessageEntity["type"], Markup>> = {
  bold: ["*", "*"],
  italic: ["_", "_"],
  code: ["`", "`"],
};

function htmlMarkup(entity: MessageEntity): Markup | undefined {
  switch (entity.type) {
    case "pre":
      return entity.language
        ? [
            `<pre><code class="language-${escapeHTML(entity.language)}">`,
            "</code></pre>",
          ]
        : htmlTag("pre");
    case "text_link":
    case "text_mention":
      return htmlTag(
        "a",
        attr(
          "href",
          entity.type === "text_link" ? entity.url : userUrl(entity.user.id),
        ),
      );
    case "custom_emoji":
      return htmlTag("tg-emoji", attr("emoji-id", entity.custom_emoji_id));
    case "date_time":
      return htmlTag(
        "tg-time",
        attr("unix", entity.unix_time) +
          (entity.date_time_format
            ? attr("format", entity.date_time_format)
            : ""),
      );
    default:
      return HTML_MARKUP[entity.type];
  }
}

function markdownMarkup(
  entity: MessageEntity,
  v2: boolean,
): Markup | undefined {
  const url = (value: string) => (v2 ? escapeMarkdownV2Url(value) : value);
  switch (entity.type) {
    case "pre":
      return [`\`\`\`${entity.language ?? ""}\n`, "\n```"];
    case "text_link":
      return ["[", `](${url(entity.url)})`];
    case "text_mention":
      return ["[", `](${userUrl(entity.user.id)})`];
    case "custom_emoji":
      return v2
        ? ["![", `](${EMOJI_URL}${url(entity.custom_emoji_id)})`]
        : undefined;
    case "date_time": {
      const format = entity.date_time_format
        ? `&format=${entity.date_time_format}`
        : "";
      return v2
        ? ["![", `](${TIME_URL}unix=${entity.unix_time}${format})`]
        : undefined;
    }
    default:
      return (v2 ? MARKDOWN_V2_MARKUP : MARKDOWN_MARKUP)[entity.type];
  }
}

/**
 * Convert plain text and its entities (e.g. of a received message) to escaped formatted text
 * @example
 * entitiesToFormatted("Hello world", [{ type: "bold", offset: 0, length: 5 }]) // "<b>Hello</b> world"
 */
function entitiesToFormatted(
  text: string,
  entities: MessageEntity[],
  parseMode: ParseMode = "HTML",
): string {
  const v2 = parseMode === "MarkdownV2";
  const items = entities
    .map((entity, index) => ({
      entity,
      index,
      end: entity.offset + entity.length,
      markup:
        parseMode === "HTML" ? htmlMarkup(entity) : markdownMarkup(entity, v2),
    }))
    .filter(
      (item): item is typeof item & { markup: Markup } =>
        !!item.markup &&
        item.entity.length > 0 &&
        item.entity.offset >= 0 &&
        item.end <= text.length,
    )
    .sort((a, b) => byPosition(a, b, (item) => item.index));

  const stack: typeof items = [];
  let out = "";
  let markerEnd = -1;
  let next = 0;

  const emit = (marker: string) => {
    if (!marker) return;
    // `_` right after `__` (or the other way round) needs a \r between them, Telegram ignores it
    if (
      v2 &&
      marker[0] === "_" &&
      markerEnd === out.length &&
      out.endsWith("_")
    )
      out += "\r";
    out += marker;
    markerEnd = out.length;
  };
  const open = (item: (typeof items)[number]) => {
    stack.push(item);
    emit(item.markup[0]);
  };
  const isIn = (...types: MessageEntity["type"][]) =>
    stack.some((item) => types.includes(item.entity.type));

  for (let pos = 0; pos <= text.length; pos++) {
    // Close entities ending here; inner ones that continue are closed and reopened to keep markup nested
    const reopen: typeof items = [];
    while (stack.some((item) => item.end <= pos)) {
      const top = stack.pop()!;
      emit(top.markup[1]);
      if (top.end > pos) reopen.unshift(top);
    }
    reopen.forEach(open);
    while (items[next]?.entity.offset === pos) open(items[next++]!);
    if (pos === text.length) break;

    const char = text[pos]!;
    if (!isIn("code", "pre")) out += escape(char, parseMode);
    else
      out += v2
        ? escapeMarkdownV2Code(char)
        : parseMode === "HTML"
          ? escapeHTML(char)
          : char;
    if (v2 && char === "\n" && isIn("blockquote", "expandable_blockquote"))
      out += ">";
  }
  return out;
}

export {
  type ParsedText,
  type EntityInput,
  parse,
  parseEntities,
  getTextLength,
  entitiesToFormatted,
};
