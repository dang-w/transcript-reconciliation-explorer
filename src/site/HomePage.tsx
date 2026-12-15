// The home page: what the experiment was, what the site is, an index of the four pages,
// and links to the records outside the site.
// The index is a list of rows, so that it does not look like the boxes of the loop.
import type { SiteData } from "../../lib/content";
import { PAGES } from "./Site";

export function HomePage({ data, home }: { data: SiteData; home: string }) {
  const text = data.page.home;
  return (
    <>
      <header className="intro">
        <h1>{data.page.siteTitle}</h1>
        <p className="intro-sentence">{text.sentence}</p>
      </header>

      <section className="home-part" aria-labelledby="home-experiment">
        <h2 id="home-experiment">{text.experimentTitle}</h2>
        <ul className="home-definitions">
          {text.definitions.map((d) => (
            <li key={d.word}>
              <strong>{d.word}</strong>: {d.text}
            </li>
          ))}
        </ul>
        {text.experiment.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <p className="home-scope">{text.scope}</p>
      </section>

      <section className="home-part" aria-labelledby="home-site">
        <h2 id="home-site">{text.siteTitle}</h2>
        {text.site.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <ol className="cards">
          {PAGES.map((p, i) => (
            <li key={p.id}>
              <a className="card" href={`${home}${p.path}`}>
                <span className="card-n" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="card-name">{p.label}</span>
                <span className="card-text">{text.cards[p.id]}</span>
                <span className="card-arrow" aria-hidden="true">
                  →
                </span>
              </a>
            </li>
          ))}
        </ol>
      </section>

      <section className="home-part" aria-labelledby="home-records">
        <h2 id="home-records">{text.recordsTitle}</h2>
        <ul className="records">
          {text.records.map((r) => (
            <li key={r.url}>
              <a href={r.url}>{r.label}</a>
              <span>{r.text}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
