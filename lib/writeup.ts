// Page 4: the author's write-up, from Markdown to HTML when the site is built.
// The text is finished. This step changes no word, no number and no order.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { marked } from "marked";

export function readWriteup(root: string): string {
  return readFileSync(resolve(root, "content/writeup.md"), "utf8");
}

/** The write-up as HTML. Each table gets its own box, so a wide table scrolls sideways in it. */
export function renderWriteup(markdown: string): string {
  const html = marked.parse(markdown, { async: false, gfm: true });
  return html
    .replaceAll(
      "<table>",
      '<div class="table-scroll" role="region" aria-label="Table" tabindex="0"><table>',
    )
    .replaceAll("</table>", "</table></div>");
}
