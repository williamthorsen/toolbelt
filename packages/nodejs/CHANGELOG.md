# Changelog

All notable changes to this project will be documented in this file.

## 4.2.7 — 2026-12-25

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.errors` to 0.12.1
- Bumped `@williamthorsen/toolbelt.filesystem` to 0.12.2
- Bumped `@williamthorsen/toolbelt.packaging` to 0.10.2

## 4.2.6 — 2026-12-15

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.errors` to 0.12.0
- Bumped `@williamthorsen/toolbelt.filesystem` to 0.12.1
- Bumped `@williamthorsen/toolbelt.packaging` to 0.10.1

## 4.2.5 — 2026-11-19

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.errors` to 0.11.4
- Bumped `@williamthorsen/toolbelt.filesystem` to 0.12.0
- Bumped `@williamthorsen/toolbelt.packaging` to 0.10.0

## 4.2.4 — 2026-11-17

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.errors` to 0.11.3
- Bumped `@williamthorsen/toolbelt.filesystem` to 0.11.4
- Bumped `@williamthorsen/toolbelt.packaging` to 0.9.3

## 4.2.3 — 2026-11-16

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.errors` to 0.11.2
- Bumped `@williamthorsen/toolbelt.filesystem` to 0.11.3
- Bumped `@williamthorsen/toolbelt.packaging` to 0.9.2

## 4.2.2 — 2026-11-16

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.errors` to 0.11.1
- Bumped `@williamthorsen/toolbelt.filesystem` to 0.11.2
- Bumped `@williamthorsen/toolbelt.packaging` to 0.9.1

## 4.2.1 — 2026-11-15

### 🧪 Tests

