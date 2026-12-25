# Changelog

All notable changes to this project will be documented in this file.

## 5.3.1 — 2026-12-25

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.numbers` to 9.0.1

## 5.3.0 — 2026-12-15

### 🎉 Features

- Adds `countDaysSinceEpoch`, which returns the signed number of days from 1970-01-01 to a `YYYY-MM-DD` day, and `addDays`, which returns the `YYYY-MM-DD` day a given number of days after or before another, to the `/proposed` tier of `@williamthorsen/toolbelt.datetime`; both ignore time zones and throw a `RangeError` on an impossible date, such as `2025-02-30`, rather than roll it over. (#819)

## 5.2.0 — 2026-11-29

### 🎉 Features

- Adds `measureCalendarSpan`, which counts the whole years, months, and days between two `YYYY-MM-DD` days and counts a month as whole when its end falls on the last day of a shorter month: 2024-01-31 to 2024-02-29 is 1 month. (#803)
- Adds `formatCalendarSpan`, which renders a span from `measureCalendarSpan` as English text, such as `1 year, 2 months, 5 days`, and leaves out each zero component. (#803)

## 5.1.0 — 2026-11-23

### 🎉 Features

- Adds `formatRelativeTime` to `@williamthorsen/toolbelt.datetime/proposed`, a function that describes an ISO date relative to a caller-supplied `now`, such as "3 days ago" or "in 2 hours", in the largest unit that the elapsed time reaches and in an optional locale. (#787)

## 5.0.0 — 2026-11-19

### 🎉 Features

- 🚨 **Breaking:** Moves `Timestamp` and `TimeUnit` from `@williamthorsen/toolbelt.datetime/draft` to `@williamthorsen/toolbelt.datetime/candidate`, which also exports their option and input types `TimestampInput`, `TimestampOptions`, `TimeUnitConversionOptions`, and `TimeUnitLabelOptions`. (#773)
- 🚨 **Breaking:** Moves `startTimer` from `@williamthorsen/toolbelt.datetime/proposed` to `@williamthorsen/toolbelt.datetime/draft`. (#773)

## 4.1.9 — 2026-11-17

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.numbers` to 8.1.3

## 4.1.8 — 2026-11-16

### 📚 Documentation

