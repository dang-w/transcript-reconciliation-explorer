import { describe, expect, it } from "vitest";
// @ts-expect-error: the scan is a plain script with no type file
import { findings } from "../scripts/scan.mjs";

const scan = findings as (
  text: string,
  denylist?: string[],
  keys?: string[],
  builtScript?: boolean,
) => Record<string, number>;
// The test strings are put together from parts, so that this file passes the scan itself.
const home = (name: string) => ["", "Users", name, "x"].join("/");

describe("the scan", () => {
  it("finds a home path, a private address, a tailnet name, a local host name and key material", () => {
    expect(scan(home("someone"))).toEqual({ "home-directory path": 1 });
    expect(scan(`address ${[10, 1, 2, 3].join(".")}`)).toEqual({ "private network address": 1 });
    expect(scan(["box", "ts", "net"].join("."))).toEqual({ "tailnet name": 1 });
    expect(scan(["printer", "local"].join("."))).toEqual({ "local host name": 1 });
    expect(scan(`${"hf"}_${"a".repeat(34)}`)).toEqual({ "key material": 1 });
  });

  it("keeps the two exemptions of the source repository, and no other", () => {
    expect(scan(["", "home", "user", ""].join("/"))).toEqual({});
    expect(scan(`nameserver ${[192, 168, 5, 1].join(".")}`)).toEqual({});
    expect(scan(`nameserver ${[192, 168, 1, 1].join(".")}`)).toEqual({
      "private network address": 1,
    });
    expect(scan(["", "home", "dana", ""].join("/"))).toEqual({ "home-directory path": 1 });
  });

  it("finds a string of the denylist as a whole word only, and the contents of a key file", () => {
    expect(scan("the host mybox is here", ["mybox"])).toEqual({ "string of the denylist": 1 });
    expect(scan("the word mybox2 is not it", ["mybox"])).toEqual({});
    expect(scan("the name Mybox with another case is not it", ["mybox"])).toEqual({});
    expect(scan("token abcdefgh12345678 here", [], ["abcdefgh12345678"])).toEqual({
      "contents of a local key file": 1,
    });
  });

  it("finds the name of a private working note", () => {
    expect(scan(`see the ${"hand"}${"off"} file`)).toEqual({ "name of a private working note": 1 });
  });

  it("lets a one-letter variable read the property local in a built script, and nothing more", () => {
    const code = ["e", "local"].join(".");
    expect(scan(`f(${code})`, [], [], true)).toEqual({});
    expect(scan(`f(${code})`)).toEqual({ "local host name": 1 });
    expect(scan(["printer", "local"].join("."), [], [], true)).toEqual({ "local host name": 1 });
  });
});
