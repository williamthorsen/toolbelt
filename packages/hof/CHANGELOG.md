# Changelog

All notable changes to this project will be documented in this file.

## 4.2.2 — 2026-12-25

### 📦 Dependencies

- Upgrade dependencies to their latest compatible versions (#836)

  Upgrades the repository's dependencies to their latest compatible versions, among them the `@williamthorsen/eslint-config-typescript` and `@williamthorsen/strict-lint` majors, and edits the code to satisfy the two `unicorn` rules that those majors now report as errors. It also excludes `@agentclientprotocol/sdk` and `ai` from `nmr upgrade`, because their next releases either remove an API that `acp` uses or depend on a package that pnpm's trust policy refuses to install.

### 📚 Documentation

- Adds `<!-- readme-type: library -->` to the published packages' READMEs that lacked a type marker and `<!-- readme-type: internal -->` to the `adoption` and `tools` READMEs. (#645)

## 4.2.1 — 2026-11-12

### 🏗️ Internal features

- Types `pipe`, `applyPipe`, and `curry` as generic overloads over `unknown`-typed implementations, which removes the `@ts-nocheck`, file-wide lint disables, type assertions, and `any` from `pipe.ts` and `curry.ts` and lets the type checker check both files. (#466)
- Types a `pipe` or `applyPipe` call as async when one of its functions returns any thenable rather than only a `Promise`, which matches the runtime, which already awaited every thenable. (#466)
- Narrows `isPromise` to `PromiseLike<unknown>` without a caller-chosen type parameter and makes `isNotPromise` exclude every thenable, matching the `then`-method check that both guards perform. (#466)
- Types the default of `withDefaultItemValue` as `NoInfer<TItem>`, so a literal default such as `2` no longer fixes `TItem` and a wrapped function taking `number[]` accepts `undefined` items without a type error. (#466)
- Removes the `fn.length` check from `withDefaultInput`, which threw on a function whose first parameter has a default or is a rest parameter, although such a function takes the input. (#467)
- Makes `withDefaultInput` and `withDefaultItemValue` replace an input or item with the default only when it is `undefined`, and pass a `null` input or item to `fn` unchanged. (#467)
- Wraps the type of the default in `NoInfer` in `withDefaultInput`, so that TypeScript infers `TInput` from `fn` rather than from the default value, as `withDefaultItemValue` already did. (#467)

### 🧪 Tests

- Renames the test titles in the `evaluate`, `map`, `pipe`, `withDefaultInput`, and `withDefaultItemValue` strawman suites to state each test's condition and outcome, and corrects the `pipe` title "throws compilation errors" to "rejects invalid calls at compile time without throwing at run time", which matches its assertions. (#468)

### 📦 Dependencies

- Removes the `@williamthorsen/toolbelt.arrays` devDependency from `toolbelt.hof`, since `pipe` was the only module in the package that imported it. (#466)

## 4.2.0 — 2026-10-25

### 🎉 Features

- Adds the structured changelog `.meta/changelog.json` to each package's npm tarball, beside `CHANGELOG.md`. (#398)

## 4.1.4 — 2026-10-24

### 📦 Dependencies

- Upgrade dependencies to latest compatible versions (#391)

  Upgrades Node.js, pnpm, and the repository's dependencies to their latest compatible releases, which clears the three dev advisories that failed `nmr audit`. The upgrade to `@williamthorsen/eslint-config-typescript` 20.1.3 adds unicorn lint rules, and the code is adapted to them in the same change.

## 4.1.3 — 2026-10-02

### 📚 Documentation

- Audits the comments in every authored TypeScript, JavaScript, shell, and YAML source and every `tsconfig*.json` against the comment discipline, cutting comments that paraphrase the code or narrate history, rewriting doc descriptions in the third-person indicative, and adding descriptions to the functions, methods, and classes that had none. (#353)

## 4.1.2 — 2026-09-15

### ⚙️ Tooling

- Remove the stale repo-local cliff.toml and normalize changelog titles (#327)

  - Stops `release-kit prepare` from printing a "skipped due to grouping error(s)" warning for each releasable workspace by letting it resolve the git-cliff template bundled with release-kit, previously overridden by the root `cliff.toml`.
  - Excludes commits without a ticket prefix from future changelog entries.
  - Renames the section titles in every `packages/*/.meta/changelog.json`, except `Dependency updates`, to the headings of release-kit's work-type taxonomy, such as "🎉 Features" and "🏗️ Internal features", and regenerates each `CHANGELOG.md` so that release-kit orders existing and new sections by the same rule.
  - Causes the next `release-kit prepare` to plan patch releases of `dstructs`, `hof`, and `sets`, which had no other commits since their last release, because the changelog commit touches every workspace.

## 4.1.1 — 2026-09-06

### 📚 Documentation

- Repair the repository's prose and record every rejection's ground (#290)

  Applies one repo-wide `revise-prose` sweep across the repository's READMEs, `AGENTS.md`, source comments, doc descriptions, and test names.

## 4.1.0 — 2026-08-30

### 🎉 Features

- Publish identity and object-path functions and remove dead code (#242)

  Adds three functions to the published surface that were in an exportable maturity tier but not actually exported: `identity` from `toolbelt.hof` and `hasKeyAtPath` and `getValueAtPathOrThrow` from `toolbelt.objects`. Tests now fail if a module in an exported tier is not exported from it.

  Also fixes an issue where `@williamthorsen/toolbelt.arrays`, `@williamthorsen/toolbelt.hof`, or `@williamthorsen/toolbelt.objects` bundled dead code.

## 4.0.4 — 2026-08-28

### Dependency updates

- Bumped `@williamthorsen/toolbelt.arrays` to 6.0.2

## 4.0.3 — 2026-08-24

### Dependency updates

- Bumped `@williamthorsen/toolbelt.arrays` to 6.0.1

## 4.0.2 — 2026-08-21

### Dependency updates

- Bumped `@williamthorsen/toolbelt.arrays` to 6.0.0

## 4.0.1 — 2026-08-16

### Dependency updates

- Bumped `@williamthorsen/toolbelt.arrays` to 5.0.1

## 4.0.0 — 2026-08-15

### 🎉 Features

- 🚨 **Breaking:** Fix unsound narrowing in `getAtIndexOrThrow` and rename it to `getItemAtIndexOrThrow` (#152)

  Fixes an issue where `getAtIndexOrThrow` could falsely treat an `undefined` return value as satisfying a return type that excluded `undefined`. The function now throws a `RangeError` if the array holds no item at the index and a `TypeError` if the index is not a safe integer. `undefined` is a valid return value if the input array's type allows `undefined` elements. The function is renamed `getItemAtIndexOrThrow`.

  Separately, `findOrThrow` now decides a match by its predicate rather than by the value it found, so an element is not treated as not found merely because it is falsy. Its return type is now `T` rather than `NonNullable<T>`.

  Migration: Consumers of `@williamthorsen/toolbelt.arrays/candidate` import `getItemAtIndexOrThrow` in place of `getAtIndexOrThrow`.

## 3.0.19 — 2026-08-13

### ⚙️ Tooling

- Remove redundant .gitignore files
- Populate manifest metadata and adopt a pnpm catalog (#140)

  Adopts a pnpm catalog to avoid specifying the version of a common dependency in multiple places. Separately, fixes violations of newly activated `package-json` lint rules. Missing values have been added to `package.json` fields across the repo, and package descriptions are improved.

## 3.0.18 — 2026-08-12

### ♻️ Refactoring

- Align stray modules with layout and TypeScript conventions (#118)

  Aligns all packages with code-layout and annotation conventions, ending a handful of long-standing exceptions. Documentation has been updated to make the conventions clear.

## 3.0.17 — 2026-08-08

### ⚙️ Tooling

- Migrate Vitest configs to the nmr projects model (#73)

  Packages no longer need to declare their own Vitest config. Test suites are now selected by a test file's name suffix rather than by choosing a config file: `*.app.test.ts` and `*.int.test.ts` route to the app and integration suites, and everything else runs as a unit test. Local development is now declared to require Node 24.16 or later.

- Adopt the mechanical-syntax deferred unicorn rules (#82)

  Promotes ten deferred lint rules from warnings to errors and fixes the issues surfaced by those rules. One published behavior changes as well: Converting a Map to a plain object no longer drops an entry keyed `__proto__`.

- Use identical compiler settings for all packages (#105)

  All packages now have identical compiler settings, using the settings from the `@williamthorsen/tsconfig` base config without modification.

## 3.0.16 — 2026-07-27

### ⚙️ Tooling

- Normalize Vitest, and lint configs

### 📚 Documentation

- Change license to ISC

## 3.0.15 — 2026-07-24

### ⚙️ Tooling

- Configure release-kit & repo labels

## 3.0.14 — 2026-07-20

### 🐛 Bug fixes

- Add repository field to package manifests for npm provenance (#65)

  Fixes an issue that prevented every package from publishing to npm. Each package now links to its source repository from its npm page.

### 📦 Dependencies

- Upgrade ESLint packages and migrate to TypeScript 6 (#67)

  Upgrades the toolchain to TypeScript 6 and ESLint 10.

## 3.0.13 — 2026-07-20

### ⚙️ Tooling

- Migrate to the nmr toolchain and resolve dependency vulnerabilities (#45)

  Every monorepo task (build, test, lint, and audit) now runs through the shared `nmr` toolchain instead of the repository's previous hand-rolled scripts, bringing it into line with other repositories.

## 3.0.12 — 2026-03-19

### 🎨 Formatting

- Format changelogs

## 3.0.9 — 2026-03-10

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

## 3.0.8 — 2026-03-08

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
