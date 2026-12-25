# Changelog

All notable changes to this project will be documented in this file.

## 0.14.1 — 2026-12-25

### 📦 Dependencies

- Upgrade dependencies to their latest compatible versions (#836)

  Upgrades the repository's dependencies to their latest compatible versions, among them the `@williamthorsen/eslint-config-typescript` and `@williamthorsen/strict-lint` majors, and edits the code to satisfy the two `unicorn` rules that those majors now report as errors. It also excludes `@agentclientprotocol/sdk` and `ai` from `nmr upgrade`, because their next releases either remove an API that `acp` uses or depend on a package that pnpm's trust policy refuses to install.

## 0.14.0 — 2026-11-19

### 🎉 Features

- 🚨 **Breaking:** Promote testing's captureError, captureStdio, and pointCwdAt to the release tier (#760)

  Promotes `captureError`, `captureStdio`, and `pointCwdAt` in `@williamthorsen/toolbelt.testing` to the release tier, so that they import from the package root and no longer from `/candidate`. The package's ReadyUp kit now names the root in the fix advice that it gives for hand-rolled error and stdio capture.

- 🚨 **Breaking:** Promotes `silenceConsole`, `disposeOnTestFinished`, `makeFixture`, and `throwOnProcessExit`, with `ProcessExitError`, `ConsoleMethod`, and `MockedProcessExit`, to the release tier of `@williamthorsen/toolbelt.vitest`, which exports them from the package root and no longer from `/candidate`. (#761)
- Updates the fix texts of the `@williamthorsen/toolbelt.vitest` adoption kit to point to the package root for the promoted functions, and to `/candidate` only for `listConsoleLines`. (#761)

### ♻️ Refactoring

- Moves the `blankNonCode` call from every adoption detector into `defineAdoptionKit`, whose detectors now take the `(code, source)` signature declared by the new `AdoptionDetector` type, and removes the five combiner modules (`listArrayIdioms`, `listFilesystemIdioms`, `listMathIdioms`, `listObjectIdioms`, `listStringIdioms`), so that a detector no longer has to blank its own source. (#766)

### 🧪 Tests

- Narrows the `pragma-suppression.tool.test.ts` of seven adoption kits to the counts of the check that the pragma names and one other check, and drops the fixture files that only the other checks matched, so that a new check or a change to another check's `detail` no longer fails it. (#734)
- Changes the `disposeOnTestFinished` test to check that the error thrown outside a test mentions `onTestFinished`, instead of matching Vitest's full message, and removes the quoted message from the function's JSDoc. (#736)

## 0.13.8 — 2026-11-17

### 🐛 Bug fixes

- Fixes the issue that `throwOnProcessExit` threw a `ProcessExitError` for an exit code that Node rejects, such as `'abc'` or `1.5`, instead of the `TypeError` or `RangeError` that Node throws for that code. (#711)

### ♻️ Refactoring

- Reduce listCaptureSites to its detector (#705)

  Moves the generic scanning primitives `findEnclosingBlockEnd` and `findLiteralEnd` out of `testing`'s ReadyUp detector and into `packages/adoption`, and replaces the hand-rolled `$` escapes in the `testing` and `errors` detectors with the built-in `RegExp.escape`. The committed kit bundles and manifests are recompiled to match.

- Replaces the `detect` option of `defineAdoptionKit` with a `detectors` array, whose sites the assembler merges in line order, and deletes the `listSites` combiners from `testing` and `vitest`. (#707)

### 🧪 Tests

- Restores the spies in the `captureStdio`, `pointCwdAt`, and `outputGuard` tests through `using` declarations instead of `mockRestore()` calls, `onTestFinished`, and a hand-built `Disposable`, so that a failing assertion in the `captureStdio` tests no longer leaves `console.info` spied for the rest of the file. (#708)

### 📚 Documentation

- Replaces the per-export sections of `packages/testing/README.md` and `packages/vitest/README.md` with an export list and usage sections grouped by concern, and moves the edge cases that those sections stated into the exports' doc comments. (#713)

## 0.13.7 — 2026-11-16

### ♻️ Refactoring

- Move findEnclosingBody into packages/adoption (#686)

  Moves `findEnclosingBody`, which returns the innermost function body that contains an offset, from the `cli` kit's `listParserSites` into `packages/adoption` as a shared scanning primitive, and recompiles the kit bundles whose input lists the move changed.

## 0.13.6 — 2026-11-16

### ♻️ Refactoring

- Move the cli kit's import-binding reader into adoption (#666)

  Moves the import-binding reader out of the cli kit's parser detector and into `packages/adoption` as `readImportBindings`, which takes the export name and the module specifiers to read. With this move, `cli`'s `readiness/` contains only its detector and its export list. The change also recompiles the committed kits of the thirteen packages that bundle `packages/adoption`.

## 0.13.5 — 2026-11-12

### ♻️ Refactoring

- Move the top-level comma splitter into adoption (#551)

  Adds `listTopLevelSpans` to `packages/adoption`, which splits a range of text at its top-level commas and returns each item as a `TextSpan` of offsets into the text, and builds `listTopLevelArguments` and the `strings` kit's `listElementSpans` on it in place of the bracket-depth loop that each kept.

### 🧪 Tests

- Adds `selectCheck` to `@williamthorsen/toolbelt.adoption/test-utils` and uses it in the kit tool tests in place of selection by position or by a file-local helper, which keeps a reordered or added check from moving an assertion onto a different check and makes a renamed id fail the test. (#564)
- Changes the skip test in eight kit tool test files to assert that every check in the kit skips, rather than only the first one. (#564)

## 0.13.4 — 2026-11-12

### 🐛 Bug fixes

- Claim a trailing-comma setTimeout as a hand-rolled sleep (#487)

  Fixes the issue that the `@williamthorsen/toolbelt.async` ReadyUp kit did not report a hand-rolled sleep whose `setTimeout` call ends in a trailing comma, such as `setTimeout(resolve, 50,)`, as a candidate for `delay`. Replaces the two private copies of the argument splitter, which disagreed on the trailing comma, with one splitter in `packages/adoption` that the async and numbers kits both import.

### ♻️ Refactoring

- Replaces the separate function-literal parsers in the `arrays`, `async`, and `vitest` readiness kits with one shared `readFunctionLiteral` in `adoption`. (#470)

### 🧪 Tests

- Adds `createKitFixture`, which creates a tracked repo, points `process.cwd()` at it, and lists a kit's checks imported afresh, and `runEveryCheck`, which returns every check's report in order, to `@williamthorsen/toolbelt.adoption/test-utils`, and rewrites the kit tests in `src/readiness/__tests__/kit.tool.test.ts` to replace the repeated `createTrackedRepo`, `pointCwdAt`, and `listFreshKitChecks` calls with them. (#469)

### 📦 Dependencies

- Upgrades the catalog's `readyup` from 0.45.1 to 0.46.0 and recompiles each package's `.readyup/kits/default.js` and `.readyup/manifest.json`, because the bundled check utilities changed: `readFile` no longer throws `EISDIR` for a directory path. (#537)

## 0.13.3 — 2026-11-09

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
- Extends the `ADOPTED_EXPORTS` drift tests in `errors`, `guards`, and `vitest` from `/candidate` and the release tier to all four published tiers, so that a callable export added to `/proposed` or `/draft` without a matching list entry fails the test. (#458)
- Reduces every adoption kit's `pragma-suppression.tool.test.ts` to its qualified-pragma example, which asserts that the named check drops the site while every other check keeps its count, and deletes the examples that tested readyup's pragma matching rather than the kit. (#459)

### 📚 Documentation

- Changes the `makeFixture` examples in `toolbelt.vitest`'s README and doc comment to extend `it as baseIt` rather than `test`, and revises the "Naming the extended test function" section, which no longer prescribes `test` for tests at file level. (#457)

## 0.13.2 — 2026-11-07

### ♻️ Refactoring

- Moves the `Constructor` type alias in `seeded-rng.ts` into `SeededRng.clone` and the `ConsoleMethodSpy` alias in `listConsoleLines.unit.test.ts` into the test that uses it, as `unicorn/prefer-smaller-scope` requires. (#410)

## 0.13.1 — 2026-10-31

### 📦 Dependencies

- Upgrade eslint and @vitest/eslint-plugin (#408)

  Upgrades `eslint` from 10.13.0 to 10.14.0 and `@vitest/eslint-plugin` from 1.6.27 to 1.6.28, and removes the stale `peerDependencyRules` exemption for `eslint-plugin-import` from `pnpm-workspace.yaml`.

## 0.13.0 — 2026-10-25

### 🎉 Features

- Adds the structured changelog `.meta/changelog.json` to each package's npm tarball, beside `CHANGELOG.md`. (#398)

### ♻️ Refactoring

- Replaces hand-rolled error descriptions, `instanceof Error` checks on caught values, record guards, directory ascents, and first-letter capitalization in package source with `describeError`, `isError`, `isRecord`, `isRecordOrArray`, `listDirectoryChain`, and `capitalize`, and declares each helper's package from another workspace as a `workspace:*` runtime dependency of the package that adopts it. (#400)

### 🧪 Tests

- Rewrites the array-join fixtures and the untagged multi-line template fixtures in the readiness and parser tests as `dedent` templates that render the same text, and declares `@williamthorsen/toolbelt.strings` as a devDependency of each package that now imports `dedent` in its tests. (#401)

### ⚙️ Tooling

- Adds an `rdy-ignore-next-line` pragma that names the check and states the reason to each site reported by the toolbelt kits that cannot or should not adopt the named helper, such as an `instanceof Error` check on a caller-supplied argument or a record guard in a package that the helper's package depends on. (#400)

## 0.12.0 — 2026-10-24

### 🎉 Features

- Widens the `vitest` peer dependency of `@williamthorsen/toolbelt.vitest` from `^4.0.0` to `^4.0.0 || ^5.0.0`, so that a project on Vitest 5 uses the package within its declared support. (#395)

## 0.11.0 — 2026-10-24

### 🎉 Features

- Adds `failOnUncapturedOutput` to `@williamthorsen/toolbelt.vitest/candidate`, which, when called from a Vitest setup file, keeps uncaptured writes to `process.stdout` and `process.stderr` and uncaptured process warnings off the terminal and fails the test that produced them, naming each stream or warning and the start of its text. (#392)

### 📦 Dependencies

- Upgrade dependencies to latest compatible versions (#391)

  Upgrades Node.js, pnpm, and the repository's dependencies to their latest compatible releases, which clears the three dev advisories that failed `nmr audit`. The upgrade to `@williamthorsen/eslint-config-typescript` 20.1.3 adds unicorn lint rules, and the code is adapted to them in the same change.

## 0.10.3 — 2026-10-09

### 🎉 Features

- Add a ReadyUp kit recommending toolbelt.cli over hand-rolled argument parsing (#367)

  Adds a ReadyUp adoption kit to `@williamthorsen/toolbelt.cli` that reports, through `rdy run --packages`, each call to `node:util`'s `parseArgs` and each function that compares arguments against flag names by hand. Includes `bin/` and `src/bin/` in the kit's sweep, which the other toolbelt kits exempt, because a command-line runner usually lives there.

### 📚 Documentation

- Updates each kit README to show `rdy run --sources` and a `sources: ['npm:…']` config example, and states that this spelling needs readyup 0.40.0 or later. (#371)

## 0.10.2 — 2026-10-02

### 📚 Documentation

- Audits the comments in every authored TypeScript, JavaScript, shell, and YAML source and every `tsconfig*.json` against the comment discipline, cutting comments that paraphrase the code or narrate history, rewriting doc descriptions in the third-person indicative, and adding descriptions to the functions, methods, and classes that had none. (#353)
- Revises READMEs, doc comments, and test names across the repository to follow the current `plain-speech` and writing-preference rules. (#354)
- Rewords the help text and messages printed by `tb-jira`, `tb-node`, and `tb-secret`, and the advice and skip reasons reported by the adoption kits, to follow the same writing conventions. (#354)

## 0.10.0 — 2026-09-15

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

### 🐛 Bug fixes

- Stop reading each segment of a probe's path as a separately probed name (#320)

  - Fixes an issue in which `toolbelt.filesystem`'s ReadyUp adoption kit treated a loop over parent directories as a search for each directory's own `package.json` when the path checked at each level contained a `'package.json'` literal, as in `path.join(dir, 'node_modules', name, 'package.json')`, and so did not report the loop under `no-hand-rolled-directory-walk`.

### ♻️ Refactoring

- Move directory-walk recognition from filesystem into packages/adoption (#318)

  - Adds `listDirectoryAscents` to `packages/adoption`, which reports each directory ascent once with the names probed by its innermost loop, and reduces `filesystem`'s `listChainWalkSites` to a partition of that output, so a `toolbelt.packaging` kit can partition the same ascents without its own copy of the recognition.
  - Renames the hand-off rule `isProjectRootSearch` to `isManifestSearch` and rewrites the text in `packages/adoption` and `filesystem` that credited `findProjectRoot` alone with a `package.json` walk.
  - Stops `filesystem`'s kit from reporting a loop that ascends one binding around an inner loop ascending another binding and probing for `package.json`, which is the only finding changed by the move.

### 🧪 Tests

- Add end-to-end tests for the errors and vitest adoption kits (#310)

  - Adds a `pragma-suppression.tool.test.ts` to each adoption kit, running the compiled kit bundle through `rdy run --json`, the only path that reaches the shipped bundle and the runner's `rdy-ignore` handling.
  - Exports `pointCwdAt` from `@williamthorsen/toolbelt.adoption/test-utils`, so that the `errors` kit test can point `process.cwd()` at a fixture repo without a devDep on `@williamthorsen/toolbelt.testing`, which would close a dependency cycle.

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

## 0.9.0 — 2026-09-06

### 🎉 Features

- Add a ReadyUp adoption kit (#253)

  Adds a ReadyUp adoption kit to `@williamthorsen/toolbelt.objects`. The kit recommends `Object.hasOwn` or the package's own `hasOwnProperty` in place of a call reached through `Object.prototype`, and `isRecord` or `isRecordOrArray` in place of a guard written as `typeof value === 'object' && value !== null`. Its third check warns that a comparison of two `JSON.stringify` calls is key-order dependent and should be replaced by `isEqual`.

- Add a ReadyUp adoption kit reporting hand-rolled sleeps (#303)

  - Adds a ReadyUp adoption kit to `@williamthorsen/toolbelt.async` that recommends the use of `delay` to replace a hand-rolled sleep.

### 📚 Documentation

- Repair reduced object relatives in passages recurring across files (#262)

  Repairs the reduced object relative in the prose passages that recur across more than one file, in package READMEs, source comments, test titles, and the ReadyUp kits' check messages.

- Repair reduced object relatives in the READMEs and AGENTS.md (#263)

  Repairs the reduced object relative in `AGENTS.md`, the root `README.md`, and the package READMEs.

- Repair reduced object relatives in packages/adoption (#264)

  Repairs the reduced object relative in `packages/adoption`, in source comments, doc descriptions, and test titles.

- Repair reduced object relatives in the readiness modules and kits (#265)

  Repairs the reduced object relative in the six kit-bearing packages' readiness modules and ReadyUp kit sources, across comments, doc descriptions, test titles, and the kits' check messages.

- Repair the repository's prose and record every rejection's ground (#290)

  Applies one repo-wide `revise-prose` sweep across the repository's READMEs, `AGENTS.md`, source comments, doc descriptions, and test names.

## 0.8.0 — 2026-08-30

### 🎉 Features

- Report hand-rolled test-scoped disposal in the adoption kit (#244)

  Adds `no-hand-rolled-test-disposal` to the ReadyUp kit that ships with `@williamthorsen/toolbelt.vitest`. The check flags an `onTestFinished` callback that disposes a value and recommends `disposeOnTestFinished` in its place, at `recommend` severity alongside the kit's existing `process.exit` and console checks.

  Only a callback that visibly calls `[Symbol.dispose]()` is flagged.

### 🐛 Bug fixes

- Reject a check declaring a kind its detector never produces (#246)

  Fixes an issue where an adoption check could declare a kind its kit's detector never produces. `Kind` was inferred from `checks` and `detect` together, so a typo in a check's `kinds` widened `Kind` rather than failing.

## 0.7.0 — 2026-08-28

### 🎉 Features

- Report hand-rolled console reads in the adoption kit (#227)

  Adds four console checks to `@williamthorsen/toolbelt.vitest`'s ReadyUp kit, checking for hand-rolled code to capture, silence, or read console output. The kit warns where a capture silently drops arguments, and recommends `silenceConsole` and `listConsoleLines` in place of hand-rolled code.

## 0.6.0 — 2026-08-24

### 🎉 Features

- Add listConsoleLines to toolbelt.vitest (#226)

  Adds `listConsoleLines` to `@williamthorsen/toolbelt.vitest/candidate`, which returns the lines a spied console method received, one string per call. It reads the spy rather than installing one of its own, so it composes with `silenceConsole` instead of competing for the same slot.

## 0.5.1 — 2026-08-24

### 🐛 Bug fixes

- Stop the adoption kits from blanking code after `++`, `!`, and keyword-named members (#208)

  Fixes an issue where the `errors`, `numbers`, and `vitest` adoption kits stopped reading a line's code after a postfix `++`, a non-null `!`, or a property spelled like a keyword. The source blanker each kit runs before its anchor scan read the `/` that followed as the opening of a regular expression and blanked to the line's next `/`, so a replaceable idiom written after one of the three went unreported.

  `@williamthorsen/toolbelt.adoption` now takes `blankNonCode` and `getLineAtOffset` from `readyup/check-utils` in place of the copies it held, which had fallen behind readyup's on those three cases.

### 🏗️ Internal features

- Migrate the adoption kits onto FindingOutcome and add check ids (#217)

  Upgrades `readyup` to 0.32.0 and migrates `defineAdoptionKit` onto the `FindingOutcome` that `buildFindingReport` returns as of 0.31.0.

  Gives every adoption check an `id`, which a consumer's `rdy-ignore` pragma names to suppress that one check; a pragma naming none still silences every check on the line. The kits of `@williamthorsen/toolbelt.errors`, `@williamthorsen/toolbelt.numbers`, and `@williamthorsen/toolbelt.vitest` each declare ids, and `defineAdoptionKit` refuses a kit that gives one id to two checks.

- Hold this repo to its own adoption kits and exempt each package's implementation (#218)

  Removes the exemption that kept this repository out of its own adoption kits. `rdy run --packages` now covers this repo like any other project.

  Each package's own implementation stays exempt, but that exemption now covers the function alone rather than the whole repository.

### 📚 Documentation

- Document the `aroundEach`/`aroundAll` pairing in `makeFixture`'s guidance (#209)

  Adds a section to `@williamthorsen/toolbelt.vitest`'s `README.md`, documenting the Vitest hooks that pair with `makeFixture` for a resource installed around a test.

## 0.5.0 — 2026-08-21

### 🎉 Features

- Add a ReadyUp adoption kit to `numbers` (#188)

  Adds a ReadyUp adoption kit to `@williamthorsen/toolbelt.numbers`. When run against a project, the kit identifies hand-rolled code that can be replaced by the package's `clamp`, `round`, or `pickInteger` functions.

### 🐛 Bug fixes

- Blank comments and literals before a detector reads a source (#191)

  Fixes the issue that the `errors`, `numbers`, and `vitest` adoption kits' detectors did not distinguish code from comments and literals, and so flagged a pattern written in a comment or a string as a candidate replacement site. Each detector now blanks every comment, string, template literal, and regular expression before its anchor scan, leaving interpolated expressions intact.

### 🏗️ Internal features

- Add `packages/adoption` and migrate the `errors` and `vitest` kits onto it (#183)

  Adds `packages/adoption`, a private workspace package holding the source-scanning primitives, path predicates, and kit assembler that the toolbelt packages' ReadyUp adoption kits share, and migrates the `errors` and `vitest` kits onto it. Each kit is now a detector and a declaration; the sweep, the adoption count, and the finding report come from `readyup/check-utils` through `defineAdoptionKit`, the one module that binds to it.

  Adds `__tests__/kit-bundle-freshness.tool.test.ts`, which fails CI when a committed kit bundle falls behind a source it inlines.

## 0.4.0 — 2026-08-16

### 🎉 Features

- Add `disposeOnTestFinished` for a `Disposable` built inside a test (#180)

  Adds `disposeOnTestFinished` to `@williamthorsen/toolbelt.vitest/candidate`. The new function registers a `Disposable`'s disposal with the running test and returns the resource. A builder taking per-call arguments can wrap its construction in place and hand back a value derived from the resource, leaving the call site with no lifetime code. `makeFixture` remains the function to use for a resource that outlives one test.

## 0.3.0 — 2026-08-15

### 🎉 Features

- Add makeFixture for Disposable-valued Vitest fixtures (#149)

  Adds `makeFixture` to `@williamthorsen/toolbelt.vitest` at the candidate tier. It adapts a `Disposable` factory into a Vitest `test.extend` fixture that disposes the value when its scope ends, avoiding the need for a mutable top-level binding, a guard, and a hand-written `onCleanup` call. `createTempTree`, `captureStdio`, and `silenceConsole` each compose with it.

- Add throwOnProcessExit and a ReadyUp kit reporting hand-rolled exit mocks (#150)

  Adds `throwOnProcessExit` to `@williamthorsen/toolbelt.vitest`'s candidate tier: a `Disposable` that replaces `process.exit` for a scope with an implementation throwing a `ProcessExitError` carrying the exit code, and that exposes the spy for asserting a path did not exit. It always throws, because a mock that returns lets a test assert against a path the process never reaches, with nothing reporting it.

  Separately, the package ships a ReadyUp kit that reports every use of `vi.spyOn(process, 'exit')` in a consuming project's test files, recommending substitution and identifying defects in `process.exit` mocks.

## 0.2.0 — 2026-08-13

### 🎉 Features

- Scaffold toolbelt.vitest for Vitest testing utilities (#125)

  Adds `@williamthorsen/toolbelt.vitest`, a package for testing utilities that depend on Vitest. It carries no exports yet.

  Vitest is declared as a `peerDependency` at `^4.0.0`. It is the repo's only peer dependency.

- Add silenceConsole to toolbelt.vitest (#126)

  Adds `silenceConsole`, the first export of `@williamthorsen/toolbelt.vitest`, reachable at the `/candidate` subpath. It silences the named console methods for the enclosing scope and hands back the Vitest spy behind each one, restoring them all when the scope exits; called with no argument it silences all five (`debug`, `error`, `info`, `log`, and `warn`).

### ⚙️ Tooling

- Remove redundant .gitignore files
- Populate manifest metadata and adopt a pnpm catalog (#140)

  Adopts a pnpm catalog to avoid specifying the version of a common dependency in multiple places. Separately, fixes violations of newly activated `package-json` lint rules. Missing values have been added to `package.json` fields across the repo, and package descriptions are improved.

<!-- Generated by release-kit. Do not edit this file. Use .meta/changelog-overrides.json to override entries. -->
