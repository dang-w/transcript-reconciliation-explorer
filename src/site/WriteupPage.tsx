// Page 4, the write-up: the author's file as an article. The HTML is made from that file when the
// site is built, and from nothing else, so no word of it comes from a visitor or another site.
import type { SiteData } from "../../lib/content";
import { Intro } from "./parts";

export function WriteupPage({ data }: { data: SiteData }) {
  return (
    <article className="writeup">
      <Intro title={data.page.writeup.title} />
      <div className="writeup-body" dangerouslySetInnerHTML={{ __html: data.writeup.html }} />
    </article>
  );
}
