// Parts that more than one page uses.
import type { ReactNode } from "react";
import type { SiteSource, Term } from "../../lib/content";

/** Text with `code` between backticks. The backticks are marks, not text. */
export function inline(text: string): ReactNode[] {
  return text
    .split(/`([^`]+)`/)
    .map((part, i) => (i % 2 === 1 ? <code key={i}>{part}</code> : part));
}

/** The source references of a box or a line. An entry that is a path is a link to that file. */
export function Sources({ sources }: { sources: SiteSource[] }) {
  return (
    <ul className="sources" aria-label="Sources">
      {sources.map((s) => (
        <li key={s.label}>{s.url === null ? s.label : <a href={s.url}>{s.label}</a>}</li>
      ))}
    </ul>
  );
}

/** The four parts of a word: the definition, and three labelled parts. */
export function TermEntry({ term }: { term: Term }) {
  return (
    <>
      <p className="entry-definition">{inline(term.definition)}</p>
      <dl className="entry-parts">
        <div>
          <dt>You already call it</dt>
          <dd>{inline(term.youAlreadyCallIt.text)}</dd>
        </div>
        <div>
          <dt>In this project</dt>
          <dd>{inline(term.inThisProject)}</dd>
        </div>
        <div>
          <dt>The day it was tested</dt>
          <dd>{inline(term.theDayItWasTested)}</dd>
        </div>
      </dl>
    </>
  );
}

/** The three lines at the top of a page: a title and one sentence. */
export function Intro({ title, sentence }: { title: string; sentence?: string }) {
  return (
    <header className="intro">
      <h1>{title}</h1>
      {sentence !== undefined && <p className="intro-sentence">{sentence}</p>}
    </header>
  );
}
