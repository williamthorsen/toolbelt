# Changelog

All notable changes to this project will be documented in this file.

## 0.8.2 — 2026-12-25

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.errors` to 0.12.1

## 0.8.1 — 2026-12-15

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.errors` to 0.12.0

## 0.8.0 — 2026-11-19

### 🎉 Features

- 🚨 **Breaking:** Promote testing's captureError, captureStdio, and pointCwdAt to the release tier (#760)

  Promotes `captureError`, `captureStdio`, and `pointCwdAt` in `@williamthorsen/toolbelt.testing` to the release tier, so that they import from the package root and no longer from `/candidate`. The package's ReadyUp kit now names the root in the fix advice that it gives for hand-rolled error and stdio capture.

- 🚨 **Breaking:** Promote vitest's silenceConsole, disposeOnTestFinished, makeFixture, throwOnProcessExit, and ProcessExitError to the release tier (#761)

  Promotes `silenceConsole`, `disposeOnTestFinished`, `makeFixture`, and `throwOnProcessExit`, with `ProcessExitError`, `ConsoleMethod`, and `MockedProcessExit`, in `@williamthorsen/toolbelt.vitest` to the release tier, which moves their import path from `@williamthorsen/toolbelt.vitest/candidate` to the package root. Updates the fix texts in the package's adoption kit to name the package root as the import path for those functions.

## 0.7.3 — 2026-11-17

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.errors` to 0.11.3

## 0.7.2 — 2026-11-16

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.errors` to 0.11.2

## 0.7.1 — 2026-11-16

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.errors` to 0.11.1

## 0.7.0 — 2026-11-15

### 🎉 Features

- Adds `SecretStoreError`, which `createKeychainStore` and every store method now throw when the keychain is unavailable on the platform, the `security` command cannot run, is killed, or exits non-zero, its output cannot be parsed, or a write cannot be verified or was not stored intact. (#647)
- Adds `SecretPromptError`, which `promptSecret` now throws when the two entries differ or when the input ends before a secret is entered. (#647)
- Sets the `name` of `UnstorableSecretError` to "UnstorableSecretError", so that a logged or serialized instance no longer identifies itself as `Error`. (#647)

### 🧪 Tests

- Adds `seedKeychainItem` to `test-utils/createTempKeychain.ts` and seeds the fixture items in `createKeychainStore.tool.test.ts` through it, which removes that test's own copies of `SECURITY_PATH` and `runSecurity`. (#643)

### 📚 Documentation

- Adds `<!-- readme-type: library -->` to the published packages' READMEs that lacked a type marker and `<!-- readme-type: internal -->` to the `adoption` and `tools` READMEs. (#645)

## 0.6.4 — 2026-11-15

### 🐛 Bug fixes

- Fixes the issue that the store returned by `createKeychainStore` copied only the message of the error raised when `/usr/bin/security` could not be launched, and keeps that error as the `cause` of the thrown error, so that a caller can read its `code`, such as `ENOENT`. (#616)

### 🔒 Security

- Removes the password from the error that a `createKeychainStore` store's `findSecret` or `setSecret` throws when `security` prints the password as a malformed hexadecimal value or without double quotes, which exposed the secret to any log or output that recorded the error. (#615)

### ♻️ Refactoring

- Renames the private helpers `itemArgs` and `keychainArgs` in `packages/secrets/src/internal/securityCommands.ts` to `buildItemArgs` and `buildKeychainArgs`, which matches the neighboring `buildDeleteArgs`, `buildFindArgs`, and `buildHasArgs`. (#630)

### 🧪 Tests

- Makes the read-only examples in `createKeychainStore.tool.test.ts` share one seeded keychain per file and gives each example that writes or deletes a keychain of its own that contains only the items that the example needs. (#619)

## 0.6.3 — 2026-11-12

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.errors` to 0.10.1

## 0.6.2 — 2026-11-12

### Notes

- Forced version bump.

## 0.6.1 — 2026-11-09

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.errors` to 0.9.1

## 0.6.0 — 2026-10-25

### 🎉 Features

- Adds the structured changelog `.meta/changelog.json` to each package's npm tarball, beside `CHANGELOG.md`. (#398)

### ♻️ Refactoring

- Replaces hand-rolled error descriptions, `instanceof Error` checks on caught values, record guards, directory ascents, and first-letter capitalization in package source with `describeError`, `isError`, `isRecord`, `isRecordOrArray`, `listDirectoryChain`, and `capitalize`, and declares each helper's package from another workspace as a `workspace:*` runtime dependency of the package that adopts it. (#400)

## 0.5.0 — 2026-10-11

### 🪦 Removed

- 🚨 **Breaking:** Removes the `tb-secret` executable from `@williamthorsen/toolbelt.secrets`, along with its `bin` declaration and its README section, and links the README to `thor-secret` in `@williamthorsen/secret-tools`. (#384)

## 0.4.3 — 2026-10-11

### ♻️ Refactoring

- Replaces the private `readStreamText` copies in the `tb-jira` and `tb-secret` bins with imports from `@williamthorsen/toolbelt.cli/candidate`. (#381)

## 0.4.2 — 2026-10-09

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.cli` to 0.4.0

