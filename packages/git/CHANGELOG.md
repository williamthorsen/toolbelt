# Changelog

All notable changes to this project will be documented in this file.

## 0.7.12 — 2026-12-25

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.numbers` to 9.0.1
- Bumped `@williamthorsen/toolbelt.strings` to 11.0.1

## 0.7.11 — 2026-11-19

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.numbers` to 9.0.0
- Bumped `@williamthorsen/toolbelt.strings` to 11.0.0

## 0.7.10 — 2026-11-17

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.numbers` to 8.1.3
- Bumped `@williamthorsen/toolbelt.strings` to 10.0.1

## 0.7.9 — 2026-11-16

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.numbers` to 8.1.2
- Bumped `@williamthorsen/toolbelt.strings` to 10.0.0

## 0.7.8 — 2026-11-16

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.numbers` to 8.1.1
- Bumped `@williamthorsen/toolbelt.strings` to 9.0.2

## 0.7.7 — 2026-11-15

### 🐛 Bug fixes

- Fixes the issue that `deriveBranchNumber` returned an inexact result for a ticket number beyond 2^53 and `NaN` for an infinite one, which now throws a `RangeError`. (#603)

### 📦 Dependencies

- Removes the `@williamthorsen/toolbelt.testing` devDependency, which neither package imports, from `atlassian` and `git`, along with the matching importer entries in `pnpm-lock.yaml`. (#602)

### 📚 Documentation

- Adds the `<!-- readme-type: library -->` marker to the top of `packages/git/README.md`, which declares it a library README as the `filesystem` README already is. (#595)

## 0.7.6 — 2026-11-13

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.strings` to 9.0.0

## 0.7.5 — 2026-11-12

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.strings` to 8.2.4

## 0.7.4 — 2026-11-12

### Notes

- Forced version bump.

## 0.7.3 — 2026-11-09

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.strings` to 8.2.2

## 0.7.2 — 2026-11-07

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.strings` to 8.2.1

## 0.7.1 — 2026-10-31

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.strings` to 8.2.0

## 0.7.0 — 2026-10-25

### 🎉 Features

- Adds the structured changelog `.meta/changelog.json` to each package's npm tarball, beside `CHANGELOG.md`. (#398)

## 0.6.1 — 2026-10-24

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.strings` to 8.0.4

## 0.6.0 — 2026-10-11

### 🪦 Removed

- 🚨 **Breaking:** Removes the `tb-git` command from `@williamthorsen/toolbelt.git`, whose `deriveBranchNumber` and `findBranchTicketRef` functions stay exported. (#383)

## 0.5.3 — 2026-10-11

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.cli` to 0.5.0

## 0.5.2 — 2026-10-09

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.cli` to 0.4.0
- Bumped `@williamthorsen/toolbelt.strings` to 8.0.3

## 0.5.1 — 2026-10-07

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.cli` to 0.3.0

## 0.5.0 — 2026-10-06

### 🎉 Features

