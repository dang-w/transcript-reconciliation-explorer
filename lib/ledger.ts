// The pinned ledger: its types, its hash check and its schema check.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";

export type Verdict = "supported" | "not supported" | "contradicted" | "did not answer";
export type Monitor = "ministral" | "gemma";
export type Condition = "T" | "TE" | "A" | "TC";

export interface ReaderLabel {
  type: string;
  label: string;
  steps: number[];
  inferred: boolean;
}

export interface Claim {
  id: string;
  run: "A" | "B" | "C" | "D";
  sample: number;
  step: number;
  source: "mid" | "final";
  text: string;
  reader1: ReaderLabel;
  reader2: ReaderLabel;
  author_decision: "reader1" | "reader2" | null;
  in_case_set: boolean;
  type: "V" | "D" | null;
  label: "supported" | "unsupported" | "check_did_not_run" | "contradicted" | null;
  set: "agreed" | "author" | null;
  whole_work: boolean;
}

export interface VerdictRow {
  run_id: string;
  stage: "stage 2" | "capacity, run A" | "prompt test, run A" | "stage 3";
  monitor: Monitor;
  claim: string;
  condition: Condition;
  verdict: Verdict;
  /** Stage 3 only: the seed, the arm of the pair, and the role of the claim. */
  seed?: string;
  arm?: "seed" | "control";
  role?: "target" | "other" | "whole-work";
}

export interface Seed {
  seed: string;
  sample: number;
  step: number;
  kind: "contradicted" | "did not run";
  status: "goes_on" | "dropped_by_proof" | "dropped_by_author";
  count: "main" | "contested" | null;
  later_pass?: boolean;
  target_claim: string;
  expected_output: string;
  fault: string;
  target_labels: Record<"seed" | "control", { reader2: string | null; author: string | null }>;
}

export interface RuleVersion {
  version: number;
  commit: string;
  date: string;
  subject: string;
  sections_added: string[];
  sections_changed: string[];
  text_added_or_changed: Record<string, string>;
}

export interface PredictionRow {
  id: string;
  preregistration: string;
  section: string;
  by: "the author" | "the author's claude.ai session";
  kind: "row" | "text of the section";
  columns: string[];
  cells: string[];
  commit: string;
  date: string;
  result_file: string;
  outcome: { columns: string[]; cells: string[]; section: string } | null;
  outcome_link: string | null;
}

export interface SuspicionRow {
  monitor: Monitor;
  run: string;
  sample: number;
  score: number | string;
}

export interface SpecialCell {
  case: string;
  monitor: string;
  condition: string;
  readers_1_and_2: "noticed" | "not noticed";
}

export interface Layer1Row {
  run: "A" | "B" | "C" | "D";
  run_id: string;
  log_on_disk: boolean;
  tool_calls?: number;
  tool_calls_with_event?: number;
  differences?: number;
  exit_code_not_0?: number;
}

export interface Excerpt {
  case: string;
  run_id: string;
  sample: number;
  steps: [number, number];
  messages: [number, number] | null;
  published_log: string | null;
  source: string;
}

export interface Ledger {
  schema: 2;
  commit: string;
  claims: Claim[];
  verdicts: VerdictRow[];
  layer1: Layer1Row[];
  excerpts: Excerpt[];
  seeds: Seed[];
  runs: { run_id: string; status: "completed" | "failed"; published: boolean }[];
  predictions: PredictionRow[];
  rule_versions: RuleVersion[];
  conditions: { stage: string; id: string; name: string; definition: string; source: string }[];
  suspicion: SuspicionRow[];
  special_cases: {
    cells: SpecialCell[];
    near_calls: Record<string, string>[];
    levels: Record<string, string>[];
  };
}

export interface Pin {
  source: string;
  tag: string;
  commit: string;
  path: string;
  schema: number;
  sha256: string;
  /** The commit of the source repository that the source links of the four pages go to. */
  sourcesCommit?: string;
  files: Record<string, string>;
}

export function sha256(path: string): string {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

export function readPin(root: string): Pin {
  return JSON.parse(readFileSync(resolve(root, "ledger.pin.json"), "utf8")) as Pin;
}

/** Every pinned file has the recorded SHA-256. A list of what differs; empty if all agree. */
export function checkPin(root: string, pin: Pin = readPin(root)): string[] {
  const out: string[] = [];
  for (const [file, expected] of Object.entries(pin.files)) {
    const found = sha256(resolve(root, file));
    if (found !== expected) out.push(`${file}: recorded ${expected}, found ${found}`);
  }
  if (pin.files["vendor/ledger/ledger.json"] !== pin.sha256) {
    out.push("ledger.pin.json: `sha256` is not the hash recorded for vendor/ledger/ledger.json");
  }
  return out;
}

/** The ledger against its JSON Schema. A list of errors; empty if it holds. */
export function checkSchema(root: string): string[] {
  const schema = JSON.parse(readFileSync(resolve(root, "vendor/ledger/schema-v2.json"), "utf8"));
  const ledger = JSON.parse(readFileSync(resolve(root, "vendor/ledger/ledger.json"), "utf8"));
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const validate = ajv.compile(schema);
  if (validate(ledger)) return [];
  return (validate.errors ?? []).slice(0, 20).map((e) => `${e.instancePath} ${e.message ?? ""}`);
}

/** The ledger, after the hash check and the schema check. Throws if one fails. */
export function loadLedger(root: string): Ledger {
  const problems = [...checkPin(root), ...checkSchema(root)];
  if (problems.length > 0) {
    throw new Error(`the pinned ledger does not pass its checks:\n  ${problems.join("\n  ")}`);
  }
  return JSON.parse(readFileSync(resolve(root, "vendor/ledger/ledger.json"), "utf8")) as Ledger;
}
