# Changelog

# **3.0.0 - (2026-12-10)**

## **Updates**

- Support Bot API `10.5` (same as `telegramsjs@4.16.0`)
- Bump version `@telegram.ts/types@1.34.0`
- Code style and `tsconfig` unified with `telegramsjs` (`.prettierrc`, strict compiler options)

## **Features**

- **html / markdownv2:** new function `dateTime(text, time, format?)` for the `date_time` entity (`<tg-time>` / `tg://time`); `time` accepts Unix seconds or a `Date`
- **Parser:** new function `parse(text, parseMode)` that returns `{ text, entities }` exactly like Telegram: nested entities, UTF-16 offsets, HTML entities (`&lt;`, `&#128077;`…), escapes
- **Parser:** support for `<tg-time>`, `<tg-emoji>`, `<ins>`, `<br>`, `tg://time` and `tg://emoji` links, `**>`…`||` expandable quotes and the `\r` separator in MarkdownV2
- **entitiesToFormatted:** supports every entity type (`text_mention`, `custom_emoji`, `date_time`, quotes), escapes plain text for the target parse mode and keeps overlapping entities correctly nested
- **Utils:** new functions `escape(text, parseMode)`, `unescapeHTML`, `escapeMarkdownV2Code`, `escapeMarkdownV2Url`, `toUnixTime`; new type `DateTimeFormat`
- **Constants:** `SupportedLanguages` and `TypeSupportedLanguages` are exported; `codeBlock` suggests these languages
- **Tests:** `node:test` suite for formatters, parser and both CommonJS / ESM builds; GitHub Actions CI on Node.js 18–24

## **Bug Fixes**

- **markdownv2:** `inlineCode` and `codeBlock` escape `` ` `` and `\`, as Telegram requires inside code
- **markdownv2:** `inlineURL` and `inlineEmoji` escape only `)` and `\` in the URL instead of every special character
- **markdownv2:** `blockquote` prefixes every line with `>`; `expandableBlockquote` ends with `||` so it is really expandable
- **markdown:** `codeBlock` puts the language and the code on separate lines (was ` ```jscode``` `)
- **html:** `inlineEmoji` escapes the emoji and its ID
- **Parser:** offsets of nested and repeated entities were wrong, and overlapping entities were dropped
- **getTextLength:** counted the markup for MarkdownV2 / Markdown

## **Breaking Changes**

- **Parser:** `calculateOffset` and `mergeEntities` are removed; use `parse()`
- **Parser:** `parseEntities` returns entities sorted like Telegram (offset, outer first) and no longer drops nested ones
- **entitiesToFormatted:** the plain text is now escaped
- **html:** `spoiler` and `entitiesToFormatted` write spoilers as `<tg-spoiler>` (was `<span class="tg-spoiler">`)
- **getTextLength / stripHTML:** HTML entities are decoded before counting (`&amp;` is 1 character)
- **markdownv2:** output of `inlineCode`, `codeBlock`, `inlineURL`, `blockquote`, `expandableBlockquote` changed (see Bug Fixes)
