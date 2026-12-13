// Page 4, the write-up: the author's file as an article. The HTML is made from that file when the
// site is built, and from nothing else, so no word of it comes from a visitor or another site.
// The list of contents holds the headings of the file, in order.
import type { SiteData } from "../../lib/content";
import { Intro } from "./parts";

export function WriteupPage({ data }: { data: SiteData }) {
  return (
    <article className="writeup">
      <Intro title={data.page.writeup.title} />
      <div className="writeup-columns">
        <nav className="writeup-contents" aria-labelledby="writeup-contents">
          <h2 id="writeup-contents">{data.page.writeup.contents}</h2>
          <ol>
            {data.writeup.headings.map((h) => (
              <li key={h.id}>
                <a href={`#${h.id}`}>{h.text}</a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="writeup-body" dangerouslySetInnerHTML={{ __html: data.writeup.html }} />
      </div>
    </article>
  );
}
