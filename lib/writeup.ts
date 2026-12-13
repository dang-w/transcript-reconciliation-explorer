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
  let n = 0;
  return html
    .replaceAll("<h2>", () => `<h2 id="section-${++n}">`)
    .replaceAll(
      "<table>",
      '<div class="table-scroll" role="region" aria-label="Table" tabindex="0"><table>',
    )
    .replaceAll("</table>", "</table></div>");
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&#39;": "'",
  "&quot;": '"',
  "&lt;": "<",
  "&gt;": ">",
};

/** The second-level headings of the rendered write-up, in order, for its list of contents. */
export function writeupHeadings(html: string): { id: string; text: string }[] {
  return [...html.matchAll(/<h2 id="([^"]+)">(.*?)<\/h2>/g)].map((m) => ({
    id: m[1] ?? "",
    text: (m[2] ?? "")
      .replace(/<[^>]+>/g, "")
      .replace(/&(?:amp|#39|quot|lt|gt);/g, (e) => ENTITIES[e] ?? e),
  }));
}
