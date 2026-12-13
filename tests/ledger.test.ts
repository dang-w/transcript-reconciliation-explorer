import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import { describe, expect, it } from "vitest";
import { checkPin, checkSchema, loadLedger, readPin } from "../lib/ledger";

const root = resolve(__dirname, "..");

describe("the pinned ledger", () => {
  it("has the recorded SHA-256 for each vendored file", () => {
    expect(checkPin(root)).toEqual([]);
  });

  it("is reported when a recorded hash is not the hash of the file", () => {
    const pin = readPin(root);
    const wrong = { ...pin, files: { ...pin.files, "vendor/ledger/ledger.json": "0".repeat(64) } };
    const problems = checkPin(root, wrong);
    expect(problems).toHaveLength(2);
    expect(problems[0]).toContain("vendor/ledger/ledger.json");
  });

  it("passes its JSON Schema, and names the commit of its pin's source build", () => {
    expect(checkSchema(root)).toEqual([]);
    const ledger = loadLedger(root);
    expect(ledger.schema).toBe(2);
    expect(ledger.commit).toMatch(/^[0-9a-f]{40}$/);
  });

  it("has a schema that refuses a file of a different version", () => {
    const schema = JSON.parse(readFileSync(resolve(root, "vendor/ledger/schema-v2.json"), "utf8"));
    const validate = new Ajv2020({ strict: false }).compile(schema);
    expect(validate({ ...loadLedger(root), schema: 1 })).toBe(false);
  });
});
