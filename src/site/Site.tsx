// The frame of every page: one navigation bar with the home page and the four pages, and the page.
import type { SiteData } from "../../lib/content";
import { HomePage } from "./HomePage";
import { LoopPage } from "./LoopPage";
import { PostmortemPage } from "./PostmortemPage";
import { WordsPage } from "./WordsPage";
import { WriteupPage } from "./WriteupPage";

/** The four pages, in the order of the bar and of the cards on the home page. */
export const PAGES = [
  { id: "writeup", label: "Write-up", path: "write-up/" },
  { id: "loop", label: "The loop", path: "loop/" },
  { id: "postmortem", label: "Post-mortem", path: "post-mortem/" },
  { id: "words", label: "Definitions", path: "words/" },
] as const;

export type PageId = (typeof PAGES)[number]["id"] | "home";

export function isPage(value: string): value is PageId {
  return value === "home" || PAGES.some((p) => p.id === value);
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
            <li className="bar-home">
              <a href={home} aria-current={page === "home" ? "page" : undefined}>
                {data.page.siteTitle}
              </a>
            </li>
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
        {page === "home" && <HomePage data={data} home={home} />}
        {page === "loop" && <LoopPage data={data} home={home} />}
        {page === "postmortem" && <PostmortemPage data={data} home={home} />}
        {page === "words" && <WordsPage data={data} />}
        {page === "writeup" && <WriteupPage data={data} />}
      </main>
    </>
  );
}
