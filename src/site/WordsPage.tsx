// Page 3, the definitions: four base words from the write-up, then the list in order with the dates, and the entry of the selected word.
// The address of a word is its anchor: "words/#pre-registration".
import { useEffect, useRef, useState } from "react";
import type { SiteData } from "../../lib/content";
import { Intro, TermEntry } from "./parts";

const wordOf = (hash: string) => decodeURIComponent(hash.replace(/^#/, ""));

export function WordsPage({ data }: { data: SiteData }) {
  const [hash, setHash] = useState(() => wordOf(window.location.hash));
  const entry = useRef<HTMLElement>(null);
  useEffect(() => {
    const onChange = () => setHash(wordOf(window.location.hash));
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  // An address that names a word moves the page to its entry. On a phone the entry is below the list.
  useEffect(() => {
    if (hash !== "") entry.current?.scrollIntoView?.({ block: "nearest" });
  }, [hash]);

  const term = data.terms.find((t) => t.id === hash) ?? data.terms[0];
  if (term === undefined) return null;
  return (
    <>
      <Intro title={data.page.words.title} sentence={data.page.words.sentence} />
      <section className="base-words" aria-labelledby="base-words">
        <h2 id="base-words">{data.page.words.baseTitle}</h2>
        <dl>
          {data.page.words.base.map((b) => (
            <div key={b.word}>
              <dt>{b.word}</dt>
              <dd>{b.definition}</dd>
            </div>
          ))}
        </dl>
      </section>
      <h2 className="words-heading">{data.page.words.termsTitle}</h2>
      <div className="words">
        <nav aria-label="Words">
          <ol>
            {data.terms.map((t) => (
              <li key={t.id}>
                <a href={`#${t.id}`} aria-current={t.id === term.id ? "true" : undefined}>
                  <span className="word-name">{t.word}</span>
                  <span className="word-date">{t.firstNeeded}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <article className="entry" id={term.id} ref={entry} aria-labelledby="entry-word">
          <h2 id="entry-word" aria-live="polite">
            {term.word}
          </h2>
          <p className="entry-date">
            <span className="label">First needed</span>
            {term.firstNeeded}
          </p>
          <TermEntry term={term} />
        </article>
      </div>
    </>
  );
}