- Adds a test that makes the shims directory a symlink to itself and asserts that `listStrandedAsdfShims` rethrows the resulting `ELOOP` error rather than treating it as a missing path. (#604)
- Rewrites the link-target tests of `resolveNpmPackageOfBin` as two `it.each` tables, one per outcome, and adds rows for a target that ends at `node_modules/` and for a scope without a package name, as `@scope` and as `@scope/`. (#604)

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.errors` to 0.11.0
- Bumped `@williamthorsen/toolbelt.filesystem` to 0.11.1
- Bumped `@williamthorsen/toolbelt.packaging` to 0.9.0

## 4.2.0 — 2026-11-13

### 🎉 Features

- Makes `findPackageManagerPin` from `@williamthorsen/toolbelt.nodejs/candidate` throw an error naming a `package.json` that is not a JSON object, rather than pass over that manifest and return an ancestor's pin as it did before, and changes its error for invalid JSON to `Package manifest is not readable as JSON: <path>`. (#590)

### 🐛 Bug fixes

- Fixes the issue that `findToolVersionsEntry` skipped a nearer `.tool-versions` file that could not be read, such as one that failed with `EACCES` or `EISDIR`, and returned a version from a farther file, and makes it throw the read error instead. (#586)

### 🧪 Tests

- Replaces the per-file `package.json` renderers in four `nodejs` and `packaging` test files with the `writeJson` method of `createTempTree`, and replaces the `moduleUrl` helper defined in three `packaging` test files with one shared `renderModuleUrl` helper in `packages/packaging/src/test-utils/`. (#588)

## 4.1.3 — 2026-11-12

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.errors` to 0.10.1
- Bumped `@williamthorsen/toolbelt.filesystem` to 0.10.3

## 4.1.2 — 2026-11-12

### 🐛 Bug fixes

- Fixes the issue that `listStrandedAsdfShims` in `@williamthorsen/toolbelt.nodejs` threw `ENOTDIR` when the shims directory's path lay below a regular file, and it now returns an empty array in that case, as it already did for a missing shims directory. (#545)

## 4.1.1 — 2026-11-09

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.errors` to 0.9.1
- Bumped `@williamthorsen/toolbelt.filesystem` to 0.10.1

## 4.1.0 — 2026-10-25

### 🎉 Features

- Adds the structured changelog `.meta/changelog.json` to each package's npm tarball, beside `CHANGELOG.md`. (#398)

### ♻️ Refactoring

- Replaces hand-rolled error descriptions, `instanceof Error` checks on caught values, record guards, directory ascents, and first-letter capitalization in package source with `describeError`, `isError`, `isRecord`, `isRecordOrArray`, `listDirectoryChain`, and `capitalize`, and declares each helper's package from another workspace as a `workspace:*` runtime dependency of the package that adopts it. (#400)

### 🧪 Tests

- Rewrites the array-join fixtures and the untagged multi-line template fixtures in the readiness and parser tests as `dedent` templates that render the same text, and declares `@williamthorsen/toolbelt.strings` as a devDependency of each package that now imports `dedent` in its tests. (#401)

## 4.0.0 — 2026-10-11

### 🪦 Removed

- 🚨 **Breaking:** Removes the `tb-node` command and its `asdf-shims`, `pnpm`, and `prune-modules` subcommands from `@williamthorsen/toolbelt.nodejs`, which no longer installs `@williamthorsen/toolbelt.cli` or `@williamthorsen/toolbelt.numbers` as dependencies. (#386)

## 3.4.2 — 2026-10-11

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.cli` to 0.5.0

## 3.4.1 — 2026-10-09

### 📦 Dependencies

- Bumped `@williamthorsen/toolbelt.cli` to 0.4.0
- Bumped `@williamthorsen/toolbelt.numbers` to 7.2.3

## 3.4.0 — 2026-10-07

### 🎉 Features

- Adds the `tb-node prune-modules` subcommand, which reports the `node_modules` directories under `~/repos` (or `--root`) that the protect-list at `~/.config/tb-node/protected-node-modules.txt` does not match and whose project's git index, or outside a work tree its directory, has not changed within 30 days (`--active-days`), and deletes them under `--apply`. (#369)

## 3.3.0 — 2026-10-06

### 🎉 Features

- Moves the argument parsing, dispatch, and help of `tb-git`, `tb-jira`, `tb-node`, and `tb-secret` to `@williamthorsen/toolbelt.cli`, which generates each command's help from its schema and reports a usage error as `Error: <message>`, followed by a `Did you mean` line for a mistyped command and a pointer to that command's `--help`. (#365)
- Adds `-V` to `tb-git`, `tb-jira`, `tb-node`, and `tb-secret` as a short form of `--version`. (#365)

## 3.2.0 — 2026-10-02

### 🎉 Features

- Add a tb-node pnpm check against the packageManager pin (#348)

  - Adds a `tb-node pnpm` subcommand to `@williamthorsen/toolbelt.nodejs`, which runs `pnpm --version` in the directory of the nearest `package.json` declaring `packageManager` and reports the source of `pnpm` and whether the version that ran matches the pin.
  - Adds `findPackageManagerPin`, `parsePackageManagerSpec`, and `findToolVersionsEntry` to `@williamthorsen/toolbelt.nodejs/candidate`, which respectively find the nearest `packageManager` pin above a directory, split its value into name, version, and hash, and find the `.tool-versions` line selecting an asdf plugin in asdf's order.

### 📚 Documentation

- Audits the comments in every authored TypeScript, JavaScript, shell, and YAML source and every `tsconfig*.json` against the comment discipline, cutting comments that paraphrase the code or narrate history, rewriting doc descriptions in the third-person indicative, and adding descriptions to the functions, methods, and classes that had none. (#353)
- Revises READMEs, doc comments, and test names across the repository to follow the current `plain-speech` and writing-preference rules. (#354)
- Rewords the help text and messages printed by `tb-jira`, `tb-node`, and `tb-secret`, and the advice and skip reasons reported by the adoption kits, to follow the same writing conventions. (#354)

## 3.1.0 — 2026-09-17

### 🎉 Features

- Add the tb-node CLI that reports stranded asdf node shims (#347)

  - Adds to `@williamthorsen/toolbelt.nodejs` the `tb-node` CLI, whose `asdf-shims` subcommand reports every command stranded by an asdf nodejs version switch: one installed with `npm install --global` under an earlier version, whose shim stays on PATH and fails when it is invoked.
  - Exports the functions behind the report from `@williamthorsen/toolbelt.nodejs/candidate`, among them `listStrandedAsdfShims`, `findExecutableOnPath`, and `resolveNpmPackageOfBin`.

### 🏗️ Internal features

- Un-retire toolbelt.nodejs and scaffold the package (#345)

  - Scaffolds `packages/nodejs` from `packages/_template` as the home that #287 needs for `tb-node`, with four tier indexes that export nothing until then.
  - Sets the manifest version to `3.0.7` and restores `CHANGELOG.md` and `.meta/changelog.json` from the `toolbelt.nodejs-v3.0.7` tag, so the package's next release bumps from the baseline that release-kit resolves by tag prefix instead of tagging below its own history.
  - Moves the package out of `retiredPackages`, where #70 put it, into a `workspaces` entry in `.config/release-kit.config.ts` that declares `nodejs-v` as its one legacy prefix, because a live workspace and a retired package cannot own the same prefix.
  - Registers the package with a `scope:nodejs` entry in `.config/release-kit.config.ts` and `.github/labels.yaml`, the domain list in `AGENTS.md`, and a `packages/nodejs` importer in `pnpm-lock.yaml`.

## 3.0.7 — 2026-07-27

### Tooling

- Normalize Vitest, and lint configs

### Documentation

- Change license to ISC

## 3.0.6 — 2026-07-24

### Tooling

- Configure release-kit & repo labels

## 3.0.5 — 2026-07-20

### 🐛 Bug fixes

- Add repository field to package manifests for npm provenance (#65)

  Fixes an issue that prevented every package from publishing to npm. Each package now links to its source repository from its npm page.

### 📦 Dependencies

- Upgrade ESLint packages and migrate to TypeScript 6 (#67)

  Upgrades the toolchain to TypeScript 6 and ESLint 10.

## 3.0.4 — 2026-07-20

### ⚙️ Tooling

- Migrate to the nmr toolchain and resolve dependency vulnerabilities (#45)

  Every monorepo task (build, test, lint, and audit) now runs through the shared `nmr` toolchain instead of the repository's previous hand-rolled scripts, bringing it into line with other repositories.

## 3.0.3 — 2026-03-19

### Formatting

- Format changelogs

## 3.0.2 — 2026-03-19

### Refactoring

- Rename functions

### Tooling

- Rename node workspace to nodejs
- Enable incremental type generation

### Dependencies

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

## 3.0.1 — 2026-03-17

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

## 3.0.0 — 2026-03-08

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
