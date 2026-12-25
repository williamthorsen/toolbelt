# Changelog

All notable changes to this project will be documented in this file.

## 0.9.2 — 2026-12-25

### 📦 Dependencies

- Upgrade dependencies to their latest compatible versions (#836)

  Upgrades the repository's dependencies to their latest compatible versions, among them the `@williamthorsen/eslint-config-typescript` and `@williamthorsen/strict-lint` majors, and edits the code to satisfy the two `unicorn` rules that those majors now report as errors. It also excludes `@agentclientprotocol/sdk` and `ai` from `nmr upgrade`, because their next releases either remove an API that `acp` uses or depend on a package that pnpm's trust policy refuses to install.

## 0.9.1 — 2026-12-15

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.errors` to 0.12.0

## 0.9.0 — 2026-11-19

### 🎉 Features

- 🚨 **Breaking:** Promotes `captureError`, `captureStdio`, and `pointCwdAt`, with their types, to the release tier of `@williamthorsen/toolbelt.testing`, the stable API exported from the package root, and removes them from the `/candidate` subpath. (#760)

### ♻️ Refactoring

- Replaces the hand-rolled record guard in `captureWarnings` with `isRecord` from `@williamthorsen/toolbelt.objects` and removes the suppression of `toolbelt.objects/no-hand-rolled-record-guard` that the guard needed. (#735)
- Moves the `blankNonCode` call from every adoption detector into `defineAdoptionKit`, whose detectors now take the `(code, source)` signature declared by the new `AdoptionDetector` type, and removes the five combiner modules (`listArrayIdioms`, `listFilesystemIdioms`, `listMathIdioms`, `listObjectIdioms`, `listStringIdioms`), so that a detector no longer has to blank its own source. (#766)

## 0.8.7 — 2026-11-17

### 🐛 Bug fixes

- Fixes the issue that `captureWarnings` recorded an `emitWarning` call that Node rejects, such as `emitWarning(42)` or a call whose type or code is not a string, rather than throwing Node's `TypeError` with code `ERR_INVALID_ARG_TYPE`. (#712)
- Fixes the issue that `captureWarnings` named a warning `''` when its type was the empty string, while Node names such a warning `Warning`. (#712)

### ♻️ Refactoring

- Moves `findEnclosingBlockEnd`, `findLiteralEnd`, and `BRACKETS` from `testing`'s `listCaptureSites` into `packages/adoption`, and replaces the hand-rolled `$` escapes in `listCaptureSites` and `errors`' `listMissingPathSites` with `RegExp.escape`. (#705)
- Replaces the `detect` option of `defineAdoptionKit` with a `detectors` array, whose sites the assembler merges in line order, and deletes the `listSites` combiners from `testing` and `vitest`. (#707)

### 🧪 Tests

- Builds the fixture strings in the `packages/testing/src/readiness/__tests__/` tests with `dedent` from `@williamthorsen/toolbelt.strings`, now a devDependency of `toolbelt.testing`, and removes the eleven `toolbelt.strings/no-joined-line-array` suppressions that cited a dependency cycle that no longer exists. (#704)
- Restores the spies in the `captureStdio`, `pointCwdAt`, and `outputGuard` tests through `using` declarations instead of `mockRestore()` calls, `onTestFinished`, and a hand-built `Disposable`, so that a failing assertion in the `captureStdio` tests no longer leaves `console.info` spied for the rest of the file. (#708)
- Replaces the ten per-method tests that check that a `TempTree` method throws on a path ascending out of the tree with one `it.each` table in `createTempTree.unit.test.ts`, and adds a row for `readJson`, which had not had a containment test. (#710)

### 📚 Documentation

- Replaces the per-export sections of `packages/testing/README.md` and `packages/vitest/README.md` with an export list and usage sections grouped by concern, and moves the edge cases that those sections stated into the exports' doc comments. (#713)
- Removes the claim in `packages/testing/README.md` that the package declares no dependencies. (#713)

## 0.8.6 — 2026-11-16

### ♻️ Refactoring

- Move findEnclosingBody into packages/adoption (#686)

  Moves `findEnclosingBody`, which returns the innermost function body that contains an offset, from the `cli` kit's `listParserSites` into `packages/adoption` as a shared scanning primitive, and recompiles the kit bundles whose input lists the move changed.

## 0.8.5 — 2026-11-16

### ♻️ Refactoring

- Move the cli kit's import-binding reader into adoption (#666)

  Moves the import-binding reader out of the cli kit's parser detector and into `packages/adoption` as `readImportBindings`, which takes the export name and the module specifiers to read. With this move, `cli`'s `readiness/` contains only its detector and its export list. The change also recompiles the committed kits of the thirteen packages that bundle `packages/adoption`.

## 0.8.4 — 2026-11-15

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.errors` to 0.11.0

## 0.8.3 — 2026-11-12

### ♻️ Refactoring

- Move the top-level comma splitter into adoption (#551)

  Adds `listTopLevelSpans` to `packages/adoption`, which splits a range of text at its top-level commas and returns each item as a `TextSpan` of offsets into the text, and builds `listTopLevelArguments` and the `strings` kit's `listElementSpans` on it in place of the bracket-depth loop that each kept.

### 🧪 Tests

- Adds `selectCheck` to `@williamthorsen/toolbelt.adoption/test-utils` and uses it in the kit tool tests in place of selection by position or by a file-local helper, which keeps a reordered or added check from moving an assertion onto a different check and makes a renamed id fail the test. (#564)
- Changes the skip test in eight kit tool test files to assert that every check in the kit skips, rather than only the first one. (#564)

## 0.8.2 — 2026-11-12

### 🐛 Bug fixes

- Share one function-literal reader across the readiness kits (#470)

  Fixes the issue that the biased-shuffle check in the `@williamthorsen/toolbelt.arrays` ReadyUp kit missed an inline `function` comparator whose parameter list contains braces, such as `function (a: { n: number }, b: { n: number }) { return Math.random() - 0.5; }`. The change moves the function-literal parsing of the `arrays`, `async`, and `vitest` kits into one shared reader in `adoption`, which finds a `function` expression's body past the braces in its parameter list.

- Claim a trailing-comma setTimeout as a hand-rolled sleep (#487)

  Fixes the issue that the `@williamthorsen/toolbelt.async` ReadyUp kit did not report a hand-rolled sleep whose `setTimeout` call ends in a trailing comma, such as `setTimeout(resolve, 50,)`, as a candidate for `delay`. Replaces the two private copies of the argument splitter, which disagreed on the trailing comma, with one splitter in `packages/adoption` that the async and numbers kits both import.

### 🧪 Tests

- Adds `createKitFixture`, which creates a tracked repo, points `process.cwd()` at it, and lists a kit's checks imported afresh, and `runEveryCheck`, which returns every check's report in order, to `@williamthorsen/toolbelt.adoption/test-utils`, and rewrites the kit tests in `src/readiness/__tests__/kit.tool.test.ts` to replace the repeated `createTrackedRepo`, `pointCwdAt`, and `listFreshKitChecks` calls with them. (#469)

### 📦 Dependencies

- Upgrades the catalog's `readyup` from 0.45.1 to 0.46.0 and recompiles each package's `.readyup/kits/default.js` and `.readyup/manifest.json`, because the bundled check utilities changed: `readFile` no longer throws `EISDIR` for a directory path. (#537)

## 0.8.1 — 2026-11-09

### ♻️ Refactoring

- Split the path-expression reader out of listDirectoryAscents (#437)

  Moves the path-expression reader out of `packages/adoption/src/portable/listDirectoryAscents.ts` into its own module, `readPathParts.ts`, adds unit tests for it, and changes it to take each template literal from `listTemplateLiterals` instead of walking templates itself. Recompiles the committed kit bundles to match.

- Bring adoption's kit and ascent modules to the declaration-order and naming rules (#438)

  Reorders the declarations in four `packages/adoption` files to follow the declaration-order rule, which puts the exported logic first and the helpers after it, and makes small naming and structure cleanups in the same files.

### 🧪 Tests

- Replaces each kit test's local copy of the checklist helper with `listKitChecks` from `@williamthorsen/toolbelt.adoption/test-utils`, which throws when the kit's first checklist is missing or staged rather than return an empty list against which an assertion over every check passes. (#434)
- Replaces the copied `listSweptFiles` helper and `JS_TS_EXTENSION` regex in every `self-sweep.unit.test.ts` with `listJsTsSources` from `@williamthorsen/toolbelt.adoption/test-utils`, which lists the files directly inside each given directory that adoption's `isJsTsSource` accepts. (#435)
- Adds `listFreshKitChecks` to `@williamthorsen/toolbelt.adoption/test-utils` and moves every kit test onto it from its own copy of `loadChecks`, which reset Vitest's module registry to obtain a kit that had not yet swept a fixture repo. (#452)
- Deletes the "neither reports nor counts" examples and their `UNCLAIMED` fixtures from the remaining adoption kits' `kit.tool.test.ts`, since the detectors' unit tests already observe each of those declines. (#455)
- Adds `diffAdoptedExports` to `@williamthorsen/toolbelt.adoption/test-utils`, which returns a package's callable exports, the callable exports that `ADOPTED_EXPORTS` omits, and the listed names that the package's tiers don't export, and uses it in place of the hand-written comparison in each package's `adoptedExports.unit.test.ts`. (#458)
- Reduces every adoption kit's `pragma-suppression.tool.test.ts` to its qualified-pragma example, which asserts that the named check drops the site while every other check keeps its count, and deletes the examples that tested readyup's pragma matching rather than the kit. (#459)

## 0.8.0 — 2026-10-25

### 🎉 Features

- Adds the structured changelog `.meta/changelog.json` to each package's npm tarball, beside `CHANGELOG.md`. (#398)

### ♻️ Refactoring

- Replaces hand-rolled error descriptions, `instanceof Error` checks on caught values, record guards, directory ascents, and first-letter capitalization in package source with `describeError`, `isError`, `isRecord`, `isRecordOrArray`, `listDirectoryChain`, and `capitalize`, and declares each helper's package from another workspace as a `workspace:*` runtime dependency of the package that adopts it. (#400)

### 🧪 Tests

- Declines each `toolbelt.strings/no-joined-line-array` finding in the packages that `toolbelt.strings` depends on with an `rdy-ignore-next-line` pragma, which names the dependency path that would make a `dedent` import create a workspace cycle. (#401)

### ⚙️ Tooling

- Adds an `rdy-ignore-next-line` pragma that names the check and states the reason to each site reported by the toolbelt kits that cannot or should not adopt the named helper, such as an `instanceof Error` check on a caller-supplied argument or a record guard in a package that the helper's package depends on. (#400)

## 0.7.0 — 2026-10-24

### 🎉 Features

- Adds `captureWarnings` to `@williamthorsen/toolbelt.testing/candidate`, which records each process warning emitted within its `using` scope as the `Error` that Node would emit, without printing it, and restores `process.emitWarning` when the scope exits. (#392)

### 📦 Dependencies

- Upgrade dependencies to latest compatible versions (#391)

  Upgrades Node.js, pnpm, and the repository's dependencies to their latest compatible releases, which clears the three dev advisories that failed `nmr audit`. The upgrade to `@williamthorsen/eslint-config-typescript` 20.1.3 adds unicorn lint rules, and the code is adapted to them in the same change.

## 0.6.3 — 2026-10-09

### 🎉 Features

- Add a ReadyUp kit recommending toolbelt.cli over hand-rolled argument parsing (#367)

  Adds a ReadyUp adoption kit to `@williamthorsen/toolbelt.cli` that reports, through `rdy run --packages`, each call to `node:util`'s `parseArgs` and each function that compares arguments against flag names by hand. Includes `bin/` and `src/bin/` in the kit's sweep, which the other toolbelt kits exempt, because a command-line runner usually lives there.

### 📚 Documentation

- Updates each kit README to show `rdy run --sources` and a `sources: ['npm:…']` config example, and states that this spelling needs readyup 0.40.0 or later. (#371)

## 0.6.2 — 2026-10-02

### 🧪 Tests

- Corrects test titles and one test input that misstated what their tests check, among them an `asNonEmptyArray` title that called a mutable array immutable and a `setDifference` test named for arrays that passed `Set` instances. (#353)

### 📚 Documentation

- Audits the comments in every authored TypeScript, JavaScript, shell, and YAML source and every `tsconfig*.json` against the comment discipline, cutting comments that paraphrase the code or narrate history, rewriting doc descriptions in the third-person indicative, and adding descriptions to the functions, methods, and classes that had none. (#353)
- Revises READMEs, doc comments, and test names across the repository to follow the current `plain-speech` and writing-preference rules. (#354)
- Rewords the help text and messages printed by `tb-jira`, `tb-node`, and `tb-secret`, and the advice and skip reasons reported by the adoption kits, to follow the same writing conventions. (#354)

## 0.6.0 — 2026-09-15

### 🎉 Features

- Add a ReadyUp adoption kit reporting hand-rolled error captures (#308)

  - Adds a ReadyUp adoption kit to `@williamthorsen/toolbelt.testing` that recommends `captureError` in place of a thrown value captured by hand into a variable declared outside a try block.

- Add a ReadyUp adoption kit reporting hand-rolled guards (#311)

  - Adds a ReadyUp adoption kit to `@williamthorsen/toolbelt.guards` that reports every function whose entire body re-implements a guard published by the package.

- 🚨 **Breaking:** Move createTempTree from toolbelt.filesystem to toolbelt.testing (#313)

  - Moves `CreateTempTreeOptions` and the `TempTree` handle to `@williamthorsen/toolbelt.testing/candidate` along with `createTempTree`.

  Migration: Import `createTempTree`, `CreateTempTreeOptions`, and `TempTree` from `@williamthorsen/toolbelt.testing/candidate`, and declare `@williamthorsen/toolbelt.testing` in the manifest that declared `@williamthorsen/toolbelt.filesystem` for them.

- Add a ReadyUp adoption kit to toolbelt.filesystem (#316)

  - Adds a ReadyUp adoption kit to `@williamthorsen/toolbelt.filesystem` that recommends `writeAtomic` where a project writes a file to a temporary path and renames it into place, and `listDirectoryChain`, `findDirectoryChainMatch`, or `listDirectoryChainMatches` where a loop ascends to the filesystem root by `path.dirname`.
  - Promotes `writeAtomic` to the candidate tier.

  Migration: Change any import of `writeAtomic` from `@williamthorsen/toolbelt.filesystem/proposed` to `@williamthorsen/toolbelt.filesystem/candidate`.

- Read a directory walk's probed name through a binding or constant (#324)

  - Extends the ReadyUp adoption kit in `@williamthorsen/toolbelt.packaging` to recommend `findPackageRoot` or `resolveSelfVersion` for a hand-rolled `package.json` search that checks for the file through a variable declared once inside its loop and never reassigned there, or through a string constant declared once in the same file.
  - Stops the kit in `@williamthorsen/toolbelt.filesystem` from reporting such a search, which it previously treated as a generic directory walk.

- Report hand-rolled dedents in the strings adoption kit (#330)

  - Adds `no-joined-line-array`, which reports an array of string or template literals that spans several lines and is joined with a newline.
  - Adds `no-layout-breaking-template`, which reports an untagged template literal whose later lines drop below the indentation of the line on which it opens.

- Report hand-rolled stdio capture in the testing adoption kit (#331)

  - Extends the ReadyUp adoption kit in `@williamthorsen/toolbelt.testing` with a `no-hand-rolled-stdio-capture` check that recommends `captureStdio` in place of each `vi.spyOn(process.stdout, 'write')` or `vi.spyOn(process.stderr, 'write')`.

### 🐛 Bug fixes

- Stop reading each segment of a probe's path as a separately probed name (#320)

  - Fixes an issue in which `toolbelt.filesystem`'s ReadyUp adoption kit treated a loop over parent directories as a search for each directory's own `package.json` when the path checked at each level contained a `'package.json'` literal, as in `path.join(dir, 'node_modules', name, 'package.json')`, and so did not report the loop under `no-hand-rolled-directory-walk`.

- Decline a capture site asserted toBe a non-Error literal (#325)

  - Stops the ReadyUp kit shipped by `@williamthorsen/toolbelt.testing` from reporting a `try`/`catch` that stores the thrown value as a candidate for `captureError` when the test asserts that value `toBe` a literal, inline or through a `const`, since such a value is not an `Error` and `captureError` fails the test on a non-`Error`.

### ♻️ Refactoring

- Move directory-walk recognition from filesystem into packages/adoption (#318)

  - Adds `listDirectoryAscents` to `packages/adoption`, which reports each directory ascent once with the names probed by its innermost loop, and reduces `filesystem`'s `listChainWalkSites` to a partition of that output, so a `toolbelt.packaging` kit can partition the same ascents without its own copy of the recognition.
  - Renames the hand-off rule `isProjectRootSearch` to `isManifestSearch` and rewrites the text in `packages/adoption` and `filesystem` that credited `findProjectRoot` alone with a `package.json` walk.
  - Stops `filesystem`'s kit from reporting a loop that ascends one binding around an inner loop ascending another binding and probing for `package.json`, which is the only finding changed by the move.

### 🧪 Tests

- Move the rdy run report reader into the adoption test utilities (#323)

  - Replaces the `rdy run --json` report reader copied into each of the twelve `pragma-suppression.tool.test.ts` suites with `listKitCheckReports`, a helper added to `@williamthorsen/toolbelt.adoption/test-utils` that runs a package's compiled kit over a fixture repo and returns its check reports, so a change to the shape of readyup's report needs one edit rather than twelve.
  - Fixes the error thrown for a kit that does not load: Each copy discarded the load error recorded by `rdy` on the kit's entry and threw "the run reported no adoption checks", and the helper throws with `rdy`'s own message instead.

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

## 0.5.1 — 2026-09-06

### 📚 Documentation

- Repair reduced object relatives in passages recurring across files (#262)

  Repairs the reduced object relative in the prose passages that recur across more than one file, in package READMEs, source comments, test titles, and the ReadyUp kits' check messages.

- Repair reduced object relatives in the READMEs and AGENTS.md (#263)

  Repairs the reduced object relative in `AGENTS.md`, the root `README.md`, and the package READMEs.

- Repair the repository's prose and record every rejection's ground (#290)

  Applies one repo-wide `revise-prose` sweep across the repository's READMEs, `AGENTS.md`, source comments, doc descriptions, and test names.

## 0.5.0 — 2026-08-28

### 🎉 Features

- Report hand-rolled console reads in the adoption kit (#227)

  Adds four console checks to `@williamthorsen/toolbelt.vitest`'s ReadyUp kit, checking for hand-rolled code to capture, silence, or read console output. The kit warns where a capture silently drops arguments, and recommends `silenceConsole` and `listConsoleLines` in place of hand-rolled code.

## 0.4.0 — 2026-08-24

### 🎉 Features

- Add `pointArgvAt`, a scope-bound argv pointer (#219)

  Adds `pointArgvAt` to `@williamthorsen/toolbelt.testing/candidate`. The function is a `Disposable` that points `process.argv` at a set of CLI arguments for the enclosing scope and restores the previous value when the scope exits.

## 0.3.0 — 2026-08-16

### 🎉 Features

- Add `pointCwdAt`, a scope-bound cwd pointer (#178)

  Adds `pointCwdAt` to `@williamthorsen/toolbelt.testing/candidate`, a `Disposable` that points `process.cwd()` at a directory for the enclosing scope and restores the prior state when the scope exits.

  Restoration is by saved value rather than by spy, so scopes nest in any combination and neither `restoreMocks: true` nor a stray `vi.restoreAllMocks()` can point a suite back at the real working directory.

## 0.2.0 — 2026-08-13

### 🎉 Features

- Add toolbelt.testing for runner-agnostic test utilities (#136)

  Adds `@williamthorsen/toolbelt.testing` for test-only utilities that need no test-runner API. The new package is scaffolded for future use and currently exports nothing.

- Add captureStdio for capturing terminal output (#138)

  Adds `captureStdio`, a utility function for capturing terminal output, to `@williamthorsen/toolbelt.testing` at the candidate stage. The function buffers everything written to `process.stdout` and `process.stderr` for the enclosing scope and restores both streams when it exits.

- Add captureError for capturing and narrowing thrown errors (#141)

  Adds `captureError` to `@williamthorsen/toolbelt.testing`'s candidate tier. It runs a call expected to fail and returns the error it threw or rejected with, narrowed to the expected class.

### ⚙️ Tooling

- Populate manifest metadata and adopt a pnpm catalog (#140)

  Adopts a pnpm catalog to avoid specifying the version of a common dependency in multiple places. Separately, fixes violations of newly activated `package-json` lint rules. Missing values have been added to `package.json` fields across the repo, and package descriptions are improved.

<!-- Generated by release-kit. Do not edit this file. Use .meta/changelog-overrides.json to override entries. -->
