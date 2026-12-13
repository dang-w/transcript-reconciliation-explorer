// Page 1, the loop: six fixed headings, three laps. A lap changes the six texts only.
import { type MouseEvent, useEffect, useState } from "react";
import type { Count, SiteBox, SiteData, Term } from "../../lib/content";
import { inline, Sources, TermEntry } from "./parts";

/** The lap of an address: "?lap=2" is the second lap. No lap, or a lap that does not exist, is the first. */
export function lapOf(search: string, laps: number): number {
  const n = Number(new URLSearchParams(search).get("lap"));
  return Number.isInteger(n) && n >= 1 && n <= laps ? n : 1;
}

function lapHref(n: number): string {
  return `?lap=${n}`;
}

// The loop is read clockwise: 1, 2, 3 across the top, then 4, 5, 6 back along the bottom.
const ARROWS: Record<number, string> = { 1: "→", 2: "→", 3: "↓", 4: "←", 5: "←", 6: "↑" };

function CountLine({ count }: { count: Count }) {
  return (
    <li>
      <span className="count-value">
        {count.value}
        {count.of === null ? "" : ` of ${count.of}`}
      </span>
      <code className="count-id">{count.id}</code>
    </li>
  );
}

function Box({
  box,
  name,
  mark,
  term,
  home,
}: {
  box: SiteBox;
  name: string;
  mark: string | null;
  term: Term | null;
  home: string;
}) {
  const [open, setOpen] = useState(false);
  const id = `step-${box.step}`;
  const entryId = `${id}-word`;
  return (
    <section className="box" data-step={box.step} aria-labelledby={id}>
      <h3 id={id}>
        <span className="box-n">{box.step}</span>
        <span className="box-name">{name}</span>
        <span className="box-arrow" aria-hidden="true">
          {ARROWS[box.step]}
        </span>
      </h3>
      {mark !== null && <p className="box-mark">{mark}</p>}
      <p className="box-text">{inline(box.text)}</p>
      {term !== null && (
        <div className="box-term" data-open={open}>
          <p>
            <span className="label">Word</span>
            <button
              type="button"
              className="term"
              aria-expanded={open}
              aria-controls={entryId}
              onClick={() => setOpen(!open)}
            >
              {term.word}
            </button>
          </p>
          {open && (
            <div className="box-entry" id={entryId}>
              <TermEntry term={term} />
              <p className="box-entry-link">
                <a href={`${home}words/#${term.id}`}>{term.word} in Definitions</a>
              </p>
            </div>
          )}
        </div>
      )}
      {box.detail !== null && (
        <details>
          <summary>More detail</summary>
          <p>{inline(box.detail)}</p>
        </details>
      )}
      {box.counts.length > 0 && (
        <details>
          <summary>Ledger ids ({box.counts.length})</summary>
          <ul className="counts">
            {box.counts.map((c, i) => (
              <CountLine key={`${c.id}-${i}`} count={c} />
            ))}
          </ul>
        </details>
      )}
      <Sources sources={box.sources} />
    </section>
  );
}

export function LoopPage({ data, home }: { data: SiteData; home: string }) {
  const [lapNumber, setLapNumber] = useState(() => lapOf(window.location.search, data.laps.length));
  useEffect(() => {
    const onPop = () => setLapNumber(lapOf(window.location.search, data.laps.length));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [data.laps.length]);
  const lap = data.laps[lapNumber - 1];
  if (lap === undefined) return null;

  const go = (event: MouseEvent<HTMLAnchorElement>, n: number) => {
    // A click with a modifier key opens the lap in a new tab or window, as a link does.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.history.pushState(null, "", lapHref(n));
    setLapNumber(n);
  };

  return (
    <>
      <header className="intro">
        <h1>{data.page.siteTitle}</h1>
        <p className="intro-sentence">{data.page.loop.sentence}</p>
        <p className="intro-scope">{data.page.loop.scope}</p>
      </header>

      <nav className="laps" aria-label="Laps">
        <ol>
          {data.laps.map((l, i) => (
            <li key={l.id}>
              <a
                href={lapHref(i + 1)}
                aria-current={i + 1 === lapNumber ? "true" : undefined}
                onClick={(e) => go(e, i + 1)}
              >
                <span className="lap-n">Lap {i + 1}</span>
                <span className="lap-title">{l.title}</span>
                <span className="lap-dates">{l.dates}</span>
              </a>
            </li>
          ))}
        </ol>
        <p className="lap-note">{data.page.loop.lapNote}</p>
      </nav>

      <section aria-labelledby="lap-heading">
        <h2 id="lap-heading" className="visually-hidden" aria-live="polite">
          Lap {lapNumber}: {lap.title}, {lap.dates}
        </h2>
        <div className="loop">
          {lap.boxes.map((box) => (
            <Box
              key={`${lap.id}-${box.step}`}
              box={box}
              name={data.steps.find((s) => s.n === box.step)?.name ?? ""}
              mark={box.step === 4 ? data.page.loop.step4Mark : null}
              term={data.terms.find((t) => t.id === box.term?.id) ?? null}
              home={home}
            />
          ))}
        </div>
      </section>
    </>
  );
}
