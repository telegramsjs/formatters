import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
  parse,
  parseEntities,
  getTextLength,
  entitiesToFormatted,
} from "../dist/index.mjs";

const require = createRequire(import.meta.url);

describe("parse: HTML", () => {
  test("nested tags give outer entity first", () => {
    assert.deepEqual(parse("<b>Hello <i>world</i></b>", "HTML"), {
      text: "Hello world",
      entities: [
        { type: "bold", offset: 0, length: 11 },
        { type: "italic", offset: 6, length: 5 },
      ],
    });
  });

  test("tag aliases", () => {
    const types = parseEntities(
      '<strong>a</strong><em>b</em><ins>c</ins><del>d</del><strike>e</strike><span class="tg-spoiler">f</span><tg-spoiler>g</tg-spoiler>',
      "HTML",
    ).map((e) => e.type);
    assert.deepEqual(types, [
      "bold",
      "italic",
      "underline",
      "strikethrough",
      "strikethrough",
      "spoiler",
      "spoiler",
    ]);
  });

  test("HTML entities are decoded and offsets follow decoded text", () => {
    assert.deepEqual(parse("a &lt; b <b>&amp;</b> &#128077;", "HTML"), {
      text: "a < b & 👍",
      entities: [{ type: "bold", offset: 6, length: 1 }],
    });
  });

  test("offsets are UTF-16 code units", () => {
    assert.deepEqual(parseEntities("👍👍 <b>x</b>", "HTML"), [
      { type: "bold", offset: 5, length: 1 },
    ]);
  });

  test("pre with language, links, custom emoji, date time, blockquotes", () => {
    const { text, entities } = parse(
      '<pre><code class="language-js">x</code></pre><a href="https://t.me">t</a><tg-emoji emoji-id="5">👍</tg-emoji><tg-time unix="1647531900" format="wDT">now</tg-time><blockquote>q</blockquote><blockquote expandable>e</blockquote>',
      "HTML",
    );
    assert.equal(text, "xt👍nowqe");
    assert.deepEqual(entities, [
      { type: "pre", offset: 0, length: 1, language: "js" },
      { type: "text_link", offset: 1, length: 1, url: "https://t.me" },
      { type: "custom_emoji", offset: 2, length: 2, custom_emoji_id: "5" },
      {
        type: "date_time",
        offset: 4,
        length: 3,
        unix_time: 1647531900,
        date_time_format: "wDT",
      },
      { type: "blockquote", offset: 7, length: 1 },
      { type: "expandable_blockquote", offset: 8, length: 1 },
    ]);
  });

  test("empty tags make no entity", () => {
    assert.deepEqual(parseEntities("<b></b>x", "HTML"), []);
  });
});

describe("parse: MarkdownV2", () => {
  test("styles, nesting and underline vs italic", () => {
    assert.deepEqual(parse("*bold _it_* __u__ ~s~ ||sp||", "MarkdownV2"), {
      text: "bold it u s sp",
      entities: [
        { type: "bold", offset: 0, length: 7 },
        { type: "italic", offset: 5, length: 2 },
        { type: "underline", offset: 8, length: 1 },
        { type: "strikethrough", offset: 10, length: 1 },
        { type: "spoiler", offset: 12, length: 2 },
      ],
    });
  });

  test("escapes", () => {
    assert.deepEqual(parse("1\\.5 \\*not bold\\*", "MarkdownV2"), {
      text: "1.5 *not bold*",
      entities: [],
    });
  });

  test("code and pre keep escaped backticks", () => {
    assert.deepEqual(parse("`a\\`b` ```py\nprint(1)\n```", "MarkdownV2"), {
      text: "a`b print(1)",
      entities: [
        { type: "code", offset: 0, length: 3 },
        { type: "pre", offset: 4, length: 8, language: "py" },
      ],
    });
  });

  test("links, custom emoji and date time", () => {
    assert.deepEqual(
      parse(
        "[l](https://a.b/\\)) ![👍](tg://emoji?id=5) ![now](tg://time?unix=10&format=r)",
        "MarkdownV2",
      ),
      {
        text: "l 👍 now",
        entities: [
          { type: "text_link", offset: 0, length: 1, url: "https://a.b/)" },
          { type: "custom_emoji", offset: 2, length: 2, custom_emoji_id: "5" },
          {
            type: "date_time",
            offset: 5,
            length: 3,
            unix_time: 10,
            date_time_format: "r",
          },
        ],
      },
    );
  });

  test("blockquote spans consecutive > lines; **> ... || is expandable", () => {
    assert.deepEqual(parse(">q1\n>q2\nafter\n**>e1\n>e2||", "MarkdownV2"), {
      text: "q1\nq2\nafter\ne1\ne2",
      entities: [
        { type: "blockquote", offset: 0, length: 5 },
        { type: "expandable_blockquote", offset: 12, length: 5 },
      ],
    });
  });
});

