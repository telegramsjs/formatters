import * as htmlFormatters from "./html";
import * as markdownv2Formatters from "./markdownv2";
import * as markdownFormatters from "./markdown";

export const html = htmlFormatters;
export const markdownv2 = markdownv2Formatters;
export const markdown = markdownFormatters;
/** Version of @telegram.ts/formatters */
export const version = "3.0.0";

export * from "./utils";
export * from "./parser";
export * from "./constants";

export default { html, markdownv2, markdown, version };
