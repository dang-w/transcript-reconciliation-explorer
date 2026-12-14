// Page 2, the post-mortem: three groups of lines. Each line has a tag with its lap and step.
// The tag goes to the loop at that lap. This page has no timeline: the loop carries the dates.
import type { Group, SiteData } from "../../lib/content";
import { inline, Intro, Sources } from "./parts";

const GROUPS: Group[] = ["went-well", "went-wrong", "by-hand"];

/** The lap of a tag: its number, and its label. A line for all laps goes to the first. */
export function tagOf(
  lapId: string,
  laps: { id: string }[],
  allLaps: string,
): { lap: number; label: string } {
  const at = laps.findIndex((l) => l.id === lapId);
  return at === -1 ? { lap: 1, label: allLaps } : { lap: at + 1, label: `Lap ${at + 1}` };
}

type PlateText = SiteData["page"]["postmortem"]["plate"];

/** The one drawn plate: a run with the status "completed", and its samples. A drawing, not a screenshot. */
function Plate({ plate, caption }: { plate: PlateText; caption: string }) {
  const rows = Array.from({ length: plate.samples }, (_, i) => i < plate.withoutContainer);
  return (
    <figure className="plate">
      <div className="plate-sheet">
        <p className="plate-title">{plate.title}</p>
        <p className="plate-status">
          <span className="label">{plate.statusLabel}</span>
          {plate.status}
        </p>
        <ul>
          {rows.map((without, i) => (
            <li key={i} data-container={without ? "no" : "yes"}>
              <span className="plate-sample">{plate.sampleLabel}</span>
              <span className="plate-state">{without ? plate.noContainer : plate.container}</span>
            </li>
          ))}
        </ul>
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

export function PostmortemPage({ data, home }: { data: SiteData; home: string }) {
  const text = data.page.postmortem;
  return (
    <>
      <Intro title={text.title} sentence={text.sentence} />
      <div className="groups">
        {GROUPS.map((group) => (
          <section key={group} className="group" data-group={group} aria-labelledby={group}>
            <h2 id={group}>{text.groups[group]}</h2>
            <ul>
              {data.postmortem
                .filter((line) => line.group === group)
                .map((line) => {
                  const tag = tagOf(line.lap, data.laps, text.allLaps);
                  return (
                    <li key={line.text} className="line">
                      <p className="line-text">{inline(line.text)}</p>
                      {line.plate && <Plate plate={text.plate} caption={text.plateCaption} />}
                      <p className="line-tag">
                        <a className="tag" href={`${home}loop/?lap=${tag.lap}&step=${line.step}`}>
                          {tag.label}, step {line.step}
                        </a>
                      </p>
                      <Sources sources={line.sources} />
                    </li>
                  );
                })}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
