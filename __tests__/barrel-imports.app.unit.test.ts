import path from 'node:path';

import { findMonorepoRoot, getWorkspacePackageDirs } from '@williamthorsen/nmr/workspace';
import { describe, expect, it } from 'vitest';

import { createTempDir } from '../test-utils/createTempDir.ts';
import { iterateSourceFiles } from '../test-utils/iterateSourceFiles.ts';
import { listResolvedImports } from '../test-utils/listResolvedImports.ts';
import { NON_SOURCE_DIRS } from '../test-utils/non-source-dirs.ts';
import { isScaffolding } from '../test-utils/scaffolding-dirs.ts';
import { TIER_DIR_PATTERN } from '../test-utils/tier-dirs.ts';

const WORKSPACE_MANIFEST = "packages:\n  - 'packages/*'\n";

describe('Barrel imports', () => {
  it('only a tier index imports through an `index.ts`', () => {
    const { barrelImports, fileCount } = auditBarrelImports(findMonorepoRoot());

    expect(barrelImports).toStrictEqual([]);
    // Guard against a vacuous pass: A broken walk would report no barrel imports either.
    expect(fileCount).toBeGreaterThan(0);
  });

  it("exempts a tier's Node entry index and reports a barrel import elsewhere", () => {
    using tree = createTempDir({
      'packages/fixture/package.json': JSON.stringify({ name: 'fixture' }),
      'packages/fixture/src/3-candidate/node/index.ts': "export { serve } from './serve/index.ts';",
      'packages/fixture/src/3-candidate/node/serve/index.ts': 'export function serve() {}',
      'packages/fixture/src/3-candidate/use.ts': "import { serve } from './node/serve/index.ts';",
      'pnpm-workspace.yaml': WORKSPACE_MANIFEST,
    });

    const { barrelImports } = auditBarrelImports(tree.dir);

    expect(barrelImports).toStrictEqual([
      'packages/fixture/src/3-candidate/use.ts -> packages/fixture/src/3-candidate/node/serve/index.ts',
    ]);
  });
});

// region | Helpers

/**
 * Audits every workspace's non-scaffolding source, reporting each relative import that resolves to an `index.ts`
 * from a module other than a tier index. A barrel is permitted only at a published entry point, and importing
 * one symbol through it loads every module that it re-exports.
 */
function auditBarrelImports(monorepoRoot: string): { barrelImports: string[]; fileCount: number } {
  const barrelImports: string[] = [];
  let fileCount = 0;

  for (const packageDirectory of getWorkspacePackageDirs(monorepoRoot)) {
    const sourceFiles = iterateSourceFiles(path.join(packageDirectory, 'src'), NON_SOURCE_DIRS);

    for (const filePath of sourceFiles) {
      if (isScaffolding(filePath) || isTierIndex(filePath)) continue;
      fileCount += 1;

      for (const target of listResolvedImports(filePath)) {
        if (path.basename(target) === 'index.ts') {
          barrelImports.push(`${path.relative(monorepoRoot, filePath)} -> ${path.relative(monorepoRoot, target)}`);
        }
      }
    }
  }

  return { barrelImports: barrelImports.toSorted((a, b) => a.localeCompare(b)), fileCount };
}

/**
 * Reports whether a file is a tier's entry index: the `index.ts` of a maturity tier directly under a workspace's
 * `src/`, or the `index.ts` of that tier's `node/` directory.
 */
function isTierIndex(filePath: string): boolean {
  if (path.basename(filePath) !== 'index.ts') return false;

  const indexDirectory = path.dirname(filePath);
  const tierDirectory = path.basename(indexDirectory) === 'node' ? path.dirname(indexDirectory) : indexDirectory;

  return TIER_DIR_PATTERN.test(path.basename(tierDirectory)) && path.basename(path.dirname(tierDirectory)) === 'src';
}

// endregion | Helpers
