# transcript-reconciliation-explorer

> Facts only. The author has not yet edited this text. Nothing here is published until the author publishes it.

## What this is

AWAITS DAN'S PASS

## Facts

|                    |                                                                                                                                                                                          |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What it builds     | A static site of four pages: the loop (`/`), the post-mortem (`/post-mortem/`), the definitions (`/words/`) and the write-up (`/write-up/`)                                              |
| Content            | Two files. `content/journey-content.json` holds all text of pages 1 to 3. `content/writeup.md` is the author's write-up, which is page 4                                                 |
| Data               | `vendor/ledger/`: ledger version 2 of the source repository, copied from its tag `ledger-v2`. `ledger.pin.json` records the tag, the commit and the SHA-256 of each vendored file        |
| Counts             | Each count listed in the content file has an id, a value and an `of`. The build reads the same id from `vendor/ledger/counts.json` and stops if the value or the `of` differs. 45 counts |
| Source links       | Each source of a box or a line links to that file in the source repository, at the commit that `ledger.pin.json` records as `sourcesCommit`                                              |
| The author's slots | The text of the content file, and the section "What changes next time", which the site leaves out while its status is "author to write"                                                  |
| Stack              | React, TypeScript (strict), Vite. Markdown to HTML with `marked` when the site is built. Static output in `dist/`, one HTML file for each page                                           |
| Licence            | MIT for the code. The typeface Geist Mono has its own licence (SIL Open Font License), in its package                                                                                    |

## Where the data comes from

| Step | Where                                               | What                                                                                                           |
| ---- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| 1    | The source repository                               | The records: pre-registrations, result files, claims, labels, manifests, and the logs in its published dataset |
| 2    | The source repository, `python -m ledger.export_v2` | One file, ledger version 2, with a JSON Schema, its counts and a SHA-256. Committed at the tag `ledger-v2`     |
| 3    | This repository, `vendor/ledger/`                   | A copy of that file, its schema and its counts. The pin records their SHA-256                                  |
| 4    | This repository, `npm run data`                     | Checks the pin and the schema, checks each listed count by id, renders the write-up, writes the data file      |
| 5    | This repository, `npm run build`                    | The site                                                                                                       |

## Commands

| Command                                | What it does                                                                                                                                                 |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm install`                          | Installs the tools                                                                                                                                           |
| `npm run build`                        | Checks the ledger's hash and schema, the content file and every listed count, checks the types, builds the site into `dist/`                                 |
| `npm run dev`                          | The same checks, then a local server                                                                                                                         |
| `npm run test`                         | The tests: the pin, the schema, the count check, the text of each page against the content files, the keyboard, the colours, the scan                        |
| `npm run lint`, `npm run format:check` | Lint and format checks                                                                                                                                       |
| `npm run scan`                         | Fails on a private identifier in any file that git would commit and in `dist/`. It reads a denylist file outside the repository; a missing file is a finding |
| `npm run check`                        | All of the above, in order                                                                                                                                   |

## Verify the ledger

```
shasum -a 256 vendor/ledger/ledger.json
```

The result must be the `sha256` of `ledger.pin.json`, and the SHA-256 that the source repository records in
`ledger/v2/SHA256SUMS` at the tag `ledger-v2`.

## Change the text

| Step |                                                                                                                  |
| ---- | ---------------------------------------------------------------------------------------------------------------- |
| 1    | Edit `content/journey-content.json`. The `page` block holds the titles and the short lines around the content    |
| 2    | For a number that the ledger holds, add an object with its `id`, `value` and `of` to `counts` or `checkedCounts` |
| 3    | `npm run check`                                                                                                  |

## What the checks cannot show

- That a sentence is true. The build checks the listed counts against the ledger. A number inside a sentence is
  not read, and the sentence is not compared with its count.
- That the ledger is right. It is a file built from the records of the source repository.
- 3 numbers of the first lap have no id in the ledger: the split of the tool calls that had no sandbox event.
  Their source is the README of the source repository.
- That the write-up is right. The site shows the author's file, and a test checks that no word changed.
- That the pages look right. The tests render each page and check its text, its structure and its colours by
  rule. No test looks at a page.

## Notes for the author

AWAITS DAN'S PASS
