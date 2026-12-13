// The frame of every page: one navigation bar with four entries, the page, and the ledger line.
import type { SiteData } from "../../lib/content";
import { LoopPage } from "./LoopPage";
import { PostmortemPage } from "./PostmortemPage";
import { WordsPage } from "./WordsPage";
import { WriteupPage } from "./WriteupPage";

export const PAGES = [
  { id: "loop", label: "The loop", path: "" },
  { id: "postmortem", label: "Post-mortem", path: "post-mortem/" },
  { id: "words", label: "Ten words", path: "words/" },
  { id: "writeup", label: "The write-up", path: "write-up/" },
] as const;

export type PageId = (typeof PAGES)[number]["id"];

export function isPage(value: string): value is PageId {
  return PAGES.some((p) => p.id === value);
}

export function Site({ data, page, home }: { data: SiteData; page: PageId; home: string }) {
  return (
    <>
      <a className="skip" href="#main">
        Skip to the page
      </a>
      <header className="bar">
        <nav aria-label="Pages">
          <ul>
            {PAGES.map((p) => (
              <li key={p.id}>
                <a href={`${home}${p.path}`} aria-current={p.id === page ? "page" : undefined}>
                  {p.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="main">
        {page === "loop" && <LoopPage data={data} home={home} />}
        {page === "postmortem" && <PostmortemPage data={data} home={home} />}
        {page === "words" && <WordsPage data={data} />}
        {page === "writeup" && <WriteupPage data={data} />}
      </main>
      <footer className="foot">
        <p>
          Ledger <a href={`${data.pin.source}/tree/${data.pin.tag}`}>{data.pin.tag}</a>
          {". "}
          {data.countsChecked} counts checked by id when the site was built.
        </p>
      </footer>
    </>
  );
}
