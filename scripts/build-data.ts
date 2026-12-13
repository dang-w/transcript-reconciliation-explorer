// The data step of the build: check the pinned ledger, check the content file, render the write-up.
// Exit code 1 if the ledger does not pass its hash or schema check, if the content file does not
// have the shape that the pages need, or if a listed count is not what the ledger gives for its id.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildSiteData,
  checkCounts,
  checkShape,
  readContent,
  readLedgerCounts,
} from "../lib/content.js";
import { loadLedger, readPin } from "../lib/ledger.js";
import { readWriteup, renderWriteup } from "../lib/writeup.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

try {
  const pin = readPin(root);
  loadLedger(root);
  const content = readContent(root);
  const problems = [...checkShape(content), ...checkCounts(content, readLedgerCounts(root))];
  if (problems.length > 0) {
    console.error("The content file does not pass its checks:");
    for (const line of problems) console.error(`  ${line}`);
    process.exit(1);
  }
  const site = buildSiteData(content, pin, renderWriteup(readWriteup(root)));
  const out = resolve(root, "src/generated/journey.json");
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(site, null, 1) + "\n");
  console.log(
    `data: ledger ${pin.tag} (${pin.sha256.slice(0, 12)}), ${site.countsChecked} counts checked by id`,
  );
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}