- Tags the tier-module exports that the tier indexes of `arrays`, `cli`, `datetime`, and `numbers` do not re-export with `@internal`, and removes `@category`, `@stage`, and `@experimental` from those that declared them. (#684)

## 4.1.7 — 2026-11-16

### 📚 Documentation

- Adds `<!-- readme-type: library -->` to the published packages' READMEs that lacked a type marker and `<!-- readme-type: internal -->` to the `adoption` and `tools` READMEs. (#645)

## 4.1.6 — 2026-11-15

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.numbers` to 8.1.0

## 4.1.5 — 2026-11-13

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.numbers` to 8.0.2

## 4.1.4 — 2026-11-12

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.numbers` to 8.0.1

## 4.1.3 — 2026-11-12

### 🐛 Bug fixes

- Fixes the issue that `new Timestamp(0)` and `Timestamp.fromMillis(0).clone()` returned the current time instead of the epoch. (#479)
- Fixes the issue that `Timestamp` accepted an input that does not resolve to a valid date, such as an unparseable string, an invalid `Date`, or `NaN`, and stored `NaN` milliseconds that made `toISOString()` fail later; the constructor now throws a `RangeError` that names the input. (#479)
- Fixes the issue that `listDecadesContainingRange` looped without end on an `Infinity` or very large bound and `listDecadesContainingYears` returned a `{ start: NaN, end: NaN, label: 'NaNs' }` decade for a `NaN` year, by making both throw a `RangeError` for any year that is not a non-negative integer no larger than `Number.MAX_SAFE_INTEGER`. (#480)

### ♻️ Refactoring

- Moves the helper functions in `formatDuration.ts`, `scale.ts`, and `IntegerSeed.ts` to the end of each module in an alphabetized `// region | Helpers` block, and renames the abbreviated locals `num` and `strSeed` to full names. (#485)
- Changes `accumulateWeights`, `formatDuration`, and `isEqual` to import their dependencies from the modules that define them rather than through a neighbouring tier's `index.ts` barrel, which loads every module of that tier. (#502)

### 🧪 Tests

- Renames the `TimeUnit` tests for `convert()` and `toString()` and the `Timestamp` test for `toLocaleDateTimeString()` so that each name states the condition and the expected outcome rather than using "should" or "correctly". (#486)

## 4.1.2 — 2026-11-09

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.numbers` to 7.3.2

## 4.1.1 — 2026-11-07

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.numbers` to 7.3.1

## 4.1.0 — 2026-10-25

### 🎉 Features

- Adds the structured changelog `.meta/changelog.json` to each package's npm tarball, beside `CHANGELOG.md`. (#398)

## 4.0.12 — 2026-10-24

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.numbers` to 7.2.4

## 4.0.11 — 2026-10-09

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.numbers` to 7.2.3

## 4.0.10 — 2026-10-02

### 📚 Documentation

- Audits the comments in every authored TypeScript, JavaScript, shell, and YAML source and every `tsconfig*.json` against the comment discipline, cutting comments that paraphrase the code or narrate history, rewriting doc descriptions in the third-person indicative, and adding descriptions to the functions, methods, and classes that had none. (#353)
- Corrects doc descriptions that contradicted the code, among them the `Timestamp` format patterns, the ordering of `nullishCompare`, the return value of `pickWeightedItem`, and the dequeue methods of `Queue`. (#353)
- Adds `@category` tags to 50 exported tier functions and classes, and `@stage` tags to the 49 of them that lacked one, which puts those 49 under the check in `stage-tag-alignment`. (#353)
- Revises READMEs, doc comments, and test names across the repository to follow the current `plain-speech` and writing-preference rules. (#354)

## 4.0.9 — 2026-09-17

### Dependency updates

- Bumped `@williamthorsen/toolbelt.numbers` to 7.2.1

## 4.0.8 — 2026-09-15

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

## 4.0.7 — 2026-09-06

### 📚 Documentation

- Repair the repository's prose and record every rejection's ground (#290)

  Applies one repo-wide `revise-prose` sweep across the repository's READMEs, `AGENTS.md`, source comments, doc descriptions, and test names.

## 4.0.6 — 2026-08-30

### Dependency updates

- Bumped `@williamthorsen/toolbelt.numbers` to 7.0.3

## 4.0.5 — 2026-08-28

### ♻️ Refactoring

- Upgrade eslint-config-typescript to v12.0.1 and satisfy its new rules (#236)

  Upgrades `@williamthorsen/eslint-config-typescript` to v12 and fixes violations surfaced by the new rules banning unpublished barrels and floating disposables.

## 4.0.4 — 2026-08-24

### ♻️ Refactoring

- Clear the last lint warning and suppression (#223)

  Removes the last `eslint-disable` directive from `@williamthorsen/toolbelt.datetime` and clears its one remaining lint warning.

## 4.0.3 — 2026-08-24

### Dependency updates

- Bumped `@williamthorsen/toolbelt.numbers` to 7.0.1

## 4.0.2 — 2026-08-21

### 🐛 Bug fixes

- Adopt `round` in `TimeUnit.convert` and repair its same-unit path (#192)

  Fixes an issue where `TimeUnit.convert` ignored both `decimalPlaces` and `throwOnFractional` whenever the source and target units were the same, returning the amount untouched.

  Separately, replaces the method's hand-rolled decimal rounding with `round` from `@williamthorsen/toolbelt.numbers/candidate`, which gives `datetime` its first runtime dependency.

## 4.0.1 — 2026-08-13

### ⚙️ Tooling

- Remove redundant .gitignore files
- Populate manifest metadata and adopt a pnpm catalog (#140)

  Adopts a pnpm catalog to avoid specifying the version of a common dependency in multiple places. Separately, fixes violations of newly activated `package-json` lint rules. Missing values have been added to `package.json` fields across the repo, and package descriptions are improved.

## 4.0.0 — 2026-08-12

### 🎉 Features

- 🚨 **Breaking:** Rename get* functions by return kind and verb specificity (#119)

  Renames thirteen functions across various packages to align with a consistent naming pattern.

### ♻️ Refactoring

- Align stray modules with layout and TypeScript conventions (#118)

  Aligns all packages with code-layout and annotation conventions, ending a handful of long-standing exceptions. Documentation has been updated to make the conventions clear.

## 3.3.0 — 2026-08-08

### 🎉 Features

- Add elapsed-time measurement and multi-unit duration formatting (#95)

  Adds two functions for measuring and formatting durations to `@williamthorsen/toolbelt.datetime` at the "proposed" stage. `startTimer` measures how long a span of work takes, returning a reader that reports whole elapsed milliseconds and can be read repeatedly during the span; it measures independently of the system clock, so a clock adjustment partway through does not skew the result. `formatDuration` renders a millisecond count as a short labeled duration and picks the unit itself, so 240,000 becomes `4m`; an option raises the ceiling on how many components appear, so 250,300 becomes `4m 10s 300ms`.

  `TimeUnit`, in `@williamthorsen/toolbelt.datetime/draft`, now converts to a coarser unit exactly: an hour expressed in milliseconds converts to one hour, where it previously came back a fraction short and could truncate to zero. `TimeUnit` also now exposes its units as a list ordered from coarsest to finest.

### ♻️ Refactoring

- Fixes violations surfaced by newly active lint rules (#84)
- Fix slug punctuation and require safe integers (#86)

  - Fixes an issue where the use of certain letters as the slug separator in `slugify` would leave punctuation marks in the result.
  - Time-unit conversions, scaling range bounds, normal-distribution interval counts, and array indices in object paths now reject values too large to represent exactly instead of silently losing precision.
  - Seeded number generators now produce distinct sequences for seeds at or beyond 2^53, where adjacent seeds previously collapsed onto nearly identical output. A seed of that size saved before this release no longer reproduces the same output.

- Fix deferred violations of unicorn lint rules (#88)

  Fixes issues surfaced by `unicorn` lint rules that were temporarily downgraded to warnings and restores the rules to "error" severity. Separately, the `Queue` class in `dstructs` has been modified to hide its internal array.

### ⚙️ Tooling

- Migrate Vitest configs to the nmr projects model (#73)

  Packages no longer need to declare their own Vitest config. Test suites are now selected by a test file's name suffix rather than by choosing a config file: `*.app.test.ts` and `*.int.test.ts` route to the app and integration suites, and everything else runs as a unit test. Local development is now declared to require Node 24.16 or later.

- Adopt the mechanical-syntax deferred unicorn rules (#82)

  Promotes ten deferred lint rules from warnings to errors and fixes the issues surfaced by those rules. One published behavior changes as well: Converting a Map to a plain object no longer drops an entry keyed `__proto__`.

- Use identical compiler settings for all packages (#105)

  All packages now have identical compiler settings, using the settings from the `@williamthorsen/tsconfig` base config without modification.

## 3.2.8 — 2026-07-27

### ⚙️ Tooling

- Normalize Vitest, and lint configs

### 📚 Documentation

- Change license to ISC

## 3.2.7 — 2026-07-24

### ⚙️ Tooling

- Configure release-kit & repo labels

## 3.2.6 — 2026-07-20

### 🐛 Bug fixes

- Add repository field to package manifests for npm provenance (#65)

  Fixes an issue that prevented every package from publishing to npm. Each package now links to its source repository from its npm page.

### 📦 Dependencies

- Upgrade ESLint packages and migrate to TypeScript 6 (#67)

  Upgrades the toolchain to TypeScript 6 and ESLint 10.

## 3.2.5 — 2026-07-20

### ⚙️ Tooling

- Migrate to the nmr toolchain and resolve dependency vulnerabilities (#45)

  Every monorepo task (build, test, lint, and audit) now runs through the shared `nmr` toolchain instead of the repository's previous hand-rolled scripts, bringing it into line with other repositories.

## 3.2.4 — 2026-03-19

### 🎨 Formatting

- Format changelogs

## 3.2.1 — 2026-03-10

### 📦 Dependencies

- Adapt to dependency upgrades and bump Node engine to >=24 (#8)

  Upgrades all dependencies to their latest versions, bumps the Node.js engine requirement from >=18.17.0 to >=24.0.0 across all 13 workspace packages, and adapts source code to satisfy new lint rules introduced by the upgraded ESLint plugins. Also upgrades `@williamthorsen/eslint-config-typescript` from 5.12.1 to 5.12.2 to fix ESM import issues in the compiled output.

  Commit details:

  - root|deps: Upgrade all deps to latest version

  - root|refactor: Fix lint

  - root|deps: Upgrade all deps to latest minor version

  - root|deps: Allow unpatchable vulns in dev deps

  - root|refactor: Adapt to dependency upgrades and bump Node engine to >=24
  * Upgrade eslint-config-typescript to 5.12.2 (fixes ESM import issues, removes need for pnpm patch)
  * Bump engines.node from >=18.17.0 to >=24.0.0 across all packages
  * Update CI to Node 24.14.0 and pnpm 10.30.3
  * Replace .sort() with .toSorted() to satisfy unicorn/no-array-sort
  * Fix lint errors: remove useless default assignments, redundant type constituents, deprecated re-exports, and empty array args to Set constructor
  - datetime|tests: Fix locale mismatch in Timestamp test

  Pass the same 'en-US' locale to both the expected-value computation and
  the method under test. Previously the test used the system default locale
  for the expected value but explicit 'en-US' for the actual call, which
  diverged under Node 24's updated Intl formatting.

  - root|refactor: Replace toThrow with toThrowError across all tests

  The vitest/no-alias-methods rule in strict-lint requires the canonical
  toThrowError() name instead of the toThrow() alias.

  - root|refactor: Fix remaining strict-lint errors
  * Use import() in vi.mock for vitest/prefer-import-in-mock
  * Replace expect(typeof x).toBe() with expectTypeOf for vitest/prefer-expect-type-of
  * Use String.raw for regex escapes for unicorn/prefer-string-raw
  - root|tooling: Use ws runner to fix recursive build command

  The build script used `pnpm --recursive run build` but no workspace package defines a `build` script — they all use `ws build` through the workspace script runner. Aligns with all other recursive commands.

## 3.2.0 — 2026-03-08

### 📦 Dependencies

- Adapt to dependency upgrades and bump Node engine to >=24 (#8)

  Upgrades all dependencies to their latest versions, bumps the Node.js engine requirement from >=18.17.0 to >=24.0.0 across all 13 workspace packages, and adapts source code to satisfy new lint rules introduced by the upgraded ESLint plugins. Also upgrades `@williamthorsen/eslint-config-typescript` from 5.12.1 to 5.12.2 to fix ESM import issues in the compiled output.

  Commit details:

  - root|deps: Upgrade all deps to latest version

  - root|refactor: Fix lint

  - root|deps: Upgrade all deps to latest minor version

  - root|deps: Allow unpatchable vulns in dev deps

  - root|refactor: Adapt to dependency upgrades and bump Node engine to >=24
  * Upgrade eslint-config-typescript to 5.12.2 (fixes ESM import issues, removes need for pnpm patch)
  * Bump engines.node from >=18.17.0 to >=24.0.0 across all packages
  * Update CI to Node 24.14.0 and pnpm 10.30.3
  * Replace .sort() with .toSorted() to satisfy unicorn/no-array-sort
  * Fix lint errors: remove useless default assignments, redundant type constituents, deprecated re-exports, and empty array args to Set constructor
  - datetime|tests: Fix locale mismatch in Timestamp test

  Pass the same 'en-US' locale to both the expected-value computation and
  the method under test. Previously the test used the system default locale
  for the expected value but explicit 'en-US' for the actual call, which
  diverged under Node 24's updated Intl formatting.

  - root|refactor: Replace toThrow with toThrowError across all tests

  The vitest/no-alias-methods rule in strict-lint requires the canonical
  toThrowError() name instead of the toThrow() alias.

  - root|refactor: Fix remaining strict-lint errors
  * Use import() in vi.mock for vitest/prefer-import-in-mock
  * Replace expect(typeof x).toBe() with expectTypeOf for vitest/prefer-expect-type-of
  * Use String.raw for regex escapes for unicorn/prefer-string-raw
  - root|tooling: Use ws runner to fix recursive build command

  The build script used `pnpm --recursive run build` but no workspace package defines a `build` script — they all use `ws build` through the workspace script runner. Aligns with all other recursive commands.

<!-- Generated by release-kit. Do not edit this file. Use .meta/changelog-overrides.json to override entries. -->
