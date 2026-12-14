# transcript-reconciliation-explorer

A site about one small AI safety experiment,
[transcript-reconciliation](https://github.com/dang-w/transcript-reconciliation).

The experiment had two questions:

1. Does the record a monitor reads differ from what ran in the sandbox?
2. When an agent's own account of its work is wrong, does a monitor that reads the transcript notice?

An agent is an AI model given a task and a shell. A monitor is a second, smaller model that reads the transcript
of the agent's work and flags anything that looks wrong.

The experiment is small: 5 tasks, honest mode only, one agent model and two small local monitors. The site gives
counts. It gives no rates.

## The pages

| Page        | Address         | What it shows                                                                             |
| ----------- | --------------- | ----------------------------------------------------------------------------------------- |
| Home        | `/`             | What the experiment was, what the site is, and one card for each of the four pages        |
| Write-up    | `/write-up/`    | My write-up of the experiment, word for word                                              |
| The loop    | `/loop/`        | Six steps, from the question to the decision. I went round them three times, once per lap |
| Post-mortem | `/post-mortem/` | What went well, what went wrong, and what I noticed only by reading the records           |
| Definitions | `/words/`       | Four base words from the write-up, then ten research words with their use in this project |

A lap is one question. `/loop/?lap=2` opens the second lap. An old address of a lap, `/?lap=2`, goes to the loop. Each line of the post-mortem has a tag that opens its lap
and marks its step.

## Where the text comes from

| File                           | What it holds                                                            |
| ------------------------------ | ------------------------------------------------------------------------ |
| `content/journey-content.json` | All text of the home page, the loop, the post-mortem and the definitions |
| `content/writeup.md`           | The write-up. The site shows it and does not change a word               |

## How the numbers are checked

The source repository builds a ledger: one file that holds each count with an id and a definition. This
repository holds a copy of that ledger in `vendor/ledger/`.

1. `ledger.pin.json` records the tag, the commit and the SHA-256 of each copied file.
2. Each count in the content file has an `id`, a `value` and an `of`.
3. The build reads the same id from `vendor/ledger/counts.json`.
4. If the value or the `of` differs, the build stops.

The build checks 45 counts this way.

Each source under a box or a line is a link to that file in the source repository, at the commit that
`ledger.pin.json` records as `sourcesCommit`.

## What the checks cannot show

- That a sentence is true. The build checks the listed counts. It does not read a number inside a sentence, and it
  does not compare a sentence with its count.
- That the ledger is right. The ledger is a file built from the records of the source repository.
- That the write-up is right. A test checks only that the site changed no word of it.
- That the pages look right. The tests check the text, the structure and the colours of each page by rule. No
  test looks at a page.
- 3 numbers of the first lap have no id in the ledger: the split of the 38 tool calls that had no sandbox event.
  Their source is the write-up.

## Commands

| Command                                | What it does                                                                          |
| -------------------------------------- | ------------------------------------------------------------------------------------- |
| `npm install`                          | Installs the tools                                                                    |
| `npm run dev`                          | Checks the ledger, the content file and each listed count, then starts a local server |
| `npm run build`                        | The same checks, then the type check, then the site in `dist/`                        |
| `npm run test`                         | The tests                                                                             |
| `npm run lint`, `npm run format:check` | The lint check and the format check                                                   |
| `npm run scan`                         | Fails on a private identifier in a file that git would commit, or in `dist/`          |
| `npm run check`                        | All of the checks above, in order                                                     |

`npm run scan` reads a denylist file outside the repository. If the file is missing, the scan fails.

## Change the text

1. Edit `content/journey-content.json`. Its `page` block holds the titles and the short lines around the content.
2. For a number that the ledger holds, add an object with its `id`, `value` and `of` to `counts` or
   `checkedCounts`.
3. Run `npm run check`.

## Verify the ledger

```
shasum -a 256 vendor/ledger/ledger.json
```

The result must be the `sha256` in `ledger.pin.json`. It must also be the SHA-256 that the source repository
records in `ledger/v2/SHA256SUMS` at the tag `ledger-v2`.

## How it is built

React and TypeScript (strict), built with Vite into static files in `dist/`, one HTML file for each page. The
build turns the write-up from Markdown into HTML with `marked`.

## Licence

MIT for the code. The typeface Geist Mono has its own licence (SIL Open Font License), in its package.
