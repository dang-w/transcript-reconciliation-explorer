import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import {
  buildSiteData,
  checkCounts,
  checkShape,
  listedCounts,
  readContent,
  readLedgerCounts,
  sourceLink,
} from "../lib/content";
import { readPin } from "../lib/ledger";
import { readWriteup, renderWriteup } from "../lib/writeup";
import { lapOf, stepOf } from "../src/site/LoopPage";
import { tagOf } from "../src/site/PostmortemPage";
import { type PageId, Site } from "../src/site/Site";

const root = resolve(__dirname, "..");
const content = readContent(root);
const ledger = readLedgerCounts(root);
const pin = readPin(root);
const markdown = readWriteup(root);
const data = buildSiteData(content, pin, renderWriteup(markdown));

/** The text as the page shows it: the backticks around code are marks, not text. */
const shown = (text: string) => text.replaceAll("`", "");
const pageText = () => (document.body.textContent ?? "").replace(/\s+/g, " ");
const show = (page: PageId, home = page === "home" ? "./" : "../") =>
  render(<Site data={data} page={page} home={home} />);

beforeEach(() => {
  window.history.replaceState(null, "", "/");
});

describe("the count check", () => {
  it("passes for the content file as it is", () => {
    expect(checkShape(content)).toEqual([]);
    expect(checkCounts(content, ledger)).toEqual([]);
    expect(listedCounts(content).length).toBeGreaterThan(30);
  });

  it("fails when one value is changed by hand", () => {
    const changed = structuredClone(content);
    const count = changed.laps[1]?.boxes[2]?.counts[0];
    if (count === undefined) throw new Error("the content file has no count at lap 2, step 3");
    count.value += 1;
    const problems = checkCounts(changed, ledger);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(count.id);
  });

  it("fails when one `of` is changed, and when an id is not in the ledger", () => {
    const changed = structuredClone(content);
    const [first, second] = changed.checkedCounts;
    if (first === undefined || second === undefined) throw new Error("no checked counts");
    first.of = (first.of ?? 0) + 1;
    second.id = "no.such.count";
    expect(checkCounts(changed, ledger)).toHaveLength(2);
  });
});

describe("source links", () => {
  it("go to the file at the recorded commit, and a folder goes to its tree", () => {
    expect(sourceLink("results/seeds-result.md", pin).url).toBe(
      `${pin.source}/blob/${pin.sourcesCommit}/results/seeds-result.md`,
    );
    expect(sourceLink("manifests/", pin).url).toBe(
      `${pin.source}/tree/${pin.sourcesCommit}/manifests`,
    );
  });

  it("gives no link to an entry that is not a path", () => {
    expect(sourceLink("results/*-preregistration.md (seven files)", pin).url).toBeNull();
  });
});

describe("the data file of the site", () => {
  it("holds no note to the author", () => {
    expect(JSON.stringify(content)).toContain("authorNote");
    expect(JSON.stringify(data)).not.toContain("authorNote");
  });

  it("leaves out the section that the author has not written", () => {
    expect(data.whatChangesNextTime).toBeNull();
  });
});

describe("every page", () => {
  it.each(["home", "loop", "postmortem", "words", "writeup"] as const)(
    "%s has one navigation bar with the home page and the four pages in order, and one main heading",
    (page) => {
      show(page);
      const links = within(screen.getByRole("navigation", { name: "Pages" })).getAllByRole("link");
      expect(links.map((a) => a.textContent)).toEqual([
        content.page.siteTitle,
        "Write-up",
        "The loop",
        "Post-mortem",
        "Definitions",
      ]);
      expect(links.filter((a) => a.getAttribute("aria-current") === "page")).toHaveLength(1);
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    },
  );

  it.each(["home", "loop", "postmortem", "words"] as const)("%s has no percent sign", (page) => {
    show(page);
    expect(pageText()).not.toContain("%");
    expect(pageText()).not.toMatch(/\bper ?cent\b/i);
  });
});

