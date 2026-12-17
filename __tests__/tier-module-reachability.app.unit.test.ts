import path from 'node:path';

import { findMonorepoRoot, getWorkspacePackageDirs } from '@williamthorsen/nmr/workspace';
import { describe, expect, it } from 'vitest';

import { collectReachableModuleSet } from '../test-utils/collectReachableModuleSet.ts';
import { createTempDir } from '../test-utils/createTempDir.ts';
import { iterateSourceFiles } from '../test-utils/iterateSourceFiles.ts';
import { listEntryIndexes } from '../test-utils/listEntryIndexes.ts';
import { listExportedTierDirectories } from '../test-utils/listExportedTierDirectories.ts';
import { SCAFFOLDING_DIRS } from '../test-utils/scaffolding-dirs.ts';

const WORKSPACE_MANIFEST = "packages:\n  - 'packages/*'\n";

describe('Maturity-tier modules', () => {
  it('every module in an exported tier is reachable from a tier index', () => {
    const { moduleCount, unreachableModules } = auditTierModules(findMonorepoRoot());

    expect(unreachableModules).toStrictEqual([]);
    // Guard against a vacuous pass: A broken walk would report no unreachable modules either.
    expect(moduleCount).toBeGreaterThan(0);
  });

  it("counts a module reached only through a tier's Node entry index as reachable", () => {
    using tree = createTempDir({
      'packages/fixture/package.json': JSON.stringify({
        exports: {
          './candidate': './dist/esm/3-candidate/index.js',
          './candidate/node': './dist/esm/3-candidate/node/index.js',
        },
        name: 'fixture',
      }),
      'packages/fixture/src/3-candidate/index.ts': '',
      'packages/fixture/src/3-candidate/node/index.ts': "export { serve } from './serve.ts';",
      'packages/fixture/src/3-candidate/node/serve.ts': 'export function serve() {}',
      'packages/fixture/src/3-candidate/orphan.ts': '',
      'pnpm-workspace.yaml': WORKSPACE_MANIFEST,
    });

    const { unreachableModules } = auditTierModules(tree.dir);

    expect(unreachableModules).toStrictEqual(['packages/fixture/src/3-candidate/orphan.ts']);
  });
});

// region | Helpers

/**
 * Audits every module in a package's exported maturity tiers, reporting those reached by no entry index. Such a
 * module compiles into `dist` while no export subpath exposes it, so nothing installed can import it.
 *
 * Reachability is taken across all of a package's exported tiers at once: A module imported by a neighbouring tier
 * is published through that tier's index, whether or not its own index names it.
 */
function auditTierModules(monorepoRoot: string): { moduleCount: number; unreachableModules: string[] } {
  const unreachableModules: string[] = [];
  let moduleCount = 0;

  for (const packageDirectory of getWorkspacePackageDirs(monorepoRoot)) {
    const tierDirectories = listExportedTierDirectories(packageDirectory);
    if (tierDirectories.length === 0) continue;

    const reached = new Set(
      listEntryIndexes(packageDirectory).flatMap((entryIndex) => [...collectReachableModuleSet(entryIndex)]),
    );

    for (const tierDirectory of tierDirectories) {
      for (const filePath of iterateSourceFiles(tierDirectory, SCAFFOLDING_DIRS)) {
        moduleCount += 1;

        if (!reached.has(filePath)) {
          unreachableModules.push(path.relative(monorepoRoot, filePath));
        }
      }
    }
  }

  return { moduleCount, unreachableModules: unreachableModules.toSorted((a, b) => a.localeCompare(b)) };
}

// endregion | Helpers