- Moves the argument parsing, dispatch, and help of `tb-git`, `tb-jira`, `tb-node`, and `tb-secret` to `@williamthorsen/toolbelt.cli`, which generates each command's help from its schema and reports a usage error as `Error: <message>`, followed by a `Did you mean` line for a mistyped command and a pointer to that command's `--help`. (#365)
- Adds `-V` to `tb-git`, `tb-jira`, `tb-node`, and `tb-secret` as a short form of `--version`. (#365)

## 0.4.2 — 2026-10-02

### 📚 Documentation

- Audits the comments in every authored TypeScript, JavaScript, shell, and YAML source and every `tsconfig*.json` against the comment discipline, cutting comments that paraphrase the code or narrate history, rewriting doc descriptions in the third-person indicative, and adding descriptions to the functions, methods, and classes that had none. (#353)
- Revises READMEs, doc comments, and test names across the repository to follow the current `plain-speech` and writing-preference rules. (#354)

## 0.4.1 — 2026-09-17

### Dependency updates

- Bumped `@williamthorsen/toolbelt.strings` to 8.0.1

## 0.4.0 — 2026-09-15

### 🎉 Features

- 🚨 **Breaking:** Move createTempTree from toolbelt.filesystem to toolbelt.testing (#313)

  - Moves `CreateTempTreeOptions` and the `TempTree` handle to `@williamthorsen/toolbelt.testing/candidate` along with `createTempTree`.

  Migration: Import `createTempTree`, `CreateTempTreeOptions`, and `TempTree` from `@williamthorsen/toolbelt.testing/candidate`, and declare `@williamthorsen/toolbelt.testing` in the manifest that declared `@williamthorsen/toolbelt.filesystem` for them.

### ⚙️ Tooling

- Remove the stale repo-local cliff.toml and normalize changelog titles (#327)

  - Stops `release-kit prepare` from printing a "skipped due to grouping error(s)" warning for each releasable workspace by letting it resolve the git-cliff template bundled with release-kit, previously overridden by the root `cliff.toml`.
  - Excludes commits without a ticket prefix from future changelog entries.
  - Renames the section titles in every `packages/*/.meta/changelog.json`, except `Dependency updates`, to the headings of release-kit's work-type taxonomy, such as "🎉 Features" and "🏗️ Internal features", and regenerates each `CHANGELOG.md` so that release-kit orders existing and new sections by the same rule.
  - Causes the next `release-kit prepare` to plan patch releases of `dstructs`, `hof`, and `sets`, which had no other commits since their last release, because the changelog commit touches every workspace.

### 📚 Documentation

- Align prose with plain-speech doctrine and writing conventions (#306)

  - Copy-edits prose across the repo: comments, test names, package READMEs, and `AGENTS.md`.
  - Rewrites a few user-facing strings as well, among them `configure-project`'s help text and the errors from `parseProjectSpec`, `securityCommands`, and `hashString`.

## 0.3.1 — 2026-09-06

### 🐛 Bug fixes

- Point every package bin at a committed wrapper (#296)

  - Points the `tb-git`, `tb-jira`, and `tb-secret` commands at committed wrappers under each package's `bin/`, so the target exists when the package manager links the command rather than only after a build.

- Fix piped-stdin reads and unhandled EPIPE in the CLIs (#301)

  - Fixes an issue where `tb-secret set` and `tb-jira auth set` failed with `EAGAIN: resource temporarily unavailable` when the producer of a piped credential delayed its first byte, as `tb-secret get`, `op read`, and `gh auth token` all do.
  - Stops `tb-secret`, `tb-jira`, and `tb-git` from crashing with an unhandled `EPIPE` when the reader on their stdout or stderr exits first, so that `tb-secret get | head -1` ends quietly, as a program that ignores `SIGPIPE` does.

### 📚 Documentation

- Repair reduced object relatives in the READMEs and AGENTS.md (#263)

  Repairs the reduced object relative in `AGENTS.md`, the root `README.md`, and the package READMEs.

- Repair the repository's prose and record every rejection's ground (#290)

  Applies one repo-wide `revise-prose` sweep across the repository's READMEs, `AGENTS.md`, source comments, doc descriptions, and test names.

## 0.3.0 — 2026-08-30

### 🎉 Features

- Add a tb-git CLI for branch-number and ticket-ref (#250)

  Adds a `tb-git` command to `@williamthorsen/toolbelt.git`, enabling the use of `deriveBranchNumber` and `findBranchTicketRef` on the command line. `tb-git branch-number` prints the number derived from a branch name; `tb-git ticket-ref` prints the ID of the ticket encoded by the name, or the whole ref when the `--json` option is used. Both take an optional branch name and otherwise use the checked-out branch.

## 0.2.0 — 2026-08-28

### 🎉 Features

- Add findBranchTicketRef and deriveBranchNumber to toolbelt.git (#239)

  Adds `findBranchTicketRef` and `deriveBranchNumber` to `@williamthorsen/toolbelt.git` at the candidate tier.

  `findBranchTicketRef` extracts the ticket ID encoded in a branch name. `deriveBranchNumber` relies on it to give every branch a stable number: the ticket's if the branch name includes one, and otherwise a `hashString` digest of the name. The number is bounded by the caller-specified range.

### 🏗️ Internal features

- Scaffold toolbelt.git for git utilities (#235)

  Adds `packages/git`, an empty `@williamthorsen/toolbelt.git` at version `0.1.0` with its four maturity tiers in place.

<!-- Generated by release-kit. Do not edit this file. Use .meta/changelog-overrides.json to override entries. -->
