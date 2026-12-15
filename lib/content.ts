// The content file of the four pages: its types, its shape check, its count check,
// and the data file that the site reads.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Pin } from "./ledger.js";
import { writeupHeadings } from "./writeup.js";

export interface Count {
  id: string;
  value: number;
  of: number | null;
}

export interface Step {
  n: number;
  name: string;
}

export interface Box {
  step: number;
  text: string;
  sources: string[];
  counts: Count[];
  term?: string;
  detail?: string;
  /** A note to the author. The site does not show it. */
  authorNote?: string;
}

export interface Lap {
  id: string;
  title: string;
  dates: string;
  boxes: Box[];
}

export interface Term {
  id: string;
  word: string;
  firstNeeded: string;
  definition: string;
  youAlreadyCallIt: { text: string; status: string };
  inThisProject: string;
  theDayItWasTested: string;
}

export type Group = "went-well" | "went-wrong" | "by-hand";

export interface PostmortemLine {
  group: Group;
  text: string;
  lap: string;
  step: number;
  sources: string[];
  plate: boolean;
}

export interface PageText {
  siteTitle: string;
  home: {
    sentence: string;
    definitions: { word: string; text: string }[];
    experimentTitle: string;
    experiment: string[];
    scope: string;
    siteTitle: string;
    site: string[];
    /** One line for each of the four pages, by the id of the page. */
    cards: Record<"writeup" | "loop" | "postmortem" | "words", string>;
    recordsTitle: string;
    /** Links to the records outside the site. */
    records: { label: string; url: string; text: string }[];
  };
  loop: {
    title: string;
    sentence: string;
    lapNote: string;
    step4Mark: string;
    litMark: string;
  };
  postmortem: {
    title: string;
    sentence: string;
    allLaps: string;
    plateCaption: string;
    plate: {
      title: string;
      statusLabel: string;
      status: string;
      sampleLabel: string;
      container: string;
      noContainer: string;
      samples: number;
      withoutContainer: number;
    };
    groups: Record<Group, string>;
  };
  words: {
    title: string;
    sentence: string;
    baseTitle: string;
    termsTitle: string;
    /** Definitions copied word for word from the write-up. */
    base: { word: string; definition: string }[];
  };
  writeup: { title: string; contents: string };
}

export interface Content {
  page: PageText;
  steps: Step[];
  laps: Lap[];
  terms: Term[];
  postmortem: PostmortemLine[];
  whatChangesNextTime: { status: string; candidates?: string[]; text?: string };
  checkedCounts: Count[];
}

/** One row of the counts file of the ledger. */
export interface LedgerCount {
  id: string;
  definition: string;
  value: number;
  of: number | null;
}

export interface SiteSource {
  label: string;
  /** Null if the entry is not a path of the source repository. */
  url: string | null;
}

export interface SiteBox {
  step: number;
  text: string;
  detail: string | null;
  term: { id: string; word: string } | null;
  counts: Count[];
  sources: SiteSource[];
}

export interface SiteLap {
  id: string;
  title: string;
  dates: string;
  boxes: SiteBox[];
}

export interface SiteData {
  pin: { source: string; tag: string; sha256: string; sourcesCommit: string };
  countsChecked: number;
  page: PageText;
  steps: Step[];
  laps: SiteLap[];
  terms: Term[];
  postmortem: (Omit<PostmortemLine, "sources"> & { sources: SiteSource[] })[];
  whatChangesNextTime: Content["whatChangesNextTime"] | null;
  /** The write-up as HTML, made from the author's file when the site is built. */
  writeup: { html: string; headings: { id: string; text: string }[] };
}

export function readContent(root: string): Content {
  return JSON.parse(readFileSync(resolve(root, "content/journey-content.json"), "utf8")) as Content;
}

export function readLedgerCounts(root: string): LedgerCount[] {
  return JSON.parse(
    readFileSync(resolve(root, "vendor/ledger/counts.json"), "utf8"),
  ) as LedgerCount[];
}

/** Every count object of the content file, with the place that states it. */
export function listedCounts(content: Content): { where: string; count: Count }[] {
  const out: { where: string; count: Count }[] = [];
  for (const lap of content.laps) {
    for (const box of lap.boxes) {
      for (const count of box.counts) out.push({ where: `${lap.id}, step ${box.step}`, count });
    }
  }
  for (const count of content.checkedCounts) out.push({ where: "checkedCounts", count });
  return out;
}

