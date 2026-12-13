// Scan: a file that goes to a public place must hold no private identifier.
//
//   node scripts/scan.mjs            every file that git would commit, and the built site (dist/)
//   node scripts/scan.mjs PATH ...   the files and folders that are named
//
// The rules are those of the scan of the source repository:
//   - a home-directory path, with one exemption: the placeholder path of manuals (under /home);
//   - a tailnet address or name;
//   - a private network address, with one exemption: the default subnet of one container tool,
//     which is the same on every machine;
//   - a local host name (a name that ends in ".local");
//   - key material;
//   - a string of the local denylist file, as a whole word. The file is outside the repository,
//     so the repository does not hold the strings. A missing denylist file is a finding;
//   - the contents of the local key files, if they are there;
//   - the name of a private working note of this project.
// One exemption that the source repository does not have, for a built script only (dist/, ".js"):
// a one-letter name before ".local". A bundler shortens a variable to one letter, and the
// chart library reads a property with the name `local`. A longer name before ".local" is still a
// finding in a built script, and the exemption holds for no other file.
// Exit 0: clean. Exit 1: at least one finding. Nothing is changed: a finding is reported.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const OCTET = "(?:25[0-5]|2[0-4][0-9]|1?[0-9]?[0-9])";
export const PATTERNS = {
  "home-directory path": /\/(?:Users|home)\/[A-Za-z0-9._-]+\//g,
  "tailnet address": /\b100\.(?:6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7])\.[0-9]{1,3}\.[0-9]{1,3}\b/g,
  "tailnet name": /\b[A-Za-z0-9-]+\.ts\.net\b/g,
  "private network address": new RegExp(
    `(?<![0-9.])(?:10\\.${OCTET}|172\\.(?:1[6-9]|2[0-9]|3[01])|192\\.168)\\.${OCTET}\\.${OCTET}(?![0-9]|\\.[0-9])`,
    "g",
  ),
  "local host name": /\b[A-Za-z0-9-]+\.local\b/g,
  "key material":
    /-----BEGIN [A-Z ]*PRIVATE KEY-----|\bhf_[A-Za-z0-9]{30,}|\bgh[pousr]_[A-Za-z0-9]{30,}|\bsk-[A-Za-z0-9_-]{24,}/g,
  "name of a private working note": new RegExp("hand" + "off", "gi"),
};
// The same exemptions as the scan of the source repository, for the same reasons.
const TOOL_DEFAULT_NETWORK = new RegExp(`^192\\.168\\.5\\.${OCTET}$`);
const PLACEHOLDER_HOME = /^\/home\/user\/$/;
const CGROUP_FILE =
  /\/sys\/fs\/cgroup(?:\/[A-Za-z0-9_.-]+)*\/[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*\.(?:events|stat)\.local\b/g;

// A minified variable of one letter that reads the property `local`: code, not a host name.
const MINIFIED_PROPERTY = /^[A-Za-z]\.local$/;

function exempt(name, match, builtScript = false) {
  if (name === "local host name" && builtScript) return MINIFIED_PROPERTY.test(match);
  if (name === "private network address") return TOOL_DEFAULT_NETWORK.test(match);
  if (name === "home-directory path") return PLACEHOLDER_HOME.test(match);
  return false;
}

/** The findings in one text: a map from the name of a rule to the count of matches. */
export function findings(text, denylist = [], keys = [], builtScript = false) {
  const out = {};
  const add = (name, n) => {
    if (n > 0) out[name] = (out[name] ?? 0) + n;
  };
  const body = text.replace(CGROUP_FILE, "");
  for (const [name, pattern] of Object.entries(PATTERNS)) {
    add(name, [...body.matchAll(pattern)].filter((m) => !exempt(name, m[0], builtScript)).length);
  }
  // As in the source repository: the case must agree, and a letter, a digit or "_" beside the
  // string means that it is part of a longer word.
  for (const word of denylist) {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const whole = new RegExp(`(?<![A-Za-z0-9_])${escaped}(?![A-Za-z0-9_])`, "g");
    add("string of the denylist", [...body.matchAll(whole)].length);
  }
  for (const key of keys) add("contents of a local key file", body.split(key).length - 1);
  return out;
}

function walk(path) {
  if (!existsSync(path)) return [];
  if (statSync(path).isFile()) return [path];
  return readdirSync(path).flatMap((name) => walk(join(path, name)));
}

function local(path) {
  return path.startsWith("~") ? join(homedir(), path.slice(1)) : path;
}

function main(argv) {
  const root = resolve(fileURLToPath(import.meta.url), "../..");
  const problems = [];
  const denyPath = local(
    process.env.TR_DENYLIST ?? "~/.config/transcript-reconciliation/denylist.txt",
  );
  let denylist = [];
  if (existsSync(denyPath)) {
    denylist = readFileSync(denyPath, "utf8")
      .split("\n")
      .filter((line) => line.trim() !== "" && !line.startsWith("#"))
      .map((line) => line.trim());
  } else {
    problems.push("the denylist file is missing: without it the scan cannot check names");
  }
  const keyPaths = (
    process.env.TR_KEY_FILES ??
    "~/.config/llama/research.key:~/.config/huggingface/transcript-reconciliation.token"
  ).split(":");
  const keys = keyPaths
    .map(local)
    .filter(existsSync)
    .map((p) => readFileSync(p, "utf8").trim())
    .filter((k) => k.length >= 8);
  let files;
  if (argv.length > 0) {
    files = argv.flatMap((p) => walk(resolve(p)));
  } else {
    const listed = execFileSync("git", ["-C", root, "ls-files", "-co", "--exclude-standard"], {
      encoding: "utf8",
    });
    files = [
      ...listed
        .split("\n")
        .filter(Boolean)
        .map((f) => join(root, f)),
      ...walk(join(root, "dist")),
    ];
  }
  let scanned = 0;
  for (const file of files) {
    if (!existsSync(file) || !statSync(file).isFile()) continue;
    scanned += 1;
    const builtScript = file.startsWith(join(root, "dist") + "/") && file.endsWith(".js");
    const found = findings(readFileSync(file, "latin1"), denylist, keys, builtScript);
    for (const [name, n] of Object.entries(found))
      problems.push(`${file.replace(root + "/", "")}: ${name} (${n})`);
  }
  for (const line of problems) console.error(`scan: ${line}`);
  console.log(
    `scan: ${scanned} file(s), ${problems.length === 0 ? "clean" : `${problems.length} finding(s)`}`,
  );
  return problems.length === 0 ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2)));
}
