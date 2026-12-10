import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  html,
  markdownv2,
  markdown,
  version,
  parse,
  escape,
  escapeHTML,
  unescapeHTML,
  escapeMarkdownV2,
  stripHTML,
  SupportedLanguages,
} from "../dist/index.mjs";

describe("html", () => {
  test("basic styles escape text", () => {
    assert.equal(html.bold("a<b"), "<b>a&lt;b</b>");
    assert.equal(html.italic("x"), "<i>x</i>");
    assert.equal(html.underline("x"), "<u>x</u>");
    assert.equal(html.strikethrough("x"), "<s>x</s>");
    assert.equal(html.spoiler("x"), "<tg-spoiler>x</tg-spoiler>");
    assert.equal(html.blockquote("x"), "<blockquote>x</blockquote>");
    assert.equal(
      html.expandableBlockquote("x"),
      "<blockquote expandable>x</blockquote>",
    );
  });

  test("links, mentions, code, emoji", () => {
    assert.equal(
      html.inlineURL("G", 'https://g.com/?a="1"'),
      '<a href="https://g.com/?a=&quot;1&quot;">G</a>',
    );
    assert.equal(
      html.inlineMention("John", 1),
      '<a href="tg://user?id=1">John</a>',
    );
    assert.equal(html.inlineCode("<x>"), "<code>&lt;x&gt;</code>");
    assert.equal(
      html.codeBlock("x", "js"),
      '<pre><code class="language-js">x</code></pre>',
    );
    assert.equal(html.codeBlock("x"), "<pre>x</pre>");
    assert.equal(
      html.inlineEmoji("👍", "5"),
      '<tg-emoji emoji-id="5">👍</tg-emoji>',
    );
  });

  test("dateTime accepts seconds and Date", () => {
    assert.equal(
      html.dateTime("now", 1647531900, "wDT"),
      '<tg-time unix="1647531900" format="wDT">now</tg-time>',
    );
    assert.equal(
      html.dateTime("now", new Date(1500)),
      '<tg-time unix="1">now</tg-time>',
    );
  });

  test("combine and list", () => {
    assert.equal(
      html.combine([html.bold("a"), html.italic("b")], " "),
      "<b>a</b> <i>b</i>",
    );
    assert.equal(html.list(["a", "b"]), "• a\n• b");
    assert.equal(html.list(["a", "b"], true), "1. a\n2. b");
  });
});

describe("markdownv2", () => {
  test("basic styles escape text", () => {
    assert.equal(markdownv2.bold("1.5"), "*1\\.5*");
    assert.equal(markdownv2.italic("x"), "_x_");
    assert.equal(markdownv2.underline("x"), "__x__");
    assert.equal(markdownv2.strikethrough("x"), "~x~");
    assert.equal(markdownv2.spoiler("x"), "||x||");
  });

  test("blockquotes prefix every line; expandable ends with ||", () => {
    assert.equal(markdownv2.blockquote("a\nb"), ">a\n>b");
    assert.equal(markdownv2.expandableBlockquote("a\nb"), "**>a\n>b||");
    assert.deepEqual(
      parse(markdownv2.expandableBlockquote("a\nb"), "MarkdownV2").entities,
      [{ type: "expandable_blockquote", offset: 0, length: 3 }],
    );
  });

  test("code escapes only ` and \\", () => {
    assert.equal(markdownv2.inlineCode("a.b`c\\"), "`a.b\\`c\\\\`");
    assert.equal(markdownv2.codeBlock("x`", "js"), "```js\nx\\`\n```");
    assert.equal(markdownv2.codeBlock("x"), "```\nx\n```");
  });

  test("links escape ) and \\ in the URL", () => {
    assert.equal(
      markdownv2.inlineURL("a.b", "https://x.y/(1)"),
      "[a\\.b](https://x.y/(1\\))",
    );
    assert.equal(markdownv2.inlineMention("J", 1), "[J](tg://user?id=1)");
    assert.equal(markdownv2.inlineEmoji("👍", "5"), "![👍](tg://emoji?id=5)");
  });

  test("dateTime", () => {
    assert.equal(
      markdownv2.dateTime("now", 10, "r"),
      "![now](tg://time?unix=10&format=r)",
    );
    assert.equal(markdownv2.dateTime("now", 10), "![now](tg://time?unix=10)");
  });

  test("list escapes the ordered dot", () => {
    assert.equal(markdownv2.list(["a"], true), "1\\. a");
  });

  test("every formatter output parses back to its own text", () => {
    const text = "Hi (1.5) _x_";
    for (const name of [
      "bold",
      "italic",
      "underline",
      "strikethrough",
      "spoiler",
      "inlineCode",
    ]) {
      assert.equal(
        parse(markdownv2[name](text), "MarkdownV2").text,
        text,
        name,
      );
    }
  });
});

describe("markdown (legacy)", () => {
  test("styles and code block", () => {
    assert.equal(markdown.bold("a_b"), "*a\\_b*");
    assert.equal(markdown.italic("x"), "_x_");
    assert.equal(markdown.inlineURL("x", "https://a.b"), "[x](https://a.b)");
    assert.equal(markdown.codeBlock("x", "js"), "```js\nx\n```");
    assert.deepEqual(
      parse(markdown.codeBlock("x", "js"), "Markdown").entities,
      [{ type: "pre", offset: 0, length: 1, language: "js" }],
    );
  });
});

describe("utils", () => {
  test("escape / unescape HTML", () => {
    assert.equal(
      escapeHTML('<a href="x">&</a>'),
      "&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;",
    );
    assert.equal(unescapeHTML("&lt;&gt;&amp;&quot;&#65;&#x42;"), '<>&"AB');
    assert.equal(stripHTML("<b>a &amp; b</b>"), "a & b");
  });

  test("escape by parse mode", () => {
    assert.equal(escape("1.5", "MarkdownV2"), escapeMarkdownV2("1.5"));
    assert.equal(escape("<", "HTML"), "&lt;");
    assert.equal(escape("_", "Markdown"), "\\_");
  });

  test("supported languages are exported", () => {
    assert.ok(SupportedLanguages.JavaScript.includes("js"));
  });
});

test("version matches package.json", () => {
  const pkg = JSON.parse(
    readFileSync(new URL("../package.json", import.meta.url), "utf8"),
  );
  assert.equal(version, pkg.version);
});