/**
 * Each listed count against the row of the ledger with the same id.
 * A list of what differs; empty if every `value` and every `of` agree.
 */
export function checkCounts(content: Content, ledger: LedgerCount[]): string[] {
  const byId = new Map(ledger.map((row) => [row.id, row]));
  const problems: string[] = [];
  for (const { where, count } of listedCounts(content)) {
    const row = byId.get(count.id);
    if (row === undefined) {
      problems.push(`${where}: "${count.id}": the ledger has no count with this id`);
      continue;
    }
    if (row.value !== count.value) {
      problems.push(
        `${where}: "${count.id}": the content file states the value ${count.value}, the ledger gives ${row.value}`,
      );
    }
    if (row.of !== count.of) {
      problems.push(
        `${where}: "${count.id}": the content file states "of" ${String(count.of)}, the ledger gives ${String(row.of)}`,
      );
    }
  }
  return problems;
}

/** The structure that the pages rely on. A list of problems; empty if it holds. */
export function checkShape(content: Content): string[] {
  const problems: string[] = [];
  const stepNumbers = content.steps.map((s) => s.n).join(",");
  if (stepNumbers !== "1,2,3,4,5,6") problems.push(`steps: found ${stepNumbers}; must be 1 to 6`);
  const terms = new Set(content.terms.map((t) => t.id));
  if (terms.size !== content.terms.length) problems.push("terms: two terms have the same id");
  const laps = new Set(content.laps.map((l) => l.id));
  for (const lap of content.laps) {
    const order = lap.boxes.map((b) => b.step).join(",");
    if (order !== "1,2,3,4,5,6") problems.push(`${lap.id}: boxes have steps ${order}`);
    for (const box of lap.boxes) {
      if (box.term !== undefined && !terms.has(box.term)) {
        problems.push(`${lap.id}, step ${box.step}: no term with the id "${box.term}"`);
      }
    }
  }
  content.postmortem.forEach((line, i) => {
    if (line.lap !== "all" && !laps.has(line.lap)) {
      problems.push(`postmortem line ${i + 1}: no lap with the id "${line.lap}"`);
    }
    if (line.step < 1 || line.step > 6)
      problems.push(`postmortem line ${i + 1}: step ${line.step}`);
    if (!(line.group in content.page.postmortem.groups)) {
      problems.push(`postmortem line ${i + 1}: no group "${line.group}"`);
    }
  });
  return problems;
}

// A source entry that is a path of the source repository: no spaces, no wildcard.
const PATH = /^[A-Za-z0-9._/-]+$/;

export function sourceLink(entry: string, pin: Pin): SiteSource {
  if (!PATH.test(entry)) return { label: entry, url: null };
  const commit = pin.sourcesCommit ?? pin.commit;
  const kind = entry.endsWith("/") ? "tree" : "blob";
  return { label: entry, url: `${pin.source}/${kind}/${commit}/${entry.replace(/\/$/, "")}` };
}

/** The data file of the site. It holds no note to the author. */
export function buildSiteData(content: Content, pin: Pin, writeupHtml: string): SiteData {
  const words = new Map(content.terms.map((t) => [t.id, t.word]));
  const next = content.whatChangesNextTime;
  return {
    pin: {
      source: pin.source,
      tag: pin.tag,
      sha256: pin.sha256,
      sourcesCommit: pin.sourcesCommit ?? pin.commit,
    },
    countsChecked: listedCounts(content).length,
    page: content.page,
    steps: content.steps,
    laps: content.laps.map((lap) => ({
      id: lap.id,
      title: lap.title,
      dates: lap.dates,
      boxes: lap.boxes.map((box) => ({
        step: box.step,
        text: box.text,
        detail: box.detail ?? null,
        term:
          box.term === undefined ? null : { id: box.term, word: words.get(box.term) ?? box.term },
        counts: box.counts,
        sources: box.sources.map((s) => sourceLink(s, pin)),
      })),
    })),
    terms: content.terms,
    postmortem: content.postmortem.map((line) => ({
      ...line,
      sources: line.sources.map((s) => sourceLink(s, pin)),
    })),
    // The section is the author's to write. Until then the site does not hold it.
    whatChangesNextTime: next.status === "author to write" ? null : next,
    writeup: { html: writeupHtml, headings: writeupHeadings(writeupHtml) },
  };
}