describe("parse: Markdown (legacy)", () => {
  test("bold, italic, code, links; no underline or escapes of other chars", () => {
    assert.deepEqual(parse("*b* _i_ `c` [l](https://a.b) ~x~", "Markdown"), {
      text: "b i c l ~x~",
      entities: [
        { type: "bold", offset: 0, length: 1 },
        { type: "italic", offset: 2, length: 1 },
        { type: "code", offset: 4, length: 1 },
        { type: "text_link", offset: 6, length: 1, url: "https://a.b" },
      ],
    });
  });
});

describe("getTextLength", () => {
  test("counts text without markup", () => {
    assert.equal(getTextLength("<b>Hi</b> &amp; bye"), 8);
    assert.equal(getTextLength("*Hi* \\& bye", "MarkdownV2"), 8);
  });
});

describe("entitiesToFormatted", () => {
  const entities = [
    { type: "bold", offset: 0, length: 11 },
    { type: "italic", offset: 6, length: 5 },
  ];

  test("HTML escapes text", () => {
    assert.equal(
      entitiesToFormatted("Hello world", entities, "HTML"),
      "<b>Hello <i>world</i></b>",
    );
    assert.equal(
      entitiesToFormatted(
        "a <b> & c",
        [{ type: "italic", offset: 2, length: 3 }],
        "HTML",
      ),
      "a <i>&lt;b&gt;</i> &amp; c",
    );
  });

  test("MarkdownV2 escapes text and code", () => {
    assert.equal(
      entitiesToFormatted(
        "1.5 a`b",
        [{ type: "code", offset: 4, length: 3 }],
        "MarkdownV2",
      ),
      "1\\.5 `a\\`b`",
    );
  });

  test("overlapping entities are split to stay nested", () => {
    const out = entitiesToFormatted(
      "abcd",
      [
        { type: "bold", offset: 0, length: 3 },
        { type: "italic", offset: 2, length: 2 },
      ],
      "HTML",
    );
    assert.equal(out, "<b>ab<i>c</i></b><i>d</i>");
  });

  test("italic right after underline is separated with \\r", () => {
    const out = entitiesToFormatted(
      "ab",
      [
        { type: "underline", offset: 0, length: 2 },
        { type: "italic", offset: 0, length: 2 },
      ],
      "MarkdownV2",
    );
    assert.equal(out, "__\r_ab_\r__");
    assert.deepEqual(
      parse(out, "MarkdownV2")
        .entities.map((e) => e.type)
        .sort(),
      ["italic", "underline"],
    );
  });

  test("received message entities round-trip through every mode", () => {
    const text = "Hi Bob, see docs: code\nquote line\nend 👍";
    const received = [
      { type: "bold", offset: 0, length: 2 },
      {
        type: "text_mention",
        offset: 3,
        length: 3,
        user: { id: 42, is_bot: false, first_name: "Bob" },
      },
      {
        type: "text_link",
        offset: 12,
        length: 4,
        url: "https://telegramsjs.dev",
      },
      { type: "code", offset: 18, length: 4 },
      { type: "blockquote", offset: 23, length: 10 },
      {
        type: "custom_emoji",
        offset: 38,
        length: 2,
        custom_emoji_id: "5368324170671202286",
      },
    ];
    for (const mode of ["HTML", "MarkdownV2"]) {
      const formatted = entitiesToFormatted(text, received, mode);
      const parsed = parse(formatted, mode);
      assert.equal(parsed.text, text, mode);
      assert.deepEqual(
        parsed.entities,
        received.map((e) =>
          e.type === "text_mention"
            ? {
                type: "text_link",
                offset: e.offset,
                length: e.length,
                url: "tg://user?id=42",
              }
            : e,
        ),
        mode,
      );
    }
  });
});

test("CommonJS build exposes the same API", () => {
  const cjs = require("../dist/index.js");
  assert.equal(typeof cjs.parse, "function");
  assert.equal(typeof cjs.html.bold, "function");
  assert.equal(cjs.default.html, cjs.html);
});