## 0.4.1 — 2026-10-07

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.cli` to 0.3.0

## 0.4.0 — 2026-10-06

### 🎉 Features

- Moves the argument parsing, dispatch, and help of `tb-git`, `tb-jira`, `tb-node`, and `tb-secret` to `@williamthorsen/toolbelt.cli`, which generates each command's help from its schema and reports a usage error as `Error: <message>`, followed by a `Did you mean` line for a mistyped command and a pointer to that command's `--help`. (#365)
- Adds `-V` to `tb-git`, `tb-jira`, `tb-node`, and `tb-secret` as a short form of `--version`. (#365)

## 0.3.1 — 2026-10-02

### 🧪 Tests

- Corrects test titles and one test input that misstated what their tests check, among them an `asNonEmptyArray` title that called a mutable array immutable and a `setDifference` test named for arrays that passed `Set` instances. (#353)

### 📚 Documentation

- Audits the comments in every authored TypeScript, JavaScript, shell, and YAML source and every `tsconfig*.json` against the comment discipline, cutting comments that paraphrase the code or narrate history, rewriting doc descriptions in the third-person indicative, and adding descriptions to the functions, methods, and classes that had none. (#353)
- Revises READMEs, doc comments, and test names across the repository to follow the current `plain-speech` and writing-preference rules. (#354)
- Rewords the help text and messages printed by `tb-jira`, `tb-node`, and `tb-secret`, and the advice and skip reasons reported by the adoption kits, to follow the same writing conventions. (#354)

## 0.3.0 — 2026-09-15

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

## 0.2.0 — 2026-09-06

### 🎉 Features

- Add createKeychainStore and tb-secret to toolbelt.secrets (#276)

  Adds the first exports to `@williamthorsen/toolbelt.secrets`: `createKeychainStore`, which stores and reads secrets in the macOS keychain with no external dependency. Also adds `tb-secret`, a command that exposes the same store to a shell caller.

  Supports macOS only.

- Ship the tb-jira CLI and document toolbelt.atlassian (#295)

  - Adds the `tb-jira` binary to `@williamthorsen/toolbelt.atlassian`: Its `configure-project` subcommand reconciles a Jira project's statuses, workflow transitions, and board features against a spec file owned by the consuming repo, and `--dry-run` prints the plan and writes nothing.
  - Adds a `tb-jira auth` subcommand, which stores, replaces, and removes the Jira API token in the keychain and reports which source would supply it without printing the token.
  - Adds `resolveJiraSite`, `findJiraTokenSource`, and `JiraTransportError` to `@williamthorsen/toolbelt.atlassian/candidate`, so library code can resolve the site, name which link of the token chain would answer without reading the token, and tell a request that Jira rejected from one that never reached Jira.
  - Adds `promptSecret` and `UnstorableSecretError` to `@williamthorsen/toolbelt.secrets/candidate`, so a caller outside that package can prompt for a secret without echoing it and can tell a token refused by the keychain from a keychain that could not be reached.

### 🐛 Bug fixes

- Stop truncating a secret longer than 128 characters (#278)

  Fixes an issue where `tb-secret set` and `setSecret` stored the first 128 bytes of a longer secret and reported success, so an API token of ordinary length was silently corrupted. Secrets of up to ~2,000 bytes can now be stored; an empty secret or a secret that exceeds the limit is refused.

  At a terminal, `tb-secret set` now prompts for the secret twice. An abandoned prompt reports that nothing was stored.

  Separately, a write can now target a named keychain: `createKeychainStore` returns a writable store for any keychain, and `tb-secret set` now has a `--keychain` option.

- Point every package bin at a committed wrapper (#296)

  - Points the `tb-git`, `tb-jira`, and `tb-secret` commands at committed wrappers under each package's `bin/`, so the target exists when the package manager links the command rather than only after a build.

- Fix piped-stdin reads and unhandled EPIPE in the CLIs (#301)

  - Fixes an issue where `tb-secret set` and `tb-jira auth set` failed with `EAGAIN: resource temporarily unavailable` when the producer of a piped credential delayed its first byte, as `tb-secret get`, `op read`, and `gh auth token` all do.
  - Stops `tb-secret`, `tb-jira`, and `tb-git` from crashing with an unhandled `EPIPE` when the reader on their stdout or stderr exits first, so that `tb-secret get | head -1` ends quietly, as a program that ignores `SIGPIPE` does.

### 🏗️ Internal features

- Scaffold toolbelt.secrets for credential storage (#275)

  Scaffolds `packages/secrets`, an empty workspace for storing and retrieving secrets in the OS credential store, publishing to npm as `@williamthorsen/toolbelt.secrets`.

### 📚 Documentation

- Repair the repository's prose and record every rejection's ground (#290)

  Applies one repo-wide `revise-prose` sweep across the repository's READMEs, `AGENTS.md`, source comments, doc descriptions, and test names.

- Restore relativizers across atlassian, secrets, and the workflows (#304)

  - Revises documentation and comments to align with plain-speech doctrine and writing conventions.

<!-- Generated by release-kit. Do not edit this file. Use .meta/changelog-overrides.json to override entries. -->
