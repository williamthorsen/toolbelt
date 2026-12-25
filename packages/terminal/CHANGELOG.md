# Changelog

All notable changes to this project will be documented in this file.

## 0.4.1 — 2026-12-25

### 📦 Dependencies

- Upgrade dependencies to their latest compatible versions (#836)

  Upgrades the repository's dependencies to their latest compatible versions, among them the `@williamthorsen/eslint-config-typescript` and `@williamthorsen/strict-lint` majors, and edits the code to satisfy the two `unicorn` rules that those majors now report as errors. It also excludes `@agentclientprotocol/sdk` and `ai` from `nmr upgrade`, because their next releases either remove an API that `acp` uses or depend on a package that pnpm's trust policy refuses to install.

## 0.4.0 — 2026-11-27

### 🎉 Features

- Adds a `changed` status to `STATUS_GLYPHS`, shown as 🔄 in rich output and `CHANGE` in plain output, for a command that installed, set, or moved something, and widens the plain column from 5 cells to 6 to fit the longer word. (#801)

### 🧪 Tests

- Replaces the two overlapping environment-variable cases in `resolveOutputStyle.unit.test.ts` with one case per style, each run on the stream for which detection chooses the other style, so that each case fails unless the variable outranks detection. (#690)

### 📚 Documentation

- Removes the nine per-export sections from `packages/terminal/README.md` and moves the facts that only those sections stated into each export's doc comment, adding `@example` blocks to seven of the exports. (#681)
- Opens `packages/terminal/README.md` with a note that every export is imported from the `/candidate` subpath and a minimal example that resolves an output style and prints a status glyph. (#681)

## 0.3.2 — 2026-11-16

### ♻️ Refactoring

- Reorders the top-level declarations of the `cli` and `terminal` candidate-tier modules to follow the layout rulebook's declaration order, moving declarations only. (#662)

## 0.3.1 — 2026-11-12

### Notes

- Forced version bump.

## 0.3.0 — 2026-10-25

### 🎉 Features

- Adds the structured changelog `.meta/changelog.json` to each package's npm tarball, beside `CHANGELOG.md`. (#398)

## 0.2.1 — 2026-10-02

### 📚 Documentation

- Audits the comments in every authored TypeScript, JavaScript, shell, and YAML source and every `tsconfig*.json` against the comment discipline, cutting comments that paraphrase the code or narrate history, rewriting doc descriptions in the third-person indicative, and adding descriptions to the functions, methods, and classes that had none. (#353)
- Adds `@category` tags to 50 exported tier functions and classes, and `@stage` tags to the 49 of them that lacked one, which puts those 49 under the check in `stage-tag-alignment`. (#353)
- Revises READMEs, doc comments, and test names across the repository to follow the current `plain-speech` and writing-preference rules. (#354)

## 0.2.0 — 2026-09-17

### 🎉 Features

- Add resolveOutputStyle and detectOutputStyle to toolbelt.terminal (#340)

  - Adds `resolveOutputStyle` to the `/candidate` subpath of `@williamthorsen/toolbelt.terminal`, which chooses `rich` or `plain` output by reading a CLI flag first, then an environment variable, then detection, with `auto` from either source deferring to detection.
  - Adds `detectOutputStyle`, which returns `rich` only when `CI` is unset, empty, or `'false'`, the stream is a terminal, and `TERM` is not `linux`, and `plain` otherwise.
  - Adds `describeInvalidOutputStyle`, which composes the usage message naming the accepted settings, since `resolveOutputStyle` returns a value that names no style in an `invalid` field rather than throwing.

- Add a glyph set with rich and plain variants to toolbelt.terminal (#341)

  - Adds `defineGlyphSet` to `@williamthorsen/toolbelt.terminal/candidate`, which pairs a rich and a plain rendering under each name and derives every glyph's terminal width from the rules that it enforces: a rich glyph is one `Emoji_Presentation` code point outside the regional indicators and two cells wide, and a plain glyph is printable ASCII and as wide as its length.
  - Adds `measureGlyphColumn`, which reports the widest glyph of one style in a set, so a caller pads a column to a derived width instead of a hardcoded gutter that a longer word silently invalidates.
  - Adds `STATUS_GLYPHS`, a set giving each of `blocked`, `failed`, `info`, `passed`, `skipped`, and `warning` a rich glyph and a plain uppercase word, with `passed`, `failed`, and `skipped` told apart by shape rather than by hue alone.

- Add width measurement, wrapping, and truncation to toolbelt.terminal (#342)

  - Adds `measureWidth`, `wrapToWidth`, and `truncateToWidth` to the `/candidate` subpath of `@williamthorsen/toolbelt.terminal`, each measuring text in terminal columns rather than UTF-16 length, so `wrapToWidth` and `truncateToWidth` keep a wide character or emoji whole, close every ANSI style that they open, and exceed the requested width only for a word wider than it or an indent that reserves every column of it.
  - Declares the package's first third-party runtime dependencies: `cli-truncate`, `slice-ansi`, `string-width`, and `wrap-ansi`, which install nine packages in all for every consumer of `@williamthorsen/toolbelt.terminal`, including one importing only `resolveOutputStyle`.

### 🏗️ Internal features

- Scaffold toolbelt.terminal and document the placeholder publish (#339)

  - Adds `packages/terminal` at `0.1.0` and registers it in `.config/release-kit.config.ts`, `.github/labels.yaml`, `.meta/label-map.json`, `pnpm-lock.yaml`, and the domain list in `AGENTS.md`.
  - Documents the placeholder publish that precedes `npm trust` in the root README's one-time setup.
  - Corrects the lockfile statement in `AGENTS.md` and `packages/_template/README.md`: a scaffold's `packages/{domain}: {}` importer is added by hand, because pnpm writes none for a dependency-less workspace and CI's frozen install fails without it.

<!-- Generated by release-kit. Do not edit this file. Use .meta/changelog-overrides.json to override entries. -->
