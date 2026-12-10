import type { MessageEntity, ParseMode } from "@telegram.ts/types";
import { entitiesToFormatted, type EntityInput } from "./parser";
import { escape } from "./utils";

/** @internal Escaped `text` wrapped in the markup of one entity */
export function formatEntity(
  parseMode: ParseMode,
  text: string,
  entity: EntityInput,
): string {
  return entitiesToFormatted(
    text,
    [{ ...entity, offset: 0, length: text.length } as MessageEntity],
    parseMode,
  );
}

/** @internal Already formatted items as a bulleted or numbered list */
export function formatList(
  parseMode: ParseMode,
  items: string[],
  ordered: boolean,
): string {
  return items
    .map(
      (item, index) =>
        (ordered ? escape(`${index + 1}. `, parseMode) : "• ") + item,
    )
    .join("\n");
}