describe("the home page", () => {
  it("shows every text of its part of the content file", () => {
    show("home");
    const text = pageText();
    const home = content.page.home;
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(content.page.siteTitle);
    for (const line of [home.sentence, ...home.experiment, home.scope, ...home.site]) {
      expect(text).toContain(line);
    }
    for (const d of home.definitions) expect(text).toContain(`${d.word}: ${d.text}`);
  });

  it("has one card for each of the four pages, in the order of the bar, each a link to its page", () => {
    show("home");
    const index = document.querySelector<HTMLElement>(".cards");
    if (index === null) throw new Error("no index of pages");
    const cards = within(index).getAllByRole("link");
    expect(cards.map((a) => a.getAttribute("href"))).toEqual([
      "./write-up/",
      "./loop/",
      "./post-mortem/",
      "./words/",
    ]);
    const home = content.page.home;
    const lines = [home.cards.writeup, home.cards.loop, home.cards.postmortem, home.cards.words];
    cards.forEach((card, i) => expect(card).toHaveTextContent(lines[i] ?? "missing"));
    const bar = within(screen.getByRole("navigation", { name: "Pages" })).getAllByRole("link");
    expect(cards.map((a) => a.getAttribute("href"))).toEqual(
      bar.slice(1).map((a) => a.getAttribute("href")),
    );
  });

  it("links to the repository of the pin and to each other record of the content file", () => {
    show("home");
    const records = content.page.home.records;
    expect(records.map((r) => r.url)).toContain(pin.source);
    for (const r of records) {
      expect(screen.getByRole("link", { name: r.label })).toHaveAttribute("href", r.url);
      expect(pageText()).toContain(r.text);
    }
  });

  it("marks itself in the bar", () => {
    show("home");
    expect(screen.getByRole("link", { name: content.page.siteTitle })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});

describe("the loop page", () => {
  it("reads the lap from the address, and falls back to the first", () => {
    expect(lapOf("?lap=2", 3)).toBe(2);
    expect(lapOf("", 3)).toBe(1);
    expect(lapOf("?lap=4", 3)).toBe(1);
    expect(lapOf("?lap=x", 3)).toBe(1);
  });

  it.each([1, 2, 3])("shows lap %i from the address, with every text as the file gives it", (n) => {
    window.history.replaceState(null, "", `/?lap=${n}`);
    show("loop");
    const lap = content.laps[n - 1];
    if (lap === undefined) throw new Error("no such lap");
    const text = pageText();
    for (const box of lap.boxes) {
      expect(text).toContain(shown(box.text));
      if (box.detail !== undefined) expect(text).toContain(shown(box.detail));
      if (box.authorNote !== undefined) expect(text).not.toContain(box.authorNote);
      for (const count of box.counts) expect(text).toContain(count.id);
      for (const source of box.sources) expect(text).toContain(source);
    }
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(content.page.loop.title);
    expect(text).toContain(content.page.loop.sentence);
    expect(text).toContain(content.page.loop.lapNote);
  });

  it("keeps the six headings in place when the lap changes, and puts the lap in the address", async () => {
    show("loop");
    const headings = () => screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    const before = headings();
    expect(before).toHaveLength(6);
    content.steps.forEach((step, i) => expect(before[i]).toContain(step.name));

    const laps = screen.getByRole("navigation", { name: "Laps" });
    await userEvent.click(within(laps).getByRole("link", { name: /Lap 2/ }));
    expect(window.location.search).toBe("?lap=2");
    expect(headings()).toEqual(before);
    expect(pageText()).toContain(shown(content.laps[1]?.boxes[0]?.text ?? "missing"));
    expect(within(laps).getByRole("link", { name: /Lap 2/ })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  it("reads the step of a post-mortem tag from the address", () => {
    expect(stepOf("?lap=2&step=4")).toBe(4);
    expect(stepOf("?lap=2")).toBeNull();
    expect(stepOf("?step=7")).toBeNull();
    expect(stepOf("?step=x")).toBeNull();
  });

  it("lights the box of a post-mortem tag with a line of text, and no other box", async () => {
    window.history.replaceState(null, "", "/?lap=3&step=4");
    show("loop");
    const lit = document.querySelectorAll("[data-lit]");
    expect(lit).toHaveLength(1);
    expect(lit[0]).toHaveAttribute("data-step", "4");
    expect(lit[0]).toHaveTextContent(content.page.loop.litMark);
    expect(lit[0]).toHaveFocus();
    await userEvent.click(screen.getByRole("link", { name: /Lap 1/ }));
    expect(document.querySelectorAll("[data-lit]")).toHaveLength(0);
  });

  it("lights no box when the address has no step", () => {
    window.history.replaceState(null, "", "/?lap=3");
    show("loop");
    expect(document.querySelectorAll("[data-lit]")).toHaveLength(0);
    expect(pageText()).not.toContain(content.page.loop.litMark);
  });

  it("marks step 4 with a label on every lap", () => {
    window.history.replaceState(null, "", "/?lap=3");
    show("loop");
    const box = screen.getByRole("region", { name: /Look closer than the summary/ });
    expect(box).toHaveTextContent(content.page.loop.step4Mark);
  });

  it("can be used with the keyboard: a lap opens with Enter", async () => {
    show("loop");
    const lap3 = within(screen.getByRole("navigation", { name: "Laps" })).getByRole("link", {
      name: /Lap 3/,
    });
    lap3.focus();
    await userEvent.keyboard("{Enter}");
    expect(window.location.search).toBe("?lap=3");
  });

  it("opens a word in place, with a link to its entry on the words page", async () => {
    show("loop");
    const term = content.terms.find((t) => t.id === "pilot");
    if (term === undefined) throw new Error("no term with the id pilot");
    const box = screen.getByRole("region", { name: /Ask/ });
    const word = within(box).getByRole("button", { name: term.word });
    expect(word).toHaveAttribute("aria-expanded", "false");
    expect(box).not.toHaveTextContent(term.definition);

    word.focus();
    await userEvent.keyboard("{Enter}");
    expect(word).toHaveAttribute("aria-expanded", "true");
    expect(box).toHaveTextContent(term.definition);
    expect(box).toHaveTextContent(term.youAlreadyCallIt.text);
    expect(box).toHaveTextContent(term.inThisProject);
    expect(box).toHaveTextContent(term.theDayItWasTested);
    expect(within(box).getByRole("link", { name: /in Definitions/ })).toHaveAttribute(
      "href",
      "../words/#pilot",
    );
  });

  it("links every source that is a path to the source repository", () => {
    show("loop");
    const box = screen.getByRole("region", {
      name: new RegExp(content.steps[2]?.name ?? "missing"),
    });
    const links = within(within(box).getByRole("list", { name: "Sources" })).getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      `${pin.source}/blob/${pin.sourcesCommit}/README.md`,
      `${pin.source}/tree/${pin.sourcesCommit}/manifests`,
    ]);
  });
});

describe("the words page", () => {
  it("lists the ten words in order with their dates, and shows the first", () => {
    show("words");
    const links = within(screen.getByRole("navigation", { name: "Words" })).getAllByRole("link");
    expect(links.map((a) => a.textContent)).toEqual(
      content.terms.map((t) => `${t.word}${t.firstNeeded}`),
    );
    expect(links).toHaveLength(10);
    expect(
      within(screen.getByRole("article")).getByRole("heading", { level: 2 }),
    ).toHaveTextContent(content.terms[0]?.word ?? "missing");
  });

  it("shows the four base words, each word for word as the write-up defines it", () => {
    show("words");
    const base = content.page.words.base;
    expect(base.map((b) => b.word)).toEqual(["Agent", "Sandbox", "Transcript", "Monitor"]);
    const region = screen.getByRole("region", { name: content.page.words.baseTitle });
    for (const b of base) {
      expect(markdown).toContain(`**${b.word}**: ${b.definition}`);
      expect(region).toHaveTextContent(b.definition);
    }
  });

  it.each(content.terms.map((t) => t.id))("shows the entry of %s from its anchor", (id) => {
    window.location.hash = `#${id}`;
    show("words");
    const term = content.terms.find((t) => t.id === id);
    if (term === undefined) throw new Error("no such term");
    const entry = screen.getByRole("article");
    expect(entry).toHaveAttribute("id", id);
    expect(entry).toHaveTextContent(term.word);
    expect(entry).toHaveTextContent(term.definition);
    expect(entry).toHaveTextContent(term.youAlreadyCallIt.text);
    expect(entry).toHaveTextContent(term.inThisProject);
    expect(entry).toHaveTextContent(term.theDayItWasTested);
    expect(entry).not.toHaveTextContent(term.youAlreadyCallIt.status);
    for (const label of ["You already call it", "In this project", "The day it was tested"]) {
      expect(entry).toHaveTextContent(label);
    }
  });

  it("marks the selected word in the list", () => {
    window.location.hash = "#seed";
    show("words");
    const current = within(screen.getByRole("navigation", { name: "Words" }))
      .getAllByRole("link")
      .filter((a) => a.getAttribute("aria-current") === "true");
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveAttribute("href", "#seed");
  });
});

describe("the post-mortem page", () => {
  it("has three groups, with every line as the file gives it", () => {
    show("postmortem");
    const groups = screen.getAllByRole("region");
    expect(groups.map((g) => within(g).getByRole("heading", { level: 2 }).textContent)).toEqual([
      content.page.postmortem.groups["went-well"],
      content.page.postmortem.groups["went-wrong"],
      content.page.postmortem.groups["by-hand"],
    ]);
    const keys = ["went-well", "went-wrong", "by-hand"] as const;
    keys.forEach((key, i) => {
      const lines = content.postmortem.filter((l) => l.group === key);
      expect(lines.length).toBeGreaterThan(0);
      for (const line of lines) {
        expect(groups[i]).toHaveTextContent(shown(line.text));
        for (const source of line.sources) expect(groups[i]).toHaveTextContent(source);
      }
    });
  });

  it("gives each line a tag with its lap and step, which goes to that lap of the loop", () => {
    show("postmortem");
    const tags = screen.getAllByRole("link", { name: /, step [1-6]$/ });
    expect(tags).toHaveLength(content.postmortem.length);
    const line = content.postmortem.find((l) => l.plate);
    const tag = screen
      .getAllByRole("link", { name: "Lap 3, step 4" })
      .find((a) => a.closest("li")?.textContent?.includes(line?.text ?? "missing"));
    expect(tag).toHaveAttribute("href", "../loop/?lap=3&step=4");
  });

  it("sends a line for all laps to the first lap", () => {
    expect(tagOf("all", content.laps, "All laps")).toEqual({ lap: 1, label: "All laps" });
    expect(tagOf("lap-2", content.laps, "All laps")).toEqual({ lap: 2, label: "Lap 2" });
    show("postmortem");
    expect(screen.getByRole("link", { name: "All laps, step 2" })).toHaveAttribute(
      "href",
      "../loop/?lap=1&step=2",
    );
  });

  it("draws one plate, on the line that the file marks, and says that it is a drawing", () => {
    show("postmortem");
    const marked = content.postmortem.filter((l) => l.plate);
    expect(marked).toHaveLength(1);
    const figures = screen.getAllByRole("figure");
    expect(figures).toHaveLength(1);
    const figure = figures[0] as HTMLElement;
    expect(figure.closest("li")).toHaveTextContent(shown(marked[0]?.text ?? "missing"));
    const plate = content.page.postmortem.plate;
    expect(figure).toHaveTextContent(plate.status);
    expect(figure).toHaveTextContent(content.page.postmortem.plateCaption);
    const rows = within(figure).getAllByRole("listitem");
    expect(rows).toHaveLength(plate.samples);
    expect(rows.filter((r) => r.textContent?.includes(plate.noContainer))).toHaveLength(
      plate.withoutContainer,
    );
    // The numbers of the drawing are the numbers of its line.
    expect(marked[0]?.text).toContain(`${plate.withoutContainer} of ${plate.samples} samples`);
  });

  it("has no section that the author has not written", () => {
    show("postmortem");
    for (const candidate of content.whatChangesNextTime.candidates ?? []) {
      expect(pageText()).not.toContain(candidate);
    }
  });
});

describe("the write-up page", () => {
  // Only the marks of Markdown go: the signs of headings, tables, lists, emphasis, code and
  // escapes, and the address inside a link. Every letter, digit and other sign must be the same.
  const marks = /[*`|\\#:\-[\]]/g;
  const bare = (text: string) => text.replace(marks, "").replace(/\s+/g, "");
  const source = markdown
    .replace(/\]\([^)]*\)/g, "]")
    .replace(/^\d+\. /gm, "")
    .replace(/^- /gm, "");

  it("matches the author's file word for word, in the same order", () => {
    show("writeup");
    const body = document.querySelector(".writeup-body");
    expect(bare(body?.textContent ?? "")).toBe(bare(source));
  });

  it("keeps the headings, the links and the tables of the file", () => {
    show("writeup");
    const headings = [...markdown.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
    const inBody = document.querySelectorAll(".writeup-body h2");
    expect([...inBody].map((h) => h.textContent)).toEqual(headings);
    const links = [...markdown.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
    const body = document.querySelector(".writeup-body");
    expect([...(body?.querySelectorAll("a") ?? [])].map((a) => a.getAttribute("href"))).toEqual(
      links,
    );
    const tables = markdown.split("\n").filter((line) => /^\| :?-{3,}/.test(line)).length;
    expect(tables).toBeGreaterThan(0);
    expect(document.querySelectorAll(".table-scroll > table")).toHaveLength(tables);
  });

  it("uses the title of the content file, because the file has none", () => {
    show("writeup");
    expect(markdown.startsWith("## Overview")).toBe(true);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(content.page.writeup.title);
  });

  it("lists the headings of the file as its contents, each a link to its section", () => {
    show("writeup");
    const headings = [...markdown.matchAll(/^## (.+)$/gm)].map((m) => (m[1] ?? "").trim());
    const links = within(
      screen.getByRole("navigation", { name: content.page.writeup.contents }),
    ).getAllByRole("link");
    expect(links.map((a) => a.textContent)).toEqual(headings);
    for (const link of links) {
      const target = document.querySelector(link.getAttribute("href") ?? "#none");
      expect(target?.tagName).toBe("H2");
      expect(target).toHaveTextContent(link.textContent ?? "missing");
    }
  });

  it("lets a reader with a keyboard scroll each table", () => {
    show("writeup");
    for (const box of document.querySelectorAll(".table-scroll")) {
      expect(box).toHaveAttribute("tabindex", "0");
      expect(box).toHaveAttribute("role", "region");
    }
  });
});

describe("the colours", () => {
  const css = readFileSync(resolve(root, "src/site/site.css"), "utf8");
  const token = (name: string): string => {
    const found = new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`).exec(css);
    if (found?.[1] === undefined) throw new Error(`no colour token --${name}`);
    return found[1];
  };
  /** Relative luminance and contrast ratio, as WCAG 2 defines them. */
  const luminance = (hex: string): number => {
    const channel = (i: number) => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
  };
  const contrast = (a: string, b: string): number => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
    return (hi + 0.05) / (lo + 0.05);
  };

  it("are the paper, the four inks and the three accents of the design, and no other", () => {
    const used = new Set((css.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []).map((c) => c.toLowerCase()));
    expect([...used].sort()).toEqual(
      [
        "#fff8e7",
        "#f5f0e6",
        "#2a2a2a",
        "#555555",
        "#999999",
        "#cccccc",
        "#ff4f00",
        "#e03020",
        "#f0a300",
      ].sort(),
    );
  });

  it.each([
    ["ink-1", "paper"],
    ["ink-1", "paper-zone"],
    ["ink-2", "paper"],
    ["ink-2", "paper-zone"],
    ["paper", "ink-1"],
  ])("text in %s on %s has a contrast of 4.5 to 1 or more", (ink, ground) => {
    expect(contrast(token(ink), token(ground))).toBeGreaterThanOrEqual(4.5);
  });

  it("uses only the two darker inks and the paper for text", () => {
    const textColours = [...css.matchAll(/(?<![-\w])color:\s*([^;]+);/g)].map((m) => m[1]);
    expect(textColours.length).toBeGreaterThan(5);
    for (const value of textColours) {
      expect(["var(--ink-1)", "var(--ink-2)", "var(--paper)", "inherit"]).toContain(value);
    }
  });

  it("shows focus with a rule that has a contrast of 3 to 1 or more", () => {
    expect(css).toMatch(/:focus-visible\s*{[^}]*outline:\s*3px solid var\(--ink-1\)/);
  });
});
